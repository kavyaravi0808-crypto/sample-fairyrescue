/* ==========================================================================
   Fairy Rescue - Web Audio Sound Manager
   Generates gentle, magical chime sounds and optional ambient sparkles
   without external audio files (works offline and over file://).
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});
  const STORAGE_KEY = "fairyRescue.soundEnabled";

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.enabled = this._loadPreference();
      this.ambientTimerId = null;
    }

    _loadPreference() {
      try {
        const stored = global.localStorage.getItem(STORAGE_KEY);
        if (stored === null) return true;
        return stored === "true";
      } catch (_err) {
        return true;
      }
    }

    _savePreference() {
      try {
        global.localStorage.setItem(STORAGE_KEY, String(this.enabled));
      } catch (_err) {
        // Ignore storage errors in restricted browsing contexts
      }
    }

    isEnabled() {
      return this.enabled;
    }

    _ensureContext() {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggle() {
      this.enabled = !this.enabled;
      this._savePreference();

      if (this.enabled) {
        this._ensureContext();
        this.playToggleOn();
        this.startAmbient();
      } else {
        this.stopAmbient();
      }

      return this.enabled;
    }

    _playTone(freq, duration, volume, type, delay) {
      if (!this.enabled) return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const startAt = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startAt);
      osc.stop(startAt + duration + 0.03);
    }

    playHover() {
      this._playTone(880, 0.11, 0.03, "sine", 0);
      this._playTone(1320, 0.14, 0.018, "triangle", 0.025);
    }

    playClick() {
      this._playTone(660, 0.12, 0.05, "triangle", 0);
      this._playTone(990, 0.18, 0.04, "sine", 0.05);
    }

    playToggleOn() {
      this._playTone(523.25, 0.16, 0.05, "sine", 0);
      this._playTone(659.25, 0.18, 0.05, "sine", 0.06);
      this._playTone(783.99, 0.28, 0.055, "triangle", 0.12);
    }

    playStartGame() {
      // Magical ascending arpeggio when entering Level 1
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((note, index) => {
        this._playTone(note, 0.42, 0.055, index % 2 === 0 ? "sine" : "triangle", index * 0.07);
      });
    }

    playFairyRescue() {
      const notes = [659.25, 880.0, 1046.5, 1318.5];
      notes.forEach((note, index) => {
        this._playTone(note, 0.34, 0.06, "triangle", index * 0.055);
      });
    }

    playSwitchUnlock() {
      const notes = [440.0, 587.33, 880.0, 1174.66];
      notes.forEach((note, index) => {
        this._playTone(note, 0.36, 0.065, "sine", index * 0.06);
      });
    }

    playBarrierOpen() {
      const notes = [523.25, 783.99, 987.77, 1318.5, 1567.98];
      notes.forEach((note, index) => {
        this._playTone(note, 0.42, 0.055, "sine", index * 0.065);
      });
    }

    playBarrierBump(isExitSeal) {
      const base = isExitSeal ? 293.66 : 369.99;
      this._playTone(base, 0.14, 0.036, "triangle", 0);
      this._playTone(base * 1.5, 0.12, 0.022, "sine", 0.02);
    }

    playTimerTick(isUrgent) {
      this._playTone(isUrgent ? 783.99 : 659.25, 0.08, isUrgent ? 0.048 : 0.032, "sine", 0);
    }

    playTimeUp() {
      const notes = [493.88, 440.0, 392.0, 329.63];
      notes.forEach((note, index) => {
        this._playTone(note, 0.34, 0.055, "triangle", index * 0.1);
      });
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5, 1567.98];
      notes.forEach((note, index) => {
        this._playTone(note, 0.52, 0.065, index % 2 === 0 ? "triangle" : "sine", index * 0.085);
      });
    }

    playInteraction() {
      this._playTone(740.0, 0.14, 0.04, "sine", 0);
      this._playTone(1108.73, 0.18, 0.025, "triangle", 0.03);
    }

    startAmbient(mood) {
      const nextMood = mood || "forest";
      if (this.ambientMood !== nextMood && this.ambientTimerId !== null) {
        this.stopAmbient();
      }
      this.ambientMood = nextMood;
      if (!this.enabled || this.ambientTimerId !== null) return;

      const forestScale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
      const caveScale = [261.63, 311.13, 392.0, 466.16, 523.25, 622.25, 783.99];
      const scale = nextMood === "cave" ? caveScale : forestScale;
      const interval = nextMood === "cave" ? 1800 : 2400;

      this.ambientTimerId = global.setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        const note = scale[Math.floor(Math.random() * scale.length)];
        this._playTone(note, nextMood === "cave" ? 1.35 : 0.95, 0.016, "sine", 0);
        if (nextMood === "cave" && Math.random() > 0.45) {
          // Delicate crystalline harmonic sparkle overtone
          this._playTone(note * 2, 0.9, 0.008, "triangle", 0.18);
        }
      }, interval);
    }

    stopAmbient() {
      if (this.ambientTimerId !== null) {
        global.clearInterval(this.ambientTimerId);
        this.ambientTimerId = null;
      }
    }
  }

  FairyRescue.AudioManager = AudioManager;
})(window);
