const Input = {
  canvas: null,
  handlers: {},
  pointerStart: null,
  pointerDown: false,
  pointerConsumed: false,
  pressedKeys: {},
  audioGestureSent: false,

  init(canvas, handlers) {
    this.canvas = canvas;
    this.handlers = handlers || {};
    this.bindPointerEvents();
    this.bindKeyboardEvents();
  },

  bindPointerEvents() {
    const down = (event) => {
      const point = this.eventPoint(event);
      if (!point) return;
      this.emitFirstGesture();
      this.pointerDown = true;
      this.pointerStart = point;
      this.pointerConsumed = false;
      if (event.pointerId !== undefined && this.canvas.setPointerCapture) {
        try {
          this.canvas.setPointerCapture(event.pointerId);
        } catch (error) {}
      }
      if (this.handlers.onPointerDown) this.pointerConsumed = this.handlers.onPointerDown(point) === true;
      event.preventDefault();
    };

    const move = (event) => {
      if (!this.pointerDown || !this.pointerStart) return;
      const point = this.eventPoint(event);
      if (!point) return;
      if (!this.pointerConsumed) this.pointerConsumed = this.resolvePointerGesture(this.pointerStart, point, false);
      if (this.handlers.onPointerMove) this.handlers.onPointerMove(point);
      event.preventDefault();
    };

    const up = (event) => {
      if (!this.pointerDown || !this.pointerStart) return;
      const point = this.eventPoint(event) || this.pointerStart;
      const start = this.pointerStart;
      const consumed = this.pointerConsumed;
      this.pointerDown = false;
      this.pointerStart = null;
      this.pointerConsumed = false;
      if (this.handlers.onPointerUp) this.handlers.onPointerUp(point, { consumed });
      if (!consumed) this.resolvePointerGesture(start, point, true);
      event.preventDefault();
    };

    this.canvas.addEventListener('pointerdown', down, { passive: false });
    this.canvas.addEventListener('pointermove', move, { passive: false });
    this.canvas.addEventListener('pointerup', up, { passive: false });
    this.canvas.addEventListener('pointercancel', up, { passive: false });
  },

  bindKeyboardEvents() {
    window.addEventListener('keydown', (event) => {
      this.emitFirstGesture();
      const key = event.key;
      if (this.pressedKeys[key]) return;
      this.pressedKeys[key] = true;
      const action = this.keyToAction(key);
      if (action) {
        this.emitAction(action, { source: 'keyboard' });
        event.preventDefault();
      }
    });

    window.addEventListener('keyup', (event) => {
      this.pressedKeys[event.key] = false;
      if (event.key === 's' || event.key === 'S' || event.key === 'ArrowDown') {
        this.emitAction('crouchEnd', { source: 'keyboard' });
        event.preventDefault();
      }
    });
  },

  keyToAction(key) {
    if (key === 'a' || key === 'A' || key === 'ArrowLeft') return 'moveLeft';
    if (key === 'd' || key === 'D' || key === 'ArrowRight') return 'moveRight';
    if (key === 'w' || key === 'W' || key === 'ArrowUp' || key === ' ') return 'jump';
    if (key === 's' || key === 'S' || key === 'ArrowDown') return 'crouch';
    if (key === 'Enter') return 'interact';
    if (key === 'Escape') return 'pause';
    return '';
  },

  resolvePointerGesture(start, end, allowTap) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const threshold = CONFIG.Input.swipeThreshold;

    if (Math.max(absX, absY) >= threshold) {
      if (absX > absY) {
        this.emitAction(dx < 0 ? 'moveLeft' : 'moveRight', { source: 'swipe', point: end });
      } else {
        this.emitAction(dy < 0 ? 'jump' : 'crouch', { source: 'swipe', point: end });
      }
      return true;
    }

    if (allowTap && this.handlers.onTap) {
      this.handlers.onTap(end);
      return true;
    }
    return false;
  },

  eventPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    const source = event.changedTouches ? event.changedTouches[0] : event;
    if (!source) return null;
    return {
      x: (source.clientX - rect.left) * (CONFIG.Screen.width / rect.width),
      y: (source.clientY - rect.top) * (CONFIG.Screen.height / rect.height)
    };
  },

  emitAction(action, data) {
    if (this.handlers.onAction) this.handlers.onAction(action, data || {});
  },

  emitFirstGesture() {
    if (this.audioGestureSent) return;
    this.audioGestureSent = true;
    if (this.handlers.onFirstGesture) this.handlers.onFirstGesture();
  }
};
