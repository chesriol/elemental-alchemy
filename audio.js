(function (root) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.enabled = true;
      this.lastPlayed = {
        boom: 0,
        sizzle: 0,
        crackle: 0,
        zap: 0,
        discovery: 0,
      };
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }
      const AudioCtx = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.25;
        this.master.connect(this.ctx.destination);

        // Precompute short white noise buffer
        const len = Math.floor(this.ctx.sampleRate * 0.6);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        return true;
      } catch {
        return false;
      }
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (this.enabled) this.init();
    }

    canPlay(key, cooldownMs) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return false;
      const now = performance.now();
      if (now - (this.lastPlayed[key] || 0) < cooldownMs) return false;
      this.lastPlayed[key] = now;
      return true;
    }

    playBoom(intensity = 1) {
      if (!this.canPlay('boom', 95)) return;
      const now = this.ctx.currentTime;
      const vol = Math.min(1, 0.35 + intensity * 0.28);

      // Sub boom sine sweep
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.32);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.36);

      // Lowpass noise burst
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, now);
        filter.frequency.exponentialRampToValueAtTime(110, now + 0.35);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(vol * 0.7, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.master);
        src.start(now);
        src.stop(now + 0.4);
      }
    }

    playSizzle() {
      if (!this.canPlay('sizzle', 110) || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3200 + Math.random() * 1400, now);
      filter.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now, Math.random() * 0.25, 0.16);
    }

    playCrackle() {
      if (!this.canPlay('crackle', 85) || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2400, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now, Math.random() * 0.3, 0.04);
    }

    playZap() {
      if (!this.canPlay('zap', 90)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1400 + Math.random() * 600, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playDiscovery() {
      if (!this.canPlay('discovery', 200)) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 783.99]; // C5 -> G5
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.11;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.24, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
        osc.connect(g);
        g.connect(this.master);
        osc.start(start);
        osc.stop(start + 0.46);
      });
    }

    processEvents(events) {
      if (!events || !this.enabled) return;
      if (events.boom > 0) this.playBoom(Math.min(2, events.boom));
      if (events.zap > 0.6) this.playZap();
      if (events.sizzle > 0.4) this.playSizzle();
      if (events.crackle > 0.35) this.playCrackle();
    }
  }

  const AlchemyAudio = { SoundEngine };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AlchemyAudio;
  } else {
    root.AlchemyAudio = AlchemyAudio;
  }
})(typeof window !== 'undefined' ? window : globalThis);
