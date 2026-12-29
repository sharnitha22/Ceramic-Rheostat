/**
 * Kiln chamber obstacles (hanging damper gates & thermal baffles)
 * with AABB collision detection against ceramic objects on the conveyor.
 */
(function () {
  function aabbOverlap(a, b) {
    return (
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top
    );
  }

  class KilnObstacles {
    constructor() {
      this.obstacles = [];
      this.crackLines = [];
      this.time = 0;
      this.collisionCount = 0; // Total obstacle & crack hits
    }

    reset() {
      this.obstacles = [];
      this.crackLines = [];
      this.time = 0;
      this.collisionCount = 0; // Total obstacle & crack hits
    }

    _syncObstacles(bounds, baffleCount = 2) {
      if (!bounds) return;
      const beltY = bounds.bottom - 30;
      const beltW = bounds.width * 0.86;
      const beltLeft = bounds.centerX - beltW / 2;
      const count = Math.max(1, baffleCount);

      if (this.obstacles.length !== count) {
        this.obstacles = [
          {
            id: "baffle-1",
            x: beltLeft + beltW * (count === 1 ? 0.52 : 0.38),
            y: beltY - 52,
            width: 18,
            height: 28,
            phase: 0,
            speed: count === 1 ? 1.4 : 1.8,
            amplitude: 22,
          },
        ];
        if (count >= 2) {
          this.obstacles.push({
            id: "baffle-2",
            x: beltLeft + beltW * 0.68,
            y: beltY - 52,
            width: 18,
            height: 28,
            phase: Math.PI * 0.85,
            speed: 2.2,
            amplitude: 22,
          });
        }
      } else {
        this.obstacles[0].x = beltLeft + beltW * (count === 1 ? 0.52 : 0.38);
        if (this.obstacles[1]) {
          this.obstacles[1].x = beltLeft + beltW * 0.68;
        }
      }

      for (const obs of this.obstacles) {
        const drop = Math.max(0, Math.sin(this.time * obs.speed + obs.phase)) * obs.amplitude;
        obs.currentY = beltY - 46 + drop;
      }
    }

    update(dt, bounds, baffleCount = 2, enableThermalCracks = false, crackSpeedMult = 1) {
      this.time += dt;
      this._syncObstacles(bounds, baffleCount);
      this._updateCrackLines(dt * crackSpeedMult, bounds, enableThermalCracks);
    }

    _updateCrackLines(dt, bounds, enableThermalCracks) {
      if (!enableThermalCracks || !bounds) {
        this.crackLines = [];
        return;
      }

      const beltY = bounds.bottom - 30;
      const beltW = bounds.width * 0.86;
      const beltLeft = bounds.centerX - beltW / 2 + 16;
      const beltRight = bounds.centerX + beltW / 2 - 16;

      if (this.crackLines.length === 0) {
        this.crackLines = [
          { x: beltLeft + beltW * 0.3, vx: 65, width: 14, height: 22, y: beltY },
          { x: beltLeft + beltW * 0.72, vx: -52, width: 14, height: 22, y: beltY },
        ];
      }

      for (const crack of this.crackLines) {
        crack.y = beltY;
        crack.x += crack.vx * dt;
        if (crack.x <= beltLeft) {
          crack.x = beltLeft;
          crack.vx = Math.abs(crack.vx);
        } else if (crack.x >= beltRight) {
          crack.x = beltRight;
          crack.vx = -Math.abs(crack.vx);
        }
      }
    }

    /**
     * Checks AABB collisions between ceramic items and kiln obstacles.
     * @param {Array} items
     * @returns {Array} Newly collided ceramic items
     */
    checkCollisions(items) {
      const hits = [];
      if (!items || items.length === 0) return hits;

      for (const item of items) {
        if (item.status === "cracked") continue;

        const itemBox = {
          left: item.x - item.width * 0.45,
          right: item.x + item.width * 0.45,
          top: item.y - item.height,
          bottom: item.y,
        };

        for (const obs of this.obstacles) {
          const obsBox = {
            left: obs.x - obs.width / 2,
            right: obs.x + obs.width / 2,
            top: obs.currentY,
            bottom: obs.currentY + obs.height,
          };

          if (aabbOverlap(itemBox, obsBox)) {
            item.status = "cracked";
            this.collisionCount += 1;
            hits.push(item);
            break;
          }
        }

        if (item.status === "cracked") continue;

        for (const crack of this.crackLines) {
          const crackBox = {
            left: crack.x - crack.width / 2,
            right: crack.x + crack.width / 2,
            top: crack.y - crack.height,
            bottom: crack.y + 4,
          };

          if (aabbOverlap(itemBox, crackBox)) {
            item.status = "cracked";
            this.collisionCount += 1;
            hits.push(item);
            break;
          }
        }
      }

      return hits;
    }

    render(ctx, bounds) {
      if (!bounds) return;
      this._syncObstacles(bounds);

      ctx.save();
      for (const obs of this.obstacles) {
        const left = obs.x - obs.width / 2;
        const top = obs.currentY;

        // Support rod from kiln arch
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(obs.x, bounds.top + 8);
        ctx.lineTo(obs.x, top);
        ctx.stroke();

        // Refractory baffle block
        ctx.fillStyle = "#7c2d12";
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 1.3;
        ctx.fillRect(left, top, obs.width, obs.height);
        ctx.strokeRect(left, top, obs.width, obs.height);
      }

      // Moving thermal crack line hazards (Level 2+)
      for (const crack of this.crackLines) {
        const cx = crack.x;
        const cy = crack.y;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy + 4);
        ctx.lineTo(cx + 3, cy - crack.height * 0.45);
        ctx.lineTo(cx - 3, cy - crack.height * 0.8);
        ctx.lineTo(cx + 2, cy - crack.height);
        ctx.stroke();

        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  window.KilnObstacles = KilnObstacles;
})();
