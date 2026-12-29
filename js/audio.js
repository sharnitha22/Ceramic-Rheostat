/**
 * Procedural Web Audio API sound effects with mute toggle.
 */
(function () {
  class SoundFX {
    constructor() {
      this._ctx = null;
      this.muted = false;
      try {
        this.muted = window.localStorage.getItem("ceramic_rheostat_muted") === "1";
      } catch {
        this.muted = false;
      }
    }

    _ensureContext() {
      if (this.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this._ctx) {
        this._ctx = new AudioCtx();
      }
      if (this._ctx.state === "suspended" && this._ctx.resume) {
        this._ctx.resume().catch(() => {});
      }
      return this._ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      try {
        window.localStorage.setItem("ceramic_rheostat_muted", this.muted ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    isMuted() {
      return this.muted;
    }

    _tone(freq, duration, type = "sine", gainVal = 0.08, endFreq = null) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playClick() { // UI click feedback
      this._tone(520, 0.05, "triangle", 0.05, 320);
    }

    playCrack() {
      this._tone(160, 0.18, "sawtooth", 0.1, 55);
    }

    playFired() {
      this._tone(587.33, 0.14, "sine", 0.07, 880);
    }

    playBridgeLock() {
      this._tone(440, 0.16, "triangle", 0.06, 659.25);
    }

    playVictory() {
      this._tone(523.25, 0.16, "sine", 0.08);
      setTimeout(() => this._tone(659.25, 0.18, "sine", 0.08), 90);
      setTimeout(() => this._tone(783.99, 0.28, "sine", 0.09), 180);
    }

    playGameOver() {
      this._tone(240, 0.22, "sawtooth", 0.08, 110);
    }
  }

  window.SoundFX = SoundFX;
})();
