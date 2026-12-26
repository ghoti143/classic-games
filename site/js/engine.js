// Shared drawing, sound and input helpers. Games register themselves with Arcade.register().
// A game draws on a 960x600 board that main.js scales to fit the window. With view(env) it can
// show just part of that, or use another shape when env.tall says the screen is upright.
'use strict';
const Arcade = { games: [], register(g) { this.games.push(g); } };

const C = {
  ink: '#171a2b', deep: '#10121f', panel: '#262c4a', line: '#39416b', cream: '#fff4dc', dim: '#aab1d6',
  red: '#ff5d5d', orange: '#ff9f43', yellow: '#ffd23f', green: '#3ddc84', teal: '#2ec4b6',
  blue: '#4d9dff', purple: '#a06cff', pink: '#ff7ac6',
};

const rand = (a, b) => a + Math.random() * (b - a);
const randInt = n => Math.floor(Math.random() * n);
const pick = list => list[randInt(list.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const Draw = {
  bg(ctx, color) { ctx.fillStyle = color; ctx.fillRect(0, 0, 1000, 1000); },
  box(ctx, x, y, w, h, r, color) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (color) { ctx.fillStyle = color; ctx.fill(); }
  },
  circle(ctx, x, y, r, color) {
    ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  },
  text(ctx, str, x, y, size, color, align) {
    ctx.font = '800 ' + size + 'px ui-rounded, "Arial Rounded MT Bold", "Helvetica Neue", sans-serif';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  },
  emoji(ctx, str, x, y, size) {
    ctx.font = size + 'px "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000'; ctx.fillText(str, x, y);
  },
  /// Pixel art: rows of characters, '#' uses `color`, other characters look up `more`.
  sprite(ctx, rows, x, y, px, color, more) {
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const ch = rows[r][c];
        if (ch === '.') continue;
        ctx.fillStyle = ch === '#' ? color : more[ch];
        ctx.fillRect(x + c * px, y + r * px, px + 0.3, px + 0.3);
      }
    }
  },
  star(ctx, x, y, r, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.48 : r;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  },
  /// Pre-draws something that never changes, so each frame only has to copy it.
  layer(w, h, paint) {
    const cv = document.createElement('canvas');
    cv.width = w * 2; cv.height = h * 2;
    const ctx = cv.getContext('2d');
    ctx.scale(2, 2); paint(ctx);
    return cv;
  },
};

class Particles {
  constructor() { this.list = []; }
  burst(x, y, color, n) {
    for (let i = 0; i < (n || 12); i++) {
      const a = rand(0, Math.PI * 2), v = rand(40, 220);
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rand(0.25, 0.6), color });
    }
  }
  update(dt) {
    for (const p of this.list) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
    this.list = this.list.filter(p => p.t > 0);
  }
  draw(ctx) {
    for (const p of this.list) {
      const s = 3 + p.t * 8;
      ctx.fillStyle = p.color; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
  }
}

const Sound = {
  muted: false, ctx: null,
  /// Browsers only allow audio after a key press or click, so main.js calls this from those.
  wake() {
    if (this.muted && !Music.on) return;
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state !== 'running') this.ctx.resume();
    } catch (e) { this.ctx = null; }
  },
  tone(freq, dur, opt) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const o = opt || {}, t = this.ctx.currentTime + (o.at || 0);
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    gain.gain.setValueAtTime(o.vol || 0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur);
  },
  tick() { this.tone(300, 0.04, { vol: 0.03 }); },
  blip() { this.tone(520, 0.07); },
  good() { this.tone(520, 0.08); this.tone(780, 0.12, { at: 0.07 }); },
  shoot() { this.tone(900, 0.12, { to: 200, vol: 0.035 }); },
  boom() { this.tone(180, 0.3, { type: 'sawtooth', to: 40, vol: 0.08 }); },
  bad() { this.tone(320, 0.45, { type: 'triangle', to: 70, vol: 0.14 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, { at: i * 0.11 })); },
};

/// A deep copy of some of an object's fields, for saved games: keep(game, 'score lives')
const keep = (from, names) => JSON.parse(JSON.stringify(Object.assign({}, ...names.split(' ').map(k => ({ [k]: from[k] })))));
