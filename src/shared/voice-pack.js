import { publicUrl } from "./public-url.js";

export class LocalVoicePack {
  constructor(baseUrl = "/audio/voice") {
    this.baseUrl = publicUrl(baseUrl).replace(/\/$/, "");
    this.context = null;
    this.cache = new Map();
    this.activeSources = [];
    this.lastPlayed = [];
    this.lastError = null;
    this.mode = "local-pack";
  }

  connect(context) {
    if (context && context !== this.context) {
      this.context = context;
      this.cache.clear();
    }
    return this.context;
  }

  async load(key) {
    if (!this.context) throw new Error("Voice pack has no AudioContext.");
    if (this.cache.has(key)) return this.cache.get(key);
    const promise = fetch(`${this.baseUrl}/${encodeURIComponent(key)}.mp3`)
      .then((response) => {
        if (!response.ok) throw new Error(`Voice clip ${key} returned HTTP ${response.status}.`);
        return response.arrayBuffer();
      })
      .then((bytes) => this.context.decodeAudioData(bytes));
    this.cache.set(key, promise);
    return promise;
  }

  preload(keys) {
    return Promise.all(keys.map((key) => this.load(key).catch((error) => {
      this.lastError = `${key}: ${error?.message || error}`;
      return null;
    })));
  }

  async play(key, volume = 1) {
    try {
      const buffer = await this.load(key);
      this.stop();
      this.playBuffer(buffer, this.context.currentTime + 0.01, volume);
      this.lastPlayed = [key];
      this.lastError = null;
      return true;
    } catch (error) {
      this.lastError = `${key}: ${error?.message || error}`;
      return false;
    }
  }

  async sequence(keys, gap = 0.06, volume = 1) {
    try {
      const buffers = await Promise.all(keys.map((key) => this.load(key)));
      this.stop();
      let startAt = this.context.currentTime + 0.01;
      for (const [index, buffer] of buffers.entries()) {
        this.playBuffer(buffer, startAt, volume);
        startAt += buffer.duration + gap;
      }
      this.lastPlayed = [...keys];
      this.lastError = null;
      return true;
    } catch (error) {
      this.lastError = `${keys.join(",")}: ${error?.message || error}`;
      return false;
    }
  }

  playBuffer(buffer, startAt, volume) {
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, startAt);
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(this.context.destination);
    source.start(startAt);
    this.activeSources.push(source);
    source.addEventListener?.("ended", () => {
      this.activeSources = this.activeSources.filter((entry) => entry !== source);
    });
  }

  stop() {
    for (const source of this.activeSources) {
      try { source.stop(); } catch {}
    }
    this.activeSources = [];
  }

  getState() {
    return {
      mode: this.mode,
      contextReady: Boolean(this.context),
      loadedClips: [...this.cache.keys()],
      lastPlayed: this.lastPlayed,
      lastError: this.lastError
    };
  }
}
