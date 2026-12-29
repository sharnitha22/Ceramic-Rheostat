/**
 * Manages a responsive, high-DPI HTML5 canvas with:
 * - Automatic ResizeObserver + window resize + DPR change tracking
 * - Optional virtual design viewport scaling (contain / cover / stretch)
 * - CSS <-> logical world <-> normalized pointer coordinate mapping
 */
class ResponsiveCanvas {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Object} [options]
   * @param {number} [options.maxDpr=2] Maximum device pixel ratio cap
   * @param {number} [options.designWidth=1280] Reference logical width for responsive scaling
   * @param {number} [options.designHeight=720] Reference logical height for responsive scaling
   * @param {"contain"|"cover"} [options.scaleMode="contain"] Fit mode for the safe design rect
   * @param {(ctx: CanvasRenderingContext2D, metrics: CanvasMetrics) => void} [options.onRender]
   * @param {(metrics: CanvasMetrics) => void} [options.onResize]
   */
  constructor(canvas, options = {}) {
    if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
      throw new Error("ResponsiveCanvas requires a valid HTMLCanvasElement.");
    }

    this.canvas = canvas;
    this.container = canvas.parentElement;
    this.ctx = canvas.getContext("2d");
    this.maxDpr = options.maxDpr ?? 2; // Cap DPR at 2 for performance
    this.designWidth = options.designWidth ?? 1280;
    this.designHeight = options.designHeight ?? 720;
    this.scaleMode = options.scaleMode === "cover" ? "cover" : "contain";
    this.onRender = typeof options.onRender === "function" ? options.onRender : null;
    this.onResize = typeof options.onResize === "function" ? options.onResize : null;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.aspectRatio = this.designWidth / this.designHeight;

    this._rafId = null;
    this._dprMediaQuery = null;

    this._handleResize = this._scheduleResize.bind(this);
    this._handleDprChange = this._onDprChange.bind(this);

    this._observe();
    this.resize();
  }

  _observe() {
    if (typeof ResizeObserver !== "undefined" && this.container) {
      this._resizeObserver = new ResizeObserver(this._handleResize);
      this._resizeObserver.observe(this.container);
    }

    window.addEventListener("resize", this._handleResize);
    this._watchDpr();
  }

  _watchDpr() {
    if (typeof window.matchMedia !== "function") return;

    if (this._dprMediaQuery) {
      if (this._dprMediaQuery.removeEventListener) {
        this._dprMediaQuery.removeEventListener("change", this._handleDprChange);
      } else {
        this._dprMediaQuery.removeListener(this._handleDprChange);
      }
    }

    this._dprMediaQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    if (this._dprMediaQuery.addEventListener) {
      this._dprMediaQuery.addEventListener("change", this._handleDprChange);
    } else {
      this._dprMediaQuery.addListener(this._handleDprChange);
    }
  }

  _onDprChange() {
    this._watchDpr();
    this._scheduleResize();
  }

  _scheduleResize() {
    if (this._rafId !== null) return;
    this._rafId = window.requestAnimationFrame(() => {
      this._rafId = null;
      this.resize();
    });
  }

  _updateScaleMetrics() {
    const sx = this.width / this.designWidth;
    const sy = this.height / this.designHeight;
    this.scale = this.scaleMode === "cover" ? Math.max(sx, sy) : Math.min(sx, sy);
    this.offsetX = (this.width - this.designWidth * this.scale) * 0.5;
    this.offsetY = (this.height - this.designHeight * this.scale) * 0.5;
    this.aspectRatio = this.height > 0 ? this.width / this.height : 1;
  }

  /**
   * Synchronizes canvas backing resolution, DPR transform, and design-space scaling.
   */
  resize() {
    if (!this.container || !this.ctx) return;

    const rect = this.container.getBoundingClientRect();
    const width = Math.max(0, Math.round(rect.width));
    const height = Math.max(0, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);

    if (width === 0 || height === 0) return;

    const targetWidth = Math.round(width * dpr);
    const targetHeight = Math.round(height * dpr);
    const changed =
      this.canvas.width !== targetWidth ||
      this.canvas.height !== targetHeight ||
      this.dpr !== dpr ||
      this.width !== width ||
      this.height !== height;

    if (changed) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this._updateScaleMetrics();
    }

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (changed && this.onResize) {
      this.onResize(this.getMetrics());
    }

    this.render();
  }

  /**
   * Returns current viewport and virtual scaling metrics.
   */
  getMetrics() {
    return {
      width: this.width,
      height: this.height,
      dpr: this.dpr,
      scale: this.scale,
      offsetX: this.offsetX,
      offsetY: this.offsetY,
      designWidth: this.designWidth,
      designHeight: this.designHeight,
      aspectRatio: this.aspectRatio,
      isPortrait: this.height > this.width,
      isCompact: this.width < 640,
    };
  }

  /**
   * Converts a PointerEvent/MouseEvent client position to canvas CSS and design coordinates.
   * @param {{ clientX: number, clientY: number }} event
   */
  screenToCanvas(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const worldX = this.scale > 0 ? (x - this.offsetX) / this.scale : 0;
    const worldY = this.scale > 0 ? (y - this.offsetY) / this.scale : 0;

    return {
      x,
      y,
      worldX,
      worldY,
      normX: this.width > 0 ? x / this.width : 0,
      normY: this.height > 0 ? y / this.height : 0,
    };
  }

  /**
   * Converts logical design coordinates into canvas CSS pixel coordinates.
   * @param {number} worldX
   * @param {number} worldY
   */
  worldToCanvas(worldX, worldY) {
    return {
      x: this.offsetX + worldX * this.scale,
      y: this.offsetY + worldY * this.scale,
    };
  }

  /**
   * Runs a callback with the context transformed into the centered logical design space.
   * @param {CanvasRenderingContext2D} ctx
   * @param {(ctx: CanvasRenderingContext2D, metrics: ReturnType<ResponsiveCanvas["getMetrics"]>) => void} drawFn
   */
  withDesignTransform(ctx, drawFn) {
    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
    drawFn(ctx, this.getMetrics());
    ctx.restore();
  }

  /**
   * Triggers a single redraw using the registered render callback.
   */
  render() {
    if (!this.ctx || this.width === 0 || this.height === 0) return;

    this.ctx.save();
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.width, this.height);

    if (this.onRender) {
      this.onRender(this.ctx, this.getMetrics());
    }

    this.ctx.restore();
  }

  /**
   * Cleans up observers, event listeners, and pending frames.
   */
  destroy() {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }

    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }

    window.removeEventListener("resize", this._handleResize);

    if (this._dprMediaQuery) {
      if (this._dprMediaQuery.removeEventListener) {
        this._dprMediaQuery.removeEventListener("change", this._handleDprChange);
      } else {
        this._dprMediaQuery.removeListener(this._handleDprChange);
      }
      this._dprMediaQuery = null;
    }
  }
}

window.ResponsiveCanvas = ResponsiveCanvas;
