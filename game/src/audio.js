// Tom's Great Escape — every sound is synthesized live with WebAudio.
// No audio files, no network: small oscillators and filtered noise shaped
// into gobbles, boings, chimes, thuds and a little dusk banjo-pluck loop.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.ready = false;
  }

  // Browsers only let audio start after a user gesture, so the first
  // jump/click unlocks the context; everything before that stays silent.
  unlock() {
    if (this.ready) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.context = new AC();
      this.ready = true;
      this.startDuskPlucks();
    } catch (err) {
      this.ready = false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  now() {
    return this.context ? this.context.currentTime : 0;
  }

  // A short tone with an envelope: the building block of every effect.
  tone({ freq = 440, endFreq = null, type = 'sine', duration = 0.15, volume = 0.2, delay = 0 }) {
    if (!this.ready || this.muted) return;
    const t0 = this.now() + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.context.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  // A burst of filtered noise: thuds, wing flaps and the caught sting.
  noise({ duration = 0.2, volume = 0.25, lowpass = 800, delay = 0 }) {
    if (!this.ready || this.muted) return;
    const t0 = this.now() + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(t0);
  }

  jump() {
    this.tone({ freq: 280, endFreq: 620, type: 'triangle', duration: 0.16, volume: 0.22 });
    this.noise({ duration: 0.08, volume: 0.06, lowpass: 2400 }); // wing flap
  }

  doubleJump() {
    this.tone({ freq: 420, endFreq: 880, type: 'triangle', duration: 0.14, volume: 0.2 });
  }

  gobble() {
    // Two low clucks and a warble: Tom's signature sound.
    this.tone({ freq: 180, endFreq: 120, type: 'square', duration: 0.09, volume: 0.14 });
    this.tone({ freq: 200, endFreq: 130, type: 'square', duration: 0.09, volume: 0.14, delay: 0.1 });
    this.tone({ freq: 320, endFreq: 500, type: 'sawtooth', duration: 0.16, volume: 0.08, delay: 0.2 });
  }

  cornPickup(golden = false) {
    this.tone({ freq: golden ? 880 : 660, type: 'sine', duration: 0.1, volume: 0.18 });
    this.tone({ freq: golden ? 1320 : 990, type: 'sine', duration: 0.14, volume: 0.16, delay: 0.07 });
  }

  stumble() {
    this.noise({ duration: 0.25, volume: 0.3, lowpass: 500 });
    this.tone({ freq: 220, endFreq: 70, type: 'sawtooth', duration: 0.3, volume: 0.18 });
  }

  caught() {
    // A short descending sting: dinner is served.
    [392, 330, 262, 196].forEach((freq, i) =>
      this.tone({ freq, type: 'triangle', duration: 0.22, volume: 0.2, delay: i * 0.16 }),
    );
    this.noise({ duration: 0.4, volume: 0.2, lowpass: 400, delay: 0.1 });
  }

  escaped() {
    // A bright little fanfare for the pardon.
    [523, 659, 784, 1047].forEach((freq, i) =>
      this.tone({ freq, type: 'triangle', duration: 0.24, volume: 0.2, delay: i * 0.11 }),
    );
    this.tone({ freq: 1319, type: 'sine', duration: 0.5, volume: 0.14, delay: 0.48 });
  }

  click() {
    this.tone({ freq: 700, endFreq: 500, type: 'sine', duration: 0.06, volume: 0.12 });
  }

  // A slow, quiet plucked loop in a minor key: dusk on the farm.
  // Three notes a bar, soft enough to sit under the effects.
  startDuskPlucks() {
    const scale = [220, 262, 330, 392, 330, 262];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || document.hidden) return;
      const freq = scale[this.musicStep % scale.length];
      this.tone({ freq, type: 'triangle', duration: 0.5, volume: 0.05 });
      if (this.musicStep % 6 === 5) this.tone({ freq: freq / 2, type: 'sine', duration: 0.7, volume: 0.05 });
      this.musicStep++;
    }, 420);
  }
}
