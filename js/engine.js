/**
 * Main game canvas engine providing:
 * - Fixed-timestep simulation loop with delta clamping & interpolation alpha
 * - Ordered render layer pipeline (background -> world -> effects -> hud)
 * - Visibility-aware pause/resume lifecycle
 * - Unified pointer & keyboard input state mapped to responsive coordinates
 * - Smoothed FPS and frame-time telemetry
 */
(function () {
  class GameEngine {
    /**
     * @param {ResponsiveCanvas} responsiveCanvas
     * @param {Object} [options]
     * @param {number} [options.fixedStep=1/60] Fixed physics/simulation step in seconds
     * @param {number} [options.maxDelta=0.05] Maximum frame delta clamp in seconds
     * @param {number} [options.maxSubSteps=5] Safety cap for fixed updates per rendered frame
     * @param {boolean} [options.reducedMotion=false] Initial reduced-motion preference
     * @param {(dt: number, engine: GameEngine) => void} [options.onFixedUpdate]
     * @param {(dt: number, engine: GameEngine) => void} [options.onUpdate]
     * @param {(stats: ReturnType<GameEngine["getStats"]>) => void} [options.onStats]
     */
    constructor(responsiveCanvas, options = {}) {
      if (!responsiveCanvas || !responsiveCanvas.canvas) {
        throw new Error("GameEngine requires a valid ResponsiveCanvas instance.");
      }

      this.surface = responsiveCanvas;
      this.canvas = responsiveCanvas.canvas;

      this.fixedStep = options.fixedStep ?? 1 / 60; // 60 Hz simulation step
      this.maxDelta = options.maxDelta ?? 0.05;
      this.maxSubSteps = options.maxSubSteps ?? 5;
      this.reducedMotion = Boolean(options.reducedMotion);

      this.onFixedUpdate = typeof options.onFixedUpdate === "function" ? options.onFixedUpdate : null;
      this.onUpdate = typeof options.onUpdate === "function" ? options.onUpdate : null;
      this.onStats = typeof options.onStats === "function" ? options.onStats : null;

      this._layers = [];
      this._running = false;
      this._paused = false;
      this._rafId = null;
      this._lastTimestamp = null;
      this._accumulator = 0;

      // Timing and telemetry state
      this.elapsedTime = 0;
      this.simTime = 0;
      this.lastDelta = 0;
      this.lastAlpha = 0;
      this.frameCount = 0;
      this.fixedStepCount = 0;
      this._fps = 0;
      this._frameMs = 0;
      this._statsTimer = 0;
      this._statsFrames = 0;

      // Unified responsive input state
      this.input = {
        pointer: {
          x: 0,
          y: 0,
          worldX: 0,
          worldY: 0,
          normX: 0.5,
          normY: 0.5,
          isDown: false,
          inside: false,
        },
        keys: new Set(),
      };

      this._boundTick = this._tick.bind(this);
      this._boundVisibility = this._handleVisibilityChange.bind(this);
      this._boundPointerMove = this._handlePointerMove.bind(this);
      this._boundPointerDown = this._handlePointerDown.bind(this);
      this._boundPointerUp = this._handlePointerUp.bind(this);
      this._boundPointerLeave = this._handlePointerLeave.bind(this);
      this._boundKeyDown = this._handleKeyDown.bind(this);
      this._boundKeyUp = this._handleKeyUp.bind(this);
      this._boundBlur = this._handleBlur.bind(this);

      // Hook surface render directly into our ordered layer pipeline
      this.surface.onRender = (ctx, metrics) => {
        this._renderLayers(ctx, metrics, this.lastAlpha);
      };

      this._attachEvents();
    }

    _attachEvents() {
      const c = this.canvas;
      c.addEventListener("pointermove", this._boundPointerMove);
      c.addEventListener("pointerdown", this._boundPointerDown);
      c.addEventListener("pointerleave", this._boundPointerLeave);
      window.addEventListener("pointerup", this._boundPointerUp);
      window.addEventListener("pointercancel", this._boundPointerUp);
      window.addEventListener("keydown", this._boundKeyDown);
      window.addEventListener("keyup", this._boundKeyUp);
      window.addEventListener("blur", this._boundBlur);
      document.addEventListener("visibilitychange", this._boundVisibility);
    }

    _detachEvents() {
      const c = this.canvas;
      c.removeEventListener("pointermove", this._boundPointerMove);
      c.removeEventListener("pointerdown", this._boundPointerDown);
      c.removeEventListener("pointerleave", this._boundPointerLeave);
      window.removeEventListener("pointerup", this._boundPointerUp);
      window.removeEventListener("pointercancel", this._boundPointerUp);
      window.removeEventListener("keydown", this._boundKeyDown);
      window.removeEventListener("keyup", this._boundKeyUp);
      window.removeEventListener("blur", this._boundBlur);
      document.removeEventListener("visibilitychange", this._boundVisibility);
    }

    _updatePointer(event) {
      const coords = this.surface.screenToCanvas(event);
      this.input.pointer.x = coords.x;
      this.input.pointer.y = coords.y;
      this.input.pointer.worldX = coords.worldX;
      this.input.pointer.worldY = coords.worldY;
      this.input.pointer.normX = coords.normX;
      this.input.pointer.normY = coords.normY;
    }

    _handlePointerMove(event) {
      this.input.pointer.inside = true;
      this._updatePointer(event);
      if (this._paused || this.reducedMotion) {
        this.renderNow();
      }
    }

    _handlePointerDown(event) {
      this.input.pointer.inside = true;
      this.input.pointer.isDown = true;
      this._updatePointer(event);
      if (this.canvas.setPointerCapture && event.pointerId !== undefined) {
        try {
          this.canvas.setPointerCapture(event.pointerId);
        } catch {
          // Ignore if capture is unsupported for synthetic events
        }
      }
    }

    _handlePointerUp(event) {
      this.input.pointer.isDown = false;
      if (event && typeof event.clientX === "number") {
        this._updatePointer(event);
      }
    }

    _handlePointerLeave() {
      this.input.pointer.inside = false;
    }

    _handleKeyDown(event) {
      if (event.code) {
        this.input.keys.add(event.code);
      }
    }

    _handleKeyUp(event) {
      if (event.code) {
        this.input.keys.delete(event.code);
      }
    }

    _handleBlur() {
      this.input.keys.clear();
      this.input.pointer.isDown = false;
    }

    _handleVisibilityChange() {
      // Reset timestamp so returning to the tab never creates a huge delta spike
      this._lastTimestamp = null;
      this._accumulator = 0;
    }

    /**
     * Registers a named render layer sorted by ascending order.
     * @param {string} name
     * @param {(ctx: CanvasRenderingContext2D, metrics: Object, frame: Object) => void} renderFn
     * @param {number} [order=0]
     */
    addLayer(name, renderFn, order = 0) {
      if (typeof renderFn !== "function") {
        throw new Error(`Layer "${name}" requires a render function.`);
      }
      this.removeLayer(name);
      this._layers.push({ name, renderFn, order, visible: true });
      this._layers.sort((a, b) => a.order - b.order);
      return this;
    }

    removeLayer(name) {
      this._layers = this._layers.filter((layer) => layer.name !== name);
      return this;
    }

    setLayerVisible(name, visible) {
      const layer = this._layers.find((entry) => entry.name === name);
      if (layer) {
        layer.visible = Boolean(visible);
        this.renderNow();
      }
      return this;
    }

    _renderLayers(ctx, metrics, alpha) {
      const frame = {
        alpha,
        delta: this.lastDelta,
        elapsedTime: this.elapsedTime,
        simTime: this.simTime,
        paused: this._paused,
        fps: this._fps,
        frameMs: this._frameMs,
        pointer: this.input.pointer,
      };

      for (const layer of this._layers) {
        if (!layer.visible) continue;
        ctx.save();
        layer.renderFn(ctx, metrics, frame);
        ctx.restore();
      }
    }

    /**
     * Advances simulation by a clamped frame delta and renders once.
     * Useful both internally in rAF and for deterministic unit testing.
     * @param {number} rawDt Delta time in seconds
     */
    step(rawDt) {
      const dt = Math.min(this.maxDelta, Math.max(0, Number.isFinite(rawDt) ? rawDt : 0));
      this.lastDelta = dt;

      if (!this._paused) {
        this.elapsedTime += dt;
        this._accumulator += dt;

        let subSteps = 0;
        while (this._accumulator >= this.fixedStep && subSteps < this.maxSubSteps) {
          this.simTime += this.fixedStep;
          this.fixedStepCount += 1;
          if (this.onFixedUpdate) {
            this.onFixedUpdate(this.fixedStep, this);
          }
          this._accumulator -= this.fixedStep;
          subSteps += 1;
        }

        // Prevent runaway accumulator buildup under heavy CPU load
        if (subSteps === this.maxSubSteps) {
          this._accumulator = 0;
        }

        if (this.onUpdate) {
          this.onUpdate(dt, this);
        }

        this.lastAlpha = this.fixedStep > 0 ? this._accumulator / this.fixedStep : 0;
      }

      const renderStart = typeof performance !== "undefined" ? performance.now() : Date.now();
      this.surface.render();
      const renderEnd = typeof performance !== "undefined" ? performance.now() : Date.now();
      const sampleMs = renderEnd - renderStart;
      this._frameMs = this._frameMs === 0 ? sampleMs : this._frameMs * 0.88 + sampleMs * 0.12;

      this.frameCount += 1;
      this._statsTimer += dt;
      this._statsFrames += 1;

      if (this._statsTimer >= 0.4) {
        this._fps = Math.round(this._statsFrames / this._statsTimer);
        this._statsTimer = 0;
        this._statsFrames = 0;
        if (this.onStats) {
          this.onStats(this.getStats());
        }
      }
    }

    _tick(timestamp) {
      if (!this._running) return;

      if (this._lastTimestamp === null) {
        this._lastTimestamp = timestamp;
      }

      const rawDt = (timestamp - this._lastTimestamp) / 1000;
      this._lastTimestamp = timestamp;

      this.step(rawDt);

      this._rafId = window.requestAnimationFrame(this._boundTick);
    }

    start() {
      if (this._running) return this;
      this._running = true;
      this._lastTimestamp = null;

      this.renderNow();

      if (!this.reducedMotion) {
        this._rafId = window.requestAnimationFrame(this._boundTick);
      }
      return this;
    }

    stop() {
      this._running = false;
      if (this._rafId !== null) {
        window.cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      this._lastTimestamp = null;
      return this;
    }

    pause() {
      if (this._paused) return this;
      this._paused = true;
      this._accumulator = 0;
      this.renderNow();
      if (this.onStats) {
        this.onStats(this.getStats());
      }
      return this;
    }

    resume() {
      if (!this._paused) return this;
      this._paused = false;
      this._lastTimestamp = null;
      this.renderNow();
      if (this.onStats) {
        this.onStats(this.getStats());
      }
      return this;
    }

    togglePause() {
      return this._paused ? this.resume() : this.pause();
    }

    renderNow() {
      this.surface.render();
      return this;
    }

    isRunning() {
      return this._running;
    }

    isPaused() {
      return this._paused;
    }

    getStats() {
      return {
        fps: this._fps,
        frameMs: this._frameMs,
        delta: this.lastDelta,
        alpha: this.lastAlpha,
        elapsedTime: this.elapsedTime,
        simTime: this.simTime,
        frameCount: this.frameCount,
        fixedStepCount: this.fixedStepCount,
        paused: this._paused,
        running: this._running,
        metrics: this.surface.getMetrics(),
      };
    }

    destroy() {
      this.stop();
      this._detachEvents();
      this._layers = [];
    }
  }

  window.GameEngine = GameEngine;
})();
