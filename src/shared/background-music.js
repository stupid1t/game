import { publicUrl } from "./public-url.js";

const BEAT = 0.72;
const BAR = BEAT * 8;
const PHRASE = 4;
const CHORDS = [
  [174.61, 220.0, 261.63, 329.63],
  [146.83, 174.61, 220.0, 293.66],
  [130.81, 174.61, 220.0, 261.63],
  [196.0, 246.94, 293.66, 392.0]
];
const MELODY = [
  [0, 523.25], [1.5, 587.33], [2, 659.25], [3.5, 523.25],
  [4, 440.0], [5.5, 523.25], [6, 587.33], [7, 659.25],
  [8, 523.25], [9.5, 440.0], [10, 392.0], [11.5, 440.0],
  [12, 523.25], [13, 659.25], [14, 587.33], [15.5, 523.25]
];

export class WarmBackgroundMusic {
  constructor(volume = 0.055) {
    this.volume = volume;
    this.context = null;
    this.master = null;
    this.timer = null;
    this.nextPhraseAt = 0;
    this.phraseIndex = 0;
    this.running = false;
  }

  start(context) {
    if (!context || this.running) return false;
    try {
      this.context = context;
      this.master = context.createGain();
      this.master.gain.value = 0;
      this.master.connect(context.destination);
      const now = context.currentTime;
      this.master.gain.setValueAtTime(0.0001, now);
      this.master.gain.exponentialRampToValueAtTime(this.volume, now + 0.8);
      this.nextPhraseAt = now + 0.08;
      this.phraseIndex = 0;
      this.running = true;
      this.scheduleAhead();
      this.timer = window.setInterval(() => this.scheduleAhead(), 500);
      return true;
    } catch {
      this.running = false;
      return false;
    }
  }

  scheduleAhead() {
    if (!this.running || !this.context || !this.master) return;
    const horizon = this.context.currentTime + 1.2;
    while (this.nextPhraseAt < horizon) {
      this.schedulePhrase(this.nextPhraseAt, this.phraseIndex % CHORDS.length);
      this.nextPhraseAt += BAR * PHRASE;
      this.phraseIndex += 1;
    }
  }

  schedulePhrase(start, chordIndex) {
    const chord = CHORDS[chordIndex];
    const padDuration = BAR * PHRASE - 0.35;
    chord.forEach((frequency, index) => this.pad(start + index * 0.018, frequency, padDuration));
    this.pluck(start, chord[0] * 0.5, 0.09, 0.045);

    MELODY.forEach(([bar, frequency], index) => {
      const transpose = chordIndex % 2 === 0 ? 1 : 0.944;
      this.pluck(start + bar * BEAT, frequency * transpose, 0.038, 0.028 + (index % 3) * 0.003);
    });
  }

  pad(start, frequency, duration) {
    const context = this.context;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    oscillator.detune.value = -3;
    filter.type = "lowpass";
    filter.frequency.value = 1250;
    filter.Q.value = 0.35;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.015, start + 0.7);
    gain.gain.setValueAtTime(0.015, start + duration - 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  pluck(start, frequency, volume, duration) {
    const context = this.context;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    if (this.context && this.master) {
      const now = this.context.currentTime;
      try {
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
        this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      } catch {}
    }
    this.master = null;
  }

  getState() {
    return {
      running: this.running,
      contextState: this.context?.state || null
    };
  }

  destroy() {
    this.stop();
  }
}

export class LocalLoopMusic {
  constructor(url = "/audio/music/building-garden-loop.wav", volume = 0.18) {
    this.url = publicUrl(url);
    this.volume = volume;
    this.context = null;
    this.bufferPromise = null;
    this.source = null;
    this.gain = null;
    this.desiredRunning = false;
    this.lastError = null;
  }

  async prepare(context) {
    if (!context) return null;
    if (this.context !== context) {
      this.context = context;
      this.bufferPromise = fetch(this.url)
        .then((response) => {
          if (!response.ok) throw new Error(`Music returned HTTP ${response.status}.`);
          return response.arrayBuffer();
        })
        .then((bytes) => context.decodeAudioData(bytes));
    }
    return this.bufferPromise;
  }

  async start(context) {
    this.desiredRunning = true;
    try {
      const buffer = await this.prepare(context);
      if (!this.desiredRunning || !buffer || !this.context) return false;
      this.stopSource();
      this.gain = this.context.createGain();
      this.gain.gain.value = this.volume;
      this.source = this.context.createBufferSource();
      this.source.buffer = buffer;
      this.source.loop = true;
      this.source.connect(this.gain);
      this.gain.connect(this.context.destination);
      this.source.start();
      this.lastError = null;
      return true;
    } catch (error) {
      this.lastError = error?.message || String(error);
      return false;
    }
  }

  stop() {
    this.desiredRunning = false;
    this.stopSource();
  }

  stopSource() {
    if (this.source) {
      try { this.source.stop(); } catch {}
    }
    if (this.gain) {
      try { this.gain.disconnect(); } catch {}
    }
    this.source = null;
    this.gain = null;
  }

  getState() {
    return {
      running: Boolean(this.source),
      desiredRunning: this.desiredRunning,
      localAsset: this.url,
      lastError: this.lastError
    };
  }
}
