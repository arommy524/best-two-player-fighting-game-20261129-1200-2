// Ember Clash — synthesized sound.
// No audio files: every effect is built from WebAudio oscillators and
// filtered noise at run time, so the game ships no sound assets at all.
// The context is created lazily on the first key press, because browsers
// only allow audio after a user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type = 'square', vol = 1, slideTo = null) {
    if (!this.ctx || !this.enabled) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish: a failure here must never stop the match.
    }
  }

  noise(dur, vol = 1, lowpass = 1200) {
    if (!this.ctx || !this.enabled) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch {
      // Sound is garnish: a failure here must never stop the match.
    }
  }

  swing() {
    this.noise(0.08, 0.35, 2600);
  }

  hit() {
    this.noise(0.12, 0.9, 900);
    this.tone(170, 0.1, 'square', 0.7, 60);
  }

  heavyHit() {
    this.noise(0.18, 1, 700);
    this.tone(120, 0.16, 'sawtooth', 0.8, 40);
  }

  block() {
    this.tone(520, 0.07, 'triangle', 0.5, 380);
    this.noise(0.05, 0.3, 3200);
  }

  jump() {
    this.tone(280, 0.12, 'sine', 0.4, 560);
  }

  shoot() {
    this.tone(720, 0.16, 'sawtooth', 0.45, 180);
    this.noise(0.1, 0.25, 1800);
  }

  clash() {
    this.noise(0.2, 0.9, 2400);
    this.tone(880, 0.18, 'triangle', 0.5, 220);
  }

  roundStart() {
    this.tone(440, 0.09, 'square', 0.5);
    setTimeout(() => this.tone(660, 0.14, 'square', 0.55), 90);
  }

  ko() {
    this.tone(220, 0.5, 'sawtooth', 0.7, 45);
    this.noise(0.5, 0.8, 500);
  }

  win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.5), i * 110));
  }
}
