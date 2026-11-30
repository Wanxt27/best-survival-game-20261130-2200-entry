// Synthesized sound for PULAU BARA — WebAudio only, no audio files.
// One clear job: every chop, clink, blip, growl, crackle and chime.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crackleTimer = 0;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = this.ctx.createGain();
    g.gain.value = vol || 0.12;
    src.connect(f); f.connect(g); g.connect(this.ctx.destination);
    src.start(t);
  }

  chop() { this.noise(0.08, 0.25, 900); this.tone(140, 0.09, 'triangle', 0.2, 70); }
  clink() { this.tone(1900, 0.07, 'square', 0.06, 1200); this.tone(2600, 0.05, 'square', 0.04, 1800); }
  pickup() { this.tone(660, 0.08, 'sine', 0.14, 990); }
  eat() { this.tone(420, 0.1, 'sine', 0.14, 300); this.tone(560, 0.08, 'sine', 0.1, 380); }
  build() { this.tone(220, 0.12, 'triangle', 0.16, 330); this.noise(0.1, 0.1, 700); }
  hurt() { this.tone(180, 0.2, 'sawtooth', 0.16, 60); }
  growl() { this.tone(95, 0.5, 'sawtooth', 0.12, 55); this.noise(0.4, 0.06, 400); }
  wolfDie() { this.tone(300, 0.3, 'sawtooth', 0.12, 50); }
  dawn() { this.tone(523, 0.4, 'sine', 0.12); setTimeout(() => this.tone(784, 0.5, 'sine', 0.12), 160); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'sine', 0.13), i * 150)); }
  crackle(dt) {
    this.crackleTimer -= dt;
    if (this.crackleTimer <= 0) { this.crackleTimer = 0.25 + Math.random() * 0.5; this.noise(0.05, 0.03, 2500); }
  }
}
