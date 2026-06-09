const Utils = {
  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  },

  lerp(start, end, t) {
    return start + (end - start) * Utils.clamp(t, 0, 1);
  },

  easeOutQuad(t) {
    const n = Utils.clamp(t, 0, 1);
    return 1 - (1 - n) * (1 - n);
  },

  easeInOutQuad(t) {
    const n = Utils.clamp(t, 0, 1);
    return n < 0.5 ? 2 * n * n : 1 - Math.pow(-2 * n + 2, 2) / 2;
  },

  rand(min, max) {
    return min + Math.random() * (max - min);
  },

  randInt(min, max) {
    return Math.floor(Utils.rand(min, max + 1));
  },

  choice(list) {
    return list[Math.floor(Math.random() * list.length)];
  },

  weightedChoice(items, getWeight) {
    const weights = items.map((item) => Math.max(0, getWeight(item)));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    if (total <= 0) return Utils.choice(items);
    let roll = Math.random() * total;
    for (let i = 0; i < items.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  },

  rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  },

  formatTime(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  },

  roundRect(ctx, x, y, w, h, radius) {
    const r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  },

  fillRoundRect(ctx, x, y, w, h, radius, fillStyle) {
    Utils.roundRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = fillStyle;
    ctx.fill();
  },

  strokeRoundRect(ctx, x, y, w, h, radius, strokeStyle, lineWidth) {
    Utils.roundRect(ctx, x, y, w, h, radius);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  },

  drawText(ctx, text, x, y, options = {}) {
    ctx.save();
    ctx.font = options.font || CONFIG.UI.fonts.body;
    ctx.fillStyle = options.color || CONFIG.UI.colors.ink;
    ctx.textAlign = options.align || 'left';
    ctx.textBaseline = options.baseline || 'top';
    if (options.shadow) {
      ctx.shadowColor = options.shadowColor || 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = options.shadowBlur || 8;
      ctx.shadowOffsetY = options.shadowOffsetY || 2;
    }
    ctx.fillText(text, x, y);
    ctx.restore();
  },

  wrapText(ctx, text, maxWidth, font) {
    ctx.save();
    ctx.font = font || CONFIG.UI.fonts.body;
    const chars = String(text).split('');
    const lines = [];
    let line = '';
    chars.forEach((char) => {
      const test = line + char;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = char;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    ctx.restore();
    return lines;
  },

  drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, options = {}) {
    const lines = Utils.wrapText(ctx, text, maxWidth, options.font);
    ctx.save();
    ctx.font = options.font || CONFIG.UI.fonts.body;
    ctx.fillStyle = options.color || CONFIG.UI.colors.ink;
    ctx.textAlign = options.align || 'left';
    ctx.textBaseline = 'top';
    if (options.shadow) {
      ctx.shadowColor = options.shadowColor || 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = options.shadowBlur || 8;
      ctx.shadowOffsetY = options.shadowOffsetY || 2;
    }
    lines.forEach((line, index) => {
      let drawX = x;
      if (options.align === 'center') drawX = x + maxWidth / 2;
      if (options.align === 'right') drawX = x + maxWidth;
      ctx.fillText(line, drawX, y + index * lineHeight);
    });
    ctx.restore();
    return lines.length;
  },

  drawImageCover(ctx, image, x, y, w, h) {
    if (!image || !image.complete || image.naturalWidth === 0) return false;
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const sw = w / scale;
    const sh = h / scale;
    const sx = (image.naturalWidth - sw) / 2;
    const sy = (image.naturalHeight - sh) / 2;
    ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
    return true;
  },

  drawImageContain(ctx, image, x, y, w, h) {
    if (!image || !image.complete || image.naturalWidth === 0) return false;
    const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
    const dw = image.naturalWidth * scale;
    const dh = image.naturalHeight * scale;
    ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    return true;
  },

  saveData(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      return false;
    }
    return true;
  },

  loadData(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? Object.assign({}, fallback, JSON.parse(raw)) : fallback;
    } catch (error) {
      return fallback;
    }
  },

  pointInRect(point, rect) {
    return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  },

  distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
};
