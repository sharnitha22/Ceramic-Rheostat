/**
 * Industrial kiln conveyor belt with smooth adjustable movement speed,
 * rotating drive/idler/support rollers, directional chevron belt slats,
 * and ceramic vessels riding along the belt.
 */
(function () {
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

  class KilnConveyor {
    /**
     * @param {Object} [options]
     * @param {number} [options.speedSmoothing=6] Acceleration smoothing rate (1/s)
     * @param {number} [options.speedMultiplier=1] Optional speed multiplier
     */
    constructor(options = {}) {
      this.offsetPx = 0;
      this.rollerAngle = 0;
      this.speedPxPerSec = 0;
      this.targetSpeedPxPerSec = 0;
      this.speedSmoothing = options.speedSmoothing ?? 6.5;
      this.speedMultiplier = options.speedMultiplier ?? 1;
    }

    reset() {
      this.offsetPx = 0;
      this.rollerAngle = 0;
      this.speedPxPerSec = 0;
      this.targetSpeedPxPerSec = 0;
    }

    setSpeedMultiplier(mult) {
      if (Number.isFinite(mult) && mult >= 0) {
        this.speedMultiplier = mult;
      }
    }

    /**
     * Smoothly adjusts conveyor speed toward targetSpeedPxPerSec and advances belt animation.
     * @param {number} dt
     * @param {number} targetSpeedPxPerSec
     */
    update(dt, targetSpeedPxPerSec) {
      this.targetSpeedPxPerSec = Math.max(0, targetSpeedPxPerSec) * this.speedMultiplier;
      const blend = Math.min(1, this.speedSmoothing * dt);
      this.speedPxPerSec += (this.targetSpeedPxPerSec - this.speedPxPerSec) * blend;

      this.offsetPx += this.speedPxPerSec * dt;
      this.rollerAngle += (this.speedPxPerSec * dt) / 9;
    }

    render(ctx, bounds, heatLevel = 0.5) {
      if (!bounds || bounds.width <= 40) return;

      const beltW = bounds.width * 0.86;
      const beltX = bounds.centerX - beltW / 2;
      const beltH = 16;
      const beltY = bounds.bottom - 30;
      const rollerR = beltH / 2;

      ctx.save();

      // Steel support frame under belt
      ctx.fillStyle = "#1e242c";
      ctx.fillRect(beltX + rollerR, beltY + beltH - 2, beltW - rollerR * 2, 5);

      // Belt body
      ctx.fillStyle = "#2b323c";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, beltX, beltY, beltW, beltH, rollerR);
      ctx.fill();
      ctx.stroke();

      // Moving directional chevron slats clipped to belt interior
      ctx.save();
      drawRoundedRect(ctx, beltX + 2, beltY + 1, beltW - 4, beltH - 2, rollerR - 1);
      ctx.clip();

      const slatStep = 24;
      const shift = this.offsetPx % slatStep;
      const midY = beltY + beltH / 2;
      ctx.strokeStyle =
        this.speedPxPerSec > 110
          ? "rgba(251, 146, 60, 0.45)"
          : "rgba(226, 232, 240, 0.28)";
      ctx.lineWidth = 2;

      for (let x = beltX - slatStep + shift; x < beltX + beltW + slatStep; x += slatStep) {
        ctx.beginPath();
        ctx.moveTo(x - 3, beltY + 2);
        ctx.lineTo(x + 3, midY);
        ctx.lineTo(x - 3, beltY + beltH - 2);
        ctx.stroke();
      }
      ctx.restore();

      // Drive, idler, and intermediate support rollers
      const rollerXs = [
        beltX + rollerR,
        beltX + beltW * 0.34,
        beltX + beltW * 0.66,
        beltX + beltW - rollerR,
      ];

      for (const rx of rollerXs) {
        const ry = beltY + rollerR;
        const r = rx === rollerXs[0] || rx === rollerXs[3] ? rollerR - 1 : rollerR - 2.5;
        ctx.fillStyle = "#64748b";
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Rotating cross spoke
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(rx - Math.cos(this.rollerAngle) * (r - 2), ry - Math.sin(this.rollerAngle) * (r - 2));
        ctx.lineTo(rx + Math.cos(this.rollerAngle) * (r - 2), ry + Math.sin(this.rollerAngle) * (r - 2));
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  window.KilnConveyor = KilnConveyor;
})();
