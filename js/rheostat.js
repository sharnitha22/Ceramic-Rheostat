/**
 * Two-node Kiln-Glaze Ceramic Rheostat with adjustable wire-wound coil resistance.
 * Node 1: Kiln Heating Coil terminal
 * Node 2: Glaze Load terminal
 * Dragging the ceramic wiper adjusts active coil resistance (2 Î© â€“ 48 Î©),
 * dynamically computing circuit current (A) and normalized heat output (0..1).
 */
(function () {
  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, radius);
    } else {
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  }

  class CeramicRheostat {
    /**
     * @param {Object} [options]
     * @param {number} [options.supplyVolts=240]
     * @param {number} [options.minResistance=2]
     * @param {number} [options.maxResistance=48]
     * @param {number} [options.loadResistance=14]
     * @param {number} [options.initialWiper=0.45]
     */
    constructor(options = {}) {
      this.supplyVolts = options.supplyVolts ?? 240; // Standard 240V kiln supply
      this.minResistance = options.minResistance ?? 2;
      this.maxResistance = options.maxResistance ?? 48;
      this.loadResistance = options.loadResistance ?? 14;
      this.wiper = clamp(options.initialWiper ?? 0.45, 0, 1);

      this.dragging = false;
      this.hovered = false;
      this._bounds = null;
    }

    setWiper(value) {
      this.wiper = clamp(Number.isFinite(value) ? value : this.wiper, 0, 1);
    }

    getWiper() {
      return this.wiper;
    }

    /**
     * Active coil resistance in Ohms (higher wiper = less resistance = more heat).
     */
    getCoilResistance() {
      return this.minResistance + (1 - this.wiper) * (this.maxResistance - this.minResistance);
    }

    /**
     * Total series circuit resistance in Ohms: R_total = R_coil + R_load
     */
    getTotalResistance() {
      return this.getCoilResistance() + this.loadResistance;
    }

    /**
     * Circuit current in Amperes: I = V / (R_coil + R_load)
     */
    getCurrentAmps() {
      return this.supplyVolts / this.getTotalResistance();
    }

    /**
     * Power delivered to the load in Watts: P = I^2 * R_load
     */
    getPowerWatts() {
      const i = this.getCurrentAmps();
      return i * i * this.loadResistance;
    }

    /**
     * Normalized heat & speed factor (0..1) inversely related to total resistance.
     */
    getConveyorSpeedFactor() {
      return this.getHeatOutput();
    }

    /**
     * Conveyor belt speed in pixels/second driven by resistance changes.
     * Lower coil resistance -> higher current -> faster conveyor.
     * @param {number} [minSpeed=28]
     * @param {number} [maxSpeed=165]
     */
    getConveyorSpeedPxPerSec(minSpeed = 28, maxSpeed = 165) {
      return minSpeed + this.getConveyorSpeedFactor() * (maxSpeed - minSpeed);
    }

    /**
     * Normalized heat output (0..1) mapped from circuit power/current.
     */
    getHeatOutput() {
      const iMin = this.supplyVolts / (this.maxResistance + this.loadResistance);
      const iMax = this.supplyVolts / (this.minResistance + this.loadResistance);
      const i = this.getCurrentAmps();
      return clamp((i - iMin) / (iMax - iMin), 0, 1);
    }

    getLayout(metrics) {
      const pad = metrics.isCompact ? 10 : 14;
      const w = metrics.isCompact ? Math.min(metrics.width - pad * 2, 230) : 258;
      const h = 76;
      const x = metrics.width - w - pad;
      const y = metrics.height - h - pad;

      const trackLeft = x + 36;
      const trackRight = x + w - 36;
      const trackY = y + 36;

      this._bounds = { x, y, w, h, trackLeft, trackRight, trackY };
      return this._bounds;
    }

    _wiperFromX(px) {
      if (!this._bounds) return this.wiper;
      const { trackLeft, trackRight } = this._bounds;
      return clamp((px - trackLeft) / Math.max(1, trackRight - trackLeft), 0, 1);
    }

    _hitTest(px, py) {
      if (!this._bounds) return false;
      const b = this._bounds;
      return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
    }

    handlePointerDown(px, py) {
      if (!this._hitTest(px, py)) return false;
      this.dragging = true;
      this.setWiper(this._wiperFromX(px));
      return true;
    }

    handlePointerMove(px, py) {
      this.hovered = this._hitTest(px, py);
      if (!this.dragging) return false;
      this.setWiper(this._wiperFromX(px));
      return true;
    }

    handlePointerUp() {
      const wasDragging = this.dragging;
      this.dragging = false;
      return wasDragging;
    }

    render(ctx, metrics) {
      const b = this.getLayout(metrics);
      const resistance = this.getCoilResistance();
      const current = this.getCurrentAmps();
      const heat = this.getHeatOutput();
      const wiperX = b.trackLeft + (b.trackRight - b.trackLeft) * this.wiper;

      ctx.save();

      // Ceramic & steel rheostat housing
      ctx.fillStyle = "rgba(15, 19, 24, 0.88)";
      ctx.strokeStyle = this.dragging
        ? "rgba(251, 146, 60, 0.9)"
        : this.hovered
          ? "rgba(251, 146, 60, 0.6)"
          : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.25;
      drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.stroke();

      // Header label
      ctx.fillStyle = "#94a3b8";
      ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("2-NODE RHEOSTAT", b.x + 11, b.y + 13);

      ctx.textAlign = "right";
      ctx.fillStyle = "#fb923c";
      ctx.fillText(`${resistance.toFixed(1)} Î©  â€¢  ${current.toFixed(1)} A`, b.x + b.w - 11, b.y + 13);

      // Ceramic core cylinder behind windings
      const coreH = 14;
      ctx.fillStyle = "#d6c7b2";
      drawRoundedRect(ctx, b.trackLeft - 6, b.trackY - coreH / 2, b.trackRight - b.trackLeft + 12, coreH, 4);
      ctx.fill();
      ctx.strokeStyle = "#6e5a46";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Wound resistance wire turns (active vs bypassed)
      const turns = 22;
      const span = b.trackRight - b.trackLeft;
      for (let i = 0; i <= turns; i++) {
        const tx = b.trackLeft + (span * i) / turns;
        const isActive = tx <= wiperX;
        ctx.strokeStyle = isActive
          ? heat > 0.55
            ? "#fb923c"
            : "#d97706"
          : "#475569";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(tx, b.trackY - coreH / 2 - 1);
        ctx.lineTo(tx, b.trackY + coreH / 2 + 1);
        ctx.stroke();
      }

      // Node 1 (Kiln Coil) & Node 2 (Glaze Load) brass terminals
      for (const node of [
        { x: b.x + 18, label: "N1" },
        { x: b.x + b.w - 18, label: "N2" },
      ]) {
        ctx.fillStyle = "#d4a64a";
        ctx.beginPath();
        ctx.arc(node.x, b.trackY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#cbd5e1";
        ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = "center";
        ctx.fillText(node.label, node.x, b.trackY + 14);
      }

      // Sliding ceramic wiper knob
      const knobW = 14;
      const knobH = 24;
      ctx.fillStyle = this.dragging ? "#fb923c" : "#e2e8f0";
      drawRoundedRect(ctx, wiperX - knobW / 2, b.trackY - knobH / 2, knobW, knobH, 4);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Bottom node legend
      ctx.fillStyle = "#64748b";
      ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "center";
      ctx.fillText("N1: KILN COIL  â†”  N2: GLAZE LOAD", b.x + b.w / 2, b.y + b.h - 11);

      ctx.restore();
    }
  }

  window.CeramicRheostat = CeramicRheostat;
})();
