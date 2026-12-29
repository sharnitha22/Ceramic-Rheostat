/**
 * Manages spawning, conveyor movement, spacing, firing state,
 * and interactive positioning of ceramic objects inside the kiln.
 */
(function () {
  const SHAPES = ["vase", "bowl", "amphora", "mug"];

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  class CeramicManager {
    /**
     * @param {Object} [options]
     * @param {number} [options.spawnIntervalSec=2.4]
     * @param {number} [options.minSpacingPx=68]
     * @param {number} [options.maxItems=8]
     */
    constructor(options = {}) {
      this.spawnIntervalSec = options.spawnIntervalSec ?? 2.4;
      this.minSpacingPx = options.minSpacingPx ?? 70;
      this.maxItems = options.maxItems ?? 8;

      this.items = [];
      this._spawnTimer = 0;
      this._nextId = 1;
      this.firedCount = 0;
      this.crackedCount = 0;
      this.draggedItem = null;
    }

    reset() {
      this.items = [];
      this._spawnTimer = 0.8;
      this._nextId = 1;
      this.firedCount = 0;
      this.crackedCount = 0;
      this.draggedItem = null;
    }

    _getBeltRect(bounds) {
      const beltW = bounds.width * 0.86;
      const beltX = bounds.centerX - beltW / 2;
      const beltY = bounds.bottom - 30;
      return { left: beltX + 18, right: beltX + beltW - 18, y: beltY };
    }

    spawn(bounds) {
      if (!bounds || this.items.length >= this.maxItems) return null;
      const belt = this._getBeltRect(bounds);
      const spawnX = belt.left;

      // Enforce minimum spacing from existing items near spawn entry
      for (const item of this.items) {
        if (Math.abs(item.x - spawnX) < this.minSpacingPx) {
          return null;
        }
      }

      const shape = SHAPES[(this._nextId - 1) % SHAPES.length];
      const item = {
        id: this._nextId++,
        shape,
        x: spawnX,
        y: belt.y,
        width: shape === "bowl" ? 30 : 24,
        height: shape === "amphora" ? 32 : shape === "bowl" ? 18 : 26,
        glazeProgress: 0,
        status: "raw", // raw -> firing -> fired | cracked
      };

      this.items.push(item);
      return item;
    }

    update(dt, speedPxPerSec, bounds, temperatureC, level) {
      if (!bounds) return;
      const belt = this._getBeltRect(bounds);

      // Spawning timer
      this._spawnTimer += dt;
      if (this._spawnTimer >= this.spawnIntervalSec) {
        if (this.spawn(bounds)) {
          this._spawnTimer = 0;
        }
      }

      // Move & position items along the belt
      for (let i = this.items.length - 1; i >= 0; i--) {
        const item = this.items[i];
        item.y = belt.y;

        if (item !== this.draggedItem) {
          item.x += speedPxPerSec * dt;
        }

        // Thermal firing state per ceramic object
        if (level && item.status !== "cracked") {
          if (level.enableThermalCracks && temperatureC >= level.overheatTempC) {
            item.status = "cracked";
          } else if (temperatureC >= level.targetMinC && temperatureC <= level.targetMaxC) {
            item.status = "firing";
            item.glazeProgress = Math.min(100, item.glazeProgress + dt * 18);
            if (item.glazeProgress >= 100) {
              item.status = "fired";
            }
          }
        }

        // Despawn when exiting right side of belt
        if (item.x > belt.right) {
          if (item.status === "fired") this.firedCount += 1;
          else if (item.status === "cracked") this.crackedCount += 1;
          if (this.draggedItem === item) this.draggedItem = null;
          this.items.splice(i, 1);
        }
      }
    }

    handlePointerDown(px, py) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const item = this.items[i];
        if (
          px >= item.x - item.width * 0.7 &&
          px <= item.x + item.width * 0.7 &&
          py >= item.y - item.height - 6 &&
          py <= item.y + 6
        ) {
          this.draggedItem = item;
          return true;
        }
      }
      return false;
    }

    handlePointerMove(px, bounds) {
      if (!this.draggedItem || !bounds) return false;
      const belt = this._getBeltRect(bounds);
      let nextX = clamp(px, belt.left, belt.right);

      // Collision prevention: keep dragged vessel spaced from neighbors
      for (const other of this.items) {
        if (other === this.draggedItem) continue;
        const dx = nextX - other.x;
        if (Math.abs(dx) < this.minSpacingPx * 0.65) {
          nextX = clamp(
            other.x + (dx >= 0 ? this.minSpacingPx * 0.65 : -this.minSpacingPx * 0.65),
            belt.left,
            belt.right
          );
        }
      }

      this.draggedItem.x = nextX;
      return true;
    }

    handlePointerUp() {
      const wasDragging = Boolean(this.draggedItem);
      this.draggedItem = null;
      return wasDragging;
    }

    render(ctx, bounds) {
      if (!bounds) return;
      for (const item of this.items) {
        this._drawItem(ctx, item);
      }
    }

    _drawItem(ctx, item) {
      const { x, y, width, height, shape, status, glazeProgress } = item;
      const hw = width / 2;

      let fill = "#c89f7d"; // raw clay
      if (status === "firing") fill = "#e07a5f";
      else if (status === "fired") fill = "#2a9d8f"; // vitrified celadon glaze
      else if (status === "cracked") fill = "#57534e";

      ctx.save();
      ctx.fillStyle = fill;
      ctx.strokeStyle = item === this.draggedItem ? "#fb923c" : "#3d2616";
      ctx.lineWidth = item === this.draggedItem ? 2 : 1.4;

      ctx.beginPath();
      if (shape === "bowl") {
        ctx.moveTo(x - hw * 0.55, y);
        ctx.quadraticCurveTo(x - hw, y - height * 0.55, x - hw, y - height);
        ctx.lineTo(x + hw, y - height);
        ctx.quadraticCurveTo(x + hw, y - height * 0.55, x + hw * 0.55, y);
      } else if (shape === "amphora") {
        ctx.moveTo(x - hw * 0.5, y);
        ctx.quadraticCurveTo(x - hw * 1.15, y - height * 0.45, x - hw * 0.45, y - height * 0.82);
        ctx.lineTo(x - hw * 0.55, y - height);
        ctx.lineTo(x + hw * 0.55, y - height);
        ctx.lineTo(x + hw * 0.45, y - height * 0.82);
        ctx.quadraticCurveTo(x + hw * 1.15, y - height * 0.45, x + hw * 0.5, y);
      } else {
        // vase / mug
        ctx.moveTo(x - hw * 0.75, y);
        ctx.quadraticCurveTo(x - hw * 1.05, y - height * 0.55, x - hw * 0.65, y - height);
        ctx.lineTo(x + hw * 0.65, y - height);
        ctx.quadraticCurveTo(x + hw * 1.05, y - height * 0.55, x + hw * 0.75, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crack line if overheated
      if (status === "cracked") {
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x - 2, y - height + 3);
        ctx.lineTo(x + 3, y - height * 0.5);
        ctx.lineTo(x - 1, y - 3);
        ctx.stroke();
      } else if (glazeProgress > 0 && glazeProgress < 100) {
        // Small glaze progress bar above firing vessel
        const bw = 20;
        ctx.fillStyle = "rgba(15, 19, 24, 0.75)";
        ctx.fillRect(x - bw / 2, y - height - 7, bw, 3);
        ctx.fillStyle = "#fb923c";
        ctx.fillRect(x - bw / 2, y - height - 7, (bw * glazeProgress) / 100, 3);
      }

      ctx.restore();
    }
  }

  window.CeramicManager = CeramicManager;
})();
