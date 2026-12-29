/**
 * Manages a responsive, high-DPI HTML5 canvas that automatically matches
 * the size of its parent container.
 */
class ResponsiveCanvas {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Object} [options]
   * @param {number} [options.maxDpr=2] Maximum device pixel ratio cap
   * @param {(ctx: CanvasRenderingContext2D, metrics: {width: number, height: number, dpr: number}) => void} [options.onRender]
   * @param {(metrics: {width: number, height: number, dpr: number}) => void} [options.onResize]
   */
  constructor(canvas, options = {}) {
    if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
      throw new Error("ResponsiveCanvas requires a valid HTMLCanvasElement.");
    }

    this.canvas = canvas;
    this.container = canvas.parentElement;
    this.ctx = canvas.getContext("2d");
    this.maxDpr = options.maxDpr ?? 2;
    this.onRender = typeof options.onRender === "function" ? options.onRender : null;
    this.onResize = typeof options.onResize === "function" ? options.onResize : null;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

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

  /**
   * Synchronizes canvas backing resolution and transform with container size and DPR.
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

    if (
      this.canvas.width !== targetWidth ||
      this.canvas.height !== targetHeight ||
      this.dpr !== dpr
    ) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
      this.width = width;
      this.height = height;
      this.dpr = dpr;
    }

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.onResize) {
      this.onResize(this.getMetrics());
    }

    this.render();
  }

  /**
   * @returns {{ width: number, height: number, dpr: number }}
   */
  getMetrics() {
    return {
      width: this.width,
      height: this.height,
      dpr: this.dpr,
    };
  }

  /**
   * Triggers a redraw using the registered render callback.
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
