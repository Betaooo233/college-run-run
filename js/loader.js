const Loader = {
  images: {},
  audio: {},
  useFallback: false,
  total: 0,
  loaded: 0,

  loadAll(done) {
    this.images = {};
    this.audio = {};
    this.useFallback = false;
    this.loaded = 0;
    const imageEntries = this.collectImageEntries();
    const audioEntries = Object.entries(CONFIG.Assets.audio);
    this.total = imageEntries.length + audioEntries.length;

    if (this.total === 0) {
      this.updateProgress(1);
      done();
      return;
    }

    const finishOne = () => {
      this.loaded += 1;
      this.updateProgress(this.loaded / this.total);
      if (this.loaded >= this.total) {
        window.setTimeout(() => {
          const loading = document.getElementById('loading-screen');
          if (loading) loading.classList.add('is-hidden');
          done();
        }, 220);
      }
    };

    imageEntries.forEach(([key, src]) => this.loadImage(key, src, finishOne));
    audioEntries.forEach(([key, src]) => this.loadAudio(key, src, finishOne));
  },

  collectImageEntries() {
    const entries = [];
    const add = (key, value) => {
      if (Array.isArray(value)) {
        value.forEach((src, index) => add(`${key}.${index}`, src));
        return;
      }
      if (value && typeof value === 'object') {
        Object.entries(value).forEach(([childKey, childValue]) => add(`${key}.${childKey}`, childValue));
        return;
      }
      if (typeof value === 'string' && value.trim()) {
        entries.push([key, value]);
      }
    };
    Object.entries(CONFIG.Assets.images).forEach(([key, value]) => add(key, value));
    return entries;
  },

  loadImage(key, src, done) {
    const img = new Image();
    img.onload = () => {
      this.images[key] = img;
      done();
    };
    img.onerror = () => {
      this.useFallback = true;
      this.images[key] = null;
      done();
    };
    img.src = src;
  },

  loadAudio(key, src, done) {
    const audio = new Audio();
    let completed = false;
    const finish = (value) => {
      if (completed) return;
      completed = true;
      this.audio[key] = value;
      done();
    };
    audio.preload = 'auto';
    audio.oncanplaythrough = () => finish(audio);
    audio.onerror = () => finish(null);
    audio.src = src;
    audio.load();

    window.setTimeout(() => finish(audio), 1600);
  },

  updateProgress(progress) {
    const percent = Math.round(Utils.clamp(progress, 0, 1) * 100);
    const fill = document.getElementById('loading-fill');
    const text = document.getElementById('loading-text');
    if (fill) fill.style.width = `${percent}%`;
    if (text) text.textContent = `${percent}%`;
  },

  getImage(key) {
    return this.images[key] || null;
  },

  getAudio(key) {
    return this.audio[key] || null;
  },

  unlockAudio() {
    Object.values(this.audio).forEach((audio) => {
      if (!audio) return;
      const oldVolume = audio.volume;
      audio.volume = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = oldVolume;
        }).catch(() => {
          audio.volume = oldVolume;
        });
      } else {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = oldVolume;
      }
    });
  }
};
