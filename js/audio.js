import { CONFIG } from "./config.js";

export class AudioManager {
  constructor() {
    this.context = null;
    this.master = null;
    this.effectsGain = null;
    this.ambientGain = null;
    this.volume = 0.35;
    this.musicVolume = 0.3;
    this.muted = false;
    this.ambientStarted = false;
  }

  initialize() {
    if (this.context) {
      if (this.context.state === "suspended") this.context.resume();
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      throw new Error("Web Audio is not supported by this browser.");
    }

    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.context.destination);
    this.effectsGain = this.context.createGain();
    this.effectsGain.gain.value = this.volume;
    this.effectsGain.connect(this.master);
    this.startAmbient();
  }

  startAmbient() {
    if (!this.context || this.ambientStarted) return;
    this.ambientStarted = true;
    this.ambientGain = this.context.createGain();
    this.ambientGain.gain.value = 0.28 * this.musicVolume;
    this.ambientGain.connect(this.master);

    for (const [frequency, type, level] of [[55, "sine", 0.55], [82.41, "triangle", 0.16], [164.81, "sine", 0.06]]) {
      const oscillator = this.context.createOscillator();
      const voiceGain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      voiceGain.gain.value = level;
      oscillator.connect(voiceGain);
      voiceGain.connect(this.ambientGain);
      oscillator.start();
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.effectsGain) {
      this.effectsGain.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.04);
    }
  }

  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(0.28 * this.musicVolume, this.context.currentTime, 0.06);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.context.currentTime, 0.04);
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playTone(frequency, duration = 0.34, type = "sine", peak = 0.22, delay = 0) {
    if (!this.context || this.muted) return;
    const startAt = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(this.effectsGain || this.master);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
  }

  playMallet(pitchIndex = 0) {
    const pitches = CONFIG.MALLET_PITCHES;
    const pitch = pitches[Math.abs(pitchIndex) % pitches.length];
    const overtone = pitches[(Math.abs(pitchIndex) + 2) % pitches.length];
    this.playTone(pitch.frequency, 0.24, "sine", 0.14);
    this.playTone(overtone.frequency * 2, 0.12, "triangle", 0.035);
  }

  playError() {
    this.playTone(184.99, 0.22, "triangle", 0.12);
    this.playTone(174.61, 0.28, "sine", 0.1, 0.08);
  }

  playAlignment() {
    [392, 493.88, 587.33].forEach((note, index) => {
      this.playTone(note, 0.38, "sine", 0.18, index * 0.11);
    });
  }

  playVictory() {
    [261.63, 329.63, 392, 523.25, 659.25].forEach((note, index) => {
      this.playTone(note, 0.75, "triangle", 0.16, index * 0.14);
    });
  }

  playCircuitConnect() {
    this.playTone(523.25, 0.18, "triangle", 0.11);
    this.playTone(659.25, 0.24, "sine", 0.13, 0.06);
  }

  playCircuitReset() {
    this.playTone(392, 0.2, "triangle", 0.1);
    this.playTone(293.66, 0.24, "sine", 0.1, 0.09);
  }

  playOverload() {
    this.playTone(146.83, 0.42, "sawtooth", 0.12);
    this.playTone(110, 0.36, "triangle", 0.14, 0.08);
    this.playTone(82.41, 0.48, "sine", 0.12, 0.18);
  }

  playDampener() {
    this.playTone(174.61, 0.18, "triangle", 0.1);
    this.playTone(138.59, 0.2, "sine", 0.08, 0.08);
  }

  playFloorWarning() {
    this.playTone(196, 0.12, "triangle", 0.1);
    this.playTone(164.81, 0.16, "sine", 0.08, 0.12);
  }

  playCollapse() {
    this.playTone(110, 0.46, "triangle", 0.18);
    this.playTone(73.42, 0.52, "sine", 0.16, 0.06);
  }

  playDefeat() {
    [392, 329.63, 261.63, 196].forEach((note, index) => {
      this.playTone(note, 0.42, "triangle", 0.13, index * 0.14);
    });
  }
}