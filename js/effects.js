/**
 * Particle effects and subtle screen-shake visual feedback.
 */
(function () {
  class VisualEffects {
    constructor() {
      this.particles = [];
      this.shakeTime = 0;
      this.shakeIntensity = 0; // Screen-shake amplitude in px
    }

    reset() {
      this.particles = [];
      this.shakeTime = 0;
      this.shakeIntensity = 0; // Screen-shake amplitude in px
    }

    triggerShake(intensity = 5, duration = 0.22) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    emitSparks(x, y, color = "#fb923c", count = 12) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 55 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          radius: 1.8 + Math.random() * 2,
          color,
        });
      }
    }

    emitGlazeBurst(x, y) {
      this.emitSparks(x, y, "#2dd4bf", 10);
    }

    update(dt) {
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeIntensity = 0; // Screen-shake amplitude in px
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 180 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }

    getShakeOffset() {
      if (this.shakeTime <= 0) return { x: 0, y: 0 };
      const mag = this.shakeIntensity * (this.shakeTime / 0.22);
      return {
        x: (Math.random() - 0.5) * mag * 2,
        y: (Math.random() - 0.5) * mag * 2,
      };
    }

    render(ctx) {
      if (this.particles.length === 0) return;
      ctx.save();
      for (const p of this.particles) {
        const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  window.VisualEffects = VisualEffects;
})();
