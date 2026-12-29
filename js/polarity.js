/**
 * Positive (+) and Negative (-) polarity blocks with interactive
 * horizontal positioning inside the kiln chamber.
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

  class PolarityBlocks {
    constructor() {
      this.blocks = [
        { id: "pos", sign: "+", normX: 0.25, color: "#ef4444", border: "#fca5a5", width: 28, height: 22 },
        { id: "neg", sign: "-", normX: 0.75, color: "#0284c7", border: "#7dd3fc", width: 28, height: 22 },
      ];
      this.dragged = null;
      this.bridgeStability = 0;
      this.bridgeFormed = false; // True when stability >= 0.85
    }

    reset() {
      this.blocks[0].normX = 0.25;
      this.blocks[1].normX = 0.75;
      this.dragged = null;
      this.bridgeStability = 0;
      this.bridgeFormed = false; // True when stability >= 0.85
    }

    /**
     * Returns true when + (left) and - (right) are in opposite polarity alignment
     * within a stable separation band (0.18..0.65).
     */
    isOppositeMatched() {
      const pos = this.blocks[0].normX;
      const neg = this.blocks[1].normX;
      const sep = neg - pos;
      return sep >= 0.18 && sep <= 0.65;
    }

    isBridgeStable() {
      return this.bridgeFormed;
    }

    update(dt) {
      if (this.isOppositeMatched()) {
        this.bridgeStability = Math.min(1, this.bridgeStability + dt * 0.45);
      } else {
        this.bridgeStability = Math.max(0, this.bridgeStability - dt * 0.6);
      }
      this.bridgeFormed = this.bridgeStability >= 0.85;
    }

    _getTrack(bounds) {
      const left = bounds.left + 28;
      const right = bounds.right - 28;
      const y = bounds.top + 52;
      return { left, right, span: Math.max(1, right - left), y };
    }

    _getBlockX(block, track) {
      return track.left + block.normX * track.span;
    }

    /**
     * Normalized field strength (0..1) inversely proportional to block separation.
     */
    getFieldStrength() {
      const dist = Math.abs(this.blocks[1].normX - this.blocks[0].normX);
      return clamp(1 - dist, 0.1, 1);
    }

    handlePointerDown(px, py, bounds) {
      if (!bounds) return false;
      const track = this._getTrack(bounds);
      for (let i = this.blocks.length - 1; i >= 0; i--) {
        const b = this.blocks[i];
        const bx = this._getBlockX(b, track);
        if (
          px >= bx - b.width / 2 - 4 &&
          px <= bx + b.width / 2 + 4 &&
          py >= track.y - b.height / 2 - 4 &&
          py <= track.y + b.height / 2 + 4
        ) {
          this.dragged = b;
          return true;
        }
      }
      return false;
    }

    handlePointerMove(px, bounds) {
      if (!this.dragged || !bounds) return false;
      const track = this._getTrack(bounds);
      this.dragged.normX = clamp((px - track.left) / track.span, 0, 1);
      return true;
    }

    handlePointerUp() {
      const was = Boolean(this.dragged);
      this.dragged = null;
      return was;
    }

    render(ctx, bounds) {
      if (!bounds || bounds.width < 80) return;
      const track = this._getTrack(bounds);
      const posX = this._getBlockX(this.blocks[0], track);
      const negX = this._getBlockX(this.blocks[1], track);

      ctx.save();

      // Guide rail
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(track.left, track.y);
      ctx.lineTo(track.right, track.y);
      ctx.stroke();

      // Subtle electric field line or stable ceramic bridge between + and - blocks
      if (this.bridgeStability > 0.05) {
        ctx.strokeStyle = this.bridgeFormed
          ? "rgba(45, 212, 191, 0.9)"
          : `rgba(251, 146, 60, ${0.3 + this.bridgeStability * 0.5})`;
        ctx.lineWidth = this.bridgeFormed ? 6 : 2 + this.bridgeStability * 3;
        ctx.beginPath();
        ctx.moveTo(posX, track.y);
        ctx.lineTo(negX, track.y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = "rgba(253, 224, 71, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(posX, track.y);
        ctx.lineTo(negX, track.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      for (const b of this.blocks) {
        const bx = this._getBlockX(b, track);
        ctx.fillStyle = b.color;
        ctx.strokeStyle = b === this.dragged ? "#fde047" : b.border;
        ctx.lineWidth = b === this.dragged ? 2 : 1.3;
        drawRoundedRect(ctx, bx - b.width / 2, track.y - b.height / 2, b.width, b.height, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.sign, bx, track.y + 1);
      }

      ctx.restore();
    }
  }

  window.PolarityBlocks = PolarityBlocks;
})();
