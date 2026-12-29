// Web Audio synthesizer for marimba bars, astrolabe chimes, crumbling tiles, and off-beat dampeners.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterVolume = 0.85;
  }

  setVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, Number(val)));
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _ready() {
    return !this.muted && this.ctx && this.ctx.state === "running";
  }

  playMarimba(freq = 261.63, volume = 0.22) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;

    // Fundamental warm wooden bar
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    // 4th harmonic overtone characteristic of tuned marimba bars
    const overtone = this.ctx.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 4, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.001, now);
    overGain.gain.linearRampToValueAtTime(volume * 0.25, now + 0.005);
    overGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);

    osc.connect(gain);
    overtone.connect(overGain);
    gain.connect(this.ctx.destination);
    overGain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.58);
    overtone.stop(now + 0.16);
  }

  playNodeLock() {
    if (!this._ready()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.playMarimba(n, 0.16), i * 65);
    });
  }

  playDampenerThud() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playCrumble() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.25);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(320, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playBeatTick(isOffBeat = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isOffBeat ? 310 : 520, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isOffBeat ? 0.055 : 0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playFall() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.55);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  playStageClear() {
    if (!this._ready()) return;
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, i) => {
      setTimeout(() => this.playMarimba(n, 0.18 * this.masterVolume), i * 80);
    });
  }

  startMusic() {
    if (this._musicInterval) return;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    let step = 0;
    this._musicInterval = setInterval(() => {
      if (!this._ready()) return;
      const freq = scale[(step * 2 + (step % 3)) % scale.length];
      this.playMarimba(freq, 0.045 * this.masterVolume);
      step = (step + 1) % 16;
    }, 680);
  }

  stopMusic() {
    if (this._musicInterval) {
      clearInterval(this._musicInterval);
      this._musicInterval = null;
    }
  }
}
