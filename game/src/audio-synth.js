// Procedural WebAudio: soft footsteps, a wooden bump, key chime, door
// rumble, gem sparkle, sentinel warning and a small finish fanfare.
// No audio files, no network; the context starts on the first input.

export class LanternAudio {
  constructor() { this.ctx = null; this.muted = false; this.master = null; }

  ensureStarted() {
    if (this.ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbience();
  }

  tone(freq, seconds, type = 'sine', volume = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + seconds + 0.05);
  }

  noiseBurst(seconds, volume, filterFreq) {
    if (!this.ctx || this.muted) return;
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain(); gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
  }

  startAmbience() {
    // Two slow detuned pads under everything, quiet enough to forget.
    for (const freq of [196, 294]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      gain.gain.value = 0.012;
      osc.connect(gain).connect(this.master);
      osc.start();
    }
  }

  step() { this.noiseBurst(0.05, 0.05, 900); }
  bump() { this.tone(95, 0.12, 'triangle', 0.22, 60); this.noiseBurst(0.08, 0.1, 500); }
  keyPickup() { this.tone(1175, 0.16, 'sine', 0.18); this.tone(1568, 0.22, 'sine', 0.16, null, 0.09); }
  doorOpen() { this.tone(140, 0.5, 'sawtooth', 0.07, 70); this.noiseBurst(0.4, 0.08, 400); this.tone(784, 0.2, 'sine', 0.12, null, 0.35); }
  gemPickup() { this.tone(1568, 0.14, 'sine', 0.16); this.tone(2093, 0.2, 'sine', 0.14, null, 0.07); }
  flare() { this.noiseBurst(0.35, 0.14, 2600); this.tone(880, 0.3, 'sine', 0.08, 1760); }
  chalk() { this.noiseBurst(0.09, 0.07, 3200); }
  rewind() { this.tone(660, 0.3, 'sine', 0.12, 220); }
  dash() { this.noiseBurst(0.22, 0.12, 1800); }
  caught() { this.tone(392, 0.4, 'square', 0.1, 130); this.noiseBurst(0.3, 0.14, 700); }
  sentinelNear() { this.tone(1046, 0.09, 'triangle', 0.05); }
  locked() { this.tone(220, 0.14, 'square', 0.09); this.tone(220, 0.14, 'square', 0.09, null, 0.16); }
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.18, null, i * 0.13));
    this.tone(1319, 0.6, 'sine', 0.14, null, 0.55);
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
