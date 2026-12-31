/**
 * Teacher Sound Library
 * Browser ES module. Host it at the root of the Vercel project as /sound.js.
 */
const DEFAULTS = {
  baseUrl: new URL("./", import.meta.url).href,
  manifestPath: "sounds/manifest.json",
  volume: 1,
  muted: false,
  randomByCategory: true,
  preload: "metadata",
  onError: (error) => console.warn("[TeacherSound]", error)
};

class TeacherSoundLibrary {
  constructor(options = {}) {
    this.options = { ...DEFAULTS, ...options };
    this.manifest = null;
    this.readyPromise = null;
    this.audioCache = new Map();
    this.globalVolume = this._clamp(this.options.volume, 0, 1);
    this.muted = Boolean(this.options.muted);
    this.programId = this.options.programId || "default";
    this.storageKey = `teacher-sound:${this.programId}:settings`;
    this._loadSettings();
  }

  _clamp(value, min, max) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
  }

  _loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey) || "null");
      if (saved) {
        if (typeof saved.volume === "number") this.globalVolume = this._clamp(saved.volume, 0, 1);
        if (typeof saved.muted === "boolean") this.muted = saved.muted;
      }
    } catch (_) {}
  }

  _saveSettings() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        volume: this.globalVolume,
        muted: this.muted
      }));
    } catch (_) {}
  }

  async init() {
    if (!this.readyPromise) {
      const url = new URL(this.options.manifestPath, this.options.baseUrl);
      this.readyPromise = fetch(url, { cache: "no-cache" })
        .then(response => {
          if (!response.ok) throw new Error(`효과음 목록을 불러오지 못했습니다 (${response.status})`);
          return response.json();
        })
        .then(data => {
          if (!data || !Array.isArray(data.sounds)) throw new Error("manifest.json 형식이 올바르지 않습니다.");
          this.manifest = data;
          return this;
        })
        .catch(error => {
          this.readyPromise = null;
          this.options.onError(error);
          throw error;
        });
    }
    return this.readyPromise;
  }

  _find(id) {
    if (!this.manifest) throw new Error("먼저 await TeacherSound.init()을 실행하세요.");
    const item = this.manifest.sounds.find(sound => sound.id === id);
    if (!item) throw new Error(`등록되지 않은 효과음 ID: ${id}`);
    return item;
  }

  _audio(item) {
    if (!item.file) throw new Error(`'${item.name}' 효과음에 파일이 아직 등록되지 않았습니다.`);
    const url = new URL(item.file.replace(/^\/+/, ""), this.options.baseUrl).href;
    let audio = this.audioCache.get(item.id);
    if (!audio || audio.dataset.source !== url) {
      audio = new Audio(url);
      audio.preload = this.options.preload;
      audio.dataset.source = url;
      this.audioCache.set(item.id, audio);
    }
    return audio;
  }

  async play(id, options = {}) {
    await this.init();
    const item = this._find(id);
    if (!item.enabled || this.muted || !item.file) return false;
    const audio = this._audio(item);
    audio.pause();
    audio.currentTime = 0;
    const itemVolume = this._clamp(item.volume ?? 1, 0, 1);
    const extraVolume = this._clamp(options.volume ?? 1, 0, 1);
    audio.volume = this._clamp(this.globalVolume * itemVolume * extraVolume, 0, 1);
    try {
      await audio.play();
      return true;
    } catch (error) {
      this.options.onError(error);
      return false;
    }
  }

  async playRandom(category, options = {}) {
    await this.init();
    const candidates = this.manifest.sounds.filter(s =>
      s.category === category && s.enabled && s.file
    );
    if (!candidates.length || this.muted) return false;
    const item = candidates[Math.floor(Math.random() * candidates.length)];
    return this.play(item.id, options);
  }

  setVolume(value) {
    this.globalVolume = this._clamp(value, 0, 1);
    this._saveSettings();
    return this.globalVolume;
  }

  getVolume() { return this.globalVolume; }

  mute(value = true) {
    this.muted = Boolean(value);
    this._saveSettings();
    return this.muted;
  }

  toggleMute() { return this.mute(!this.muted); }
  isMuted() { return this.muted; }

  async list() {
    await this.init();
    return this.manifest.sounds.map(item => ({ ...item }));
  }

  async categories() {
    await this.init();
    return [...new Set(this.manifest.sounds.map(item => item.category))];
  }

  async stop(id) {
    if (id) {
      const audio = this.audioCache.get(id);
      if (audio) audio.pause();
      return;
    }
    for (const audio of this.audioCache.values()) audio.pause();
  }

  async stopAll() { return this.stop(); }
}

export function createTeacherSound(options = {}) {
  return new TeacherSoundLibrary(options);
}

export const TeacherSound = createTeacherSound();
export default TeacherSound;
