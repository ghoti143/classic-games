'use strict';
(() => {
  const NUM = ['', '#2f6fe0', '#1d8a45', '#d83a3a', '#7a3fc0', '#b8562a', '#1a8a8a', '#333', '#777'];
  const BTN = { x: 380, y: 552, w: 200, h: 40 }, BTN_TALL = { x: 180, y: 822, w: 240, h: 66 };

  function flag(ctx, x, y, s) {
    ctx.fillStyle = C.ink; ctx.fillRect(x - s * 0.1, y - s * 0.32, s * 0.08, s * 0.64); ctx.fillRect(x - s * 0.24, y + s * 0.26, s * 0.4, s * 0.08);
    ctx.beginPath(); ctx.moveTo(x - s * 0.03, y - s * 0.34); ctx.lineTo(x + s * 0.32, y - s * 0.14); ctx.lineTo(x - s * 0.03, y + s * 0.04); ctx.fillStyle = C.red; ctx.fill();
  }
  function mine(ctx, x, y, s) {
    ctx.strokeStyle = C.ink; ctx.lineWidth = s * 0.08; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, dx = Math.cos(a) * s * 0.36, dy = Math.sin(a) * s * 0.36; ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); }
    ctx.stroke(); Draw.circle(ctx, x, y, s * 0.25, C.ink); Draw.circle(ctx, x - s * 0.08, y - s * 0.08, s * 0.06, '#fff');
  }

  class Game {
    constructor(env) {
      this.env = env;
      [this.cols, this.rows, this.count] = env.byLevel([10, 8, 10], [16, 11, 28], [22, 13, 55]);
      if (env.tall) [this.cols, this.rows] = [this.rows, this.cols];
      const [w, h] = env.tall ? [600, 810] : [960, 544];
      this.btn = env.tall ? BTN_TALL : BTN;
      this.s = Math.min(Math.floor((w - (env.tall ? 8 : 60)) / this.cols), Math.floor((h - 14) / this.rows));
      this.x = (w - this.cols * this.s) / 2; this.y = 4 + (h - this.rows * this.s) / 2;
      this.cells = Array.from({ length: this.cols * this.rows }, (_, i) => ({ c: i % this.cols, r: Math.floor(i / this.cols), n: 0 }));
      this.time = 0; this.laid = false; this.flagging = false; this.end = null; this.fx = new Particles();
      this.show();
    }
    show() { this.env.hud({ 'Mines left': this.count - this.cells.filter(q => q.flag).length, Time: Math.floor(this.time) }); }
    cell(c, r) { return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? null : this.cells[r * this.cols + c]; }
    around(q) {
      const out = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const o = (dc || dr) && this.cell(q.c + dc, q.r + dr);
        if (o) out.push(o);
      }
      return out;
    }
    /// Mines are laid after the first click, so that click always opens a safe patch.
    lay(first) {
      const near = [first, ...this.around(first)];
      shuffle(this.cells.filter(q => !near.includes(q))).slice(0, this.count).forEach(q => { q.mine = true; });
      for (const q of this.cells) q.n = this.around(q).filter(o => o.mine).length;
      this.laid = true;
    }
    key(k) { if (k === 'f') { this.flagging = !this.flagging; Sound.tick(); } }
    pointer(type, x, y, second, id, touch) {
      const q = this.cell(Math.floor((x - this.x) / this.s), Math.floor((y - this.y) / this.s)), BTN = this.btn;
      this.hover = touch ? null : q;
      if (this.end) return;
      if (type === 'down' && x > BTN.x && x < BTN.x + BTN.w && y > BTN.y && y < BTN.y + BTN.h) { this.key('f'); return; }
      if (!touch) { if (type === 'down' && q) this.act(q, second); return; }
      // Fingers: a quick tap opens on release; holding still places a flag (see update).
      if (type === 'down') this.press = q && { q, t: 0 };
      else if (type === 'cancel' || this.press && q !== this.press.q) this.press = null;
      else if (type === 'up' && this.press) { this.press = null; this.act(q, false); }
    }
    act(q, second) {
      if (q.open) this.chord(q);
      else if (second || this.flagging) { q.flag = !q.flag; Sound.blip(); }
      else if (!q.flag) { if (!this.laid) this.lay(q); this.reveal([q]); Sound.tick(); }
      this.show();
    }
    /// Clicking a number with all its flags placed opens the squares around it.
    chord(q) {
      const near = this.around(q);
      if (q.n && near.filter(o => o.flag).length === q.n) this.reveal(near.filter(o => !o.flag && !o.open));
    }
    reveal(list) {
      const todo = [...list];
      while (todo.length) {
        const q = todo.pop();
        if (q.open || q.flag) continue;
        q.open = true;
        if (q.mine) { q.boom = true; this.end = { win: false, t: 1.3 }; Sound.boom(); this.fx.burst(this.x + (q.c + 0.5) * this.s, this.y + (q.r + 0.5) * this.s, C.orange, 40); return; }
        if (!q.n) todo.push(...this.around(q));
      }
      if (this.cells.every(q => q.open || q.mine)) { this.end = { win: true, t: 0.7 }; for (const q of this.cells) if (q.mine) q.flag = true; }
    }
    update(dt) {
      this.fx.update(dt);
      if (this.press && (this.press.t += dt) > 0.4) { const { q } = this.press; this.press = null; if (!q.open) this.act(q, true); }
      if (this.end) {
        if ((this.end.t -= dt) <= 0) this.env.over({ win: this.end.win, score: Math.max(1, Math.floor(this.time)), title: this.end.win ? 'All clear!' : 'Boom!', text: this.end.win ? 'You found every mine.' : 'That one was a mine.' });
      } else if (this.laid) { this.time += dt; this.show(); }
    }
    draw(ctx) {
      const s = this.s, lost = this.end && !this.end.win;
      Draw.bg(ctx, '#33506b');
      for (const q of this.cells) {
        const x = this.x + q.c * s, y = this.y + q.r * s, mx = x + s / 2, my = y + s / 2, odd = (q.c + q.r) % 2;
        if (q.open || lost && q.mine && !q.flag) {
          ctx.fillStyle = q.boom ? C.red : odd ? '#ead9b6' : '#f3e6c8'; ctx.fillRect(x, y, s, s);
          if (q.mine) mine(ctx, mx, my, s); else if (q.n) Draw.text(ctx, q.n, mx, my + 1, s * 0.6, NUM[q.n]);
        } else {
          ctx.fillStyle = q === this.hover && !this.end ? '#c5ec8a' : odd ? '#8ccb5a' : '#99d765'; ctx.fillRect(x, y, s, s);
          if (q.flag) flag(ctx, mx, my, s);
        }
      }
      const { x, y, w, h } = this.btn, on = this.flagging, my = y + h / 2;
      Draw.box(ctx, x, y, w, h, 10, on ? C.cream : '#223a50');
      flag(ctx, x + h * 0.7, my, h * 0.85);
      Draw.text(ctx, (on ? 'Flags on' : 'Flags off') + (this.env.touch ? '' : ' (F)'), x + w / 2 + h * 0.35, my + 1, h * 0.36 + 3.6, on ? C.ink : C.cream);
      this.fx.draw(ctx);
    }
  }

  Arcade.register({
    id: 'mines', music: 'calm', name: 'Mine Finder', color: '#99d765', record: 'low', unit: ' seconds',
    goal: 'Open every square that isn’t a mine. A number tells you how many mines touch it.',
    keys: (n, tall, device) => [['Click', 'open a square'], [device === 'Mac' || device === 'Chromebook' ? 'Two-finger click' : 'Right-click', 'place a flag'], ['F', 'make normal clicks place flags']],
    touch: () => [['Tap', 'open a square'], ['Press and hold', 'place a flag'], ['Flag button', 'make taps place flags']],
    view: env => env.tall ? [0, 0, 600, 900] : null,
    saves: {
      get: g => (g.end ? null : Object.assign(keep(g, 'cols time laid'), { cells: g.cells.map(q => Object.assign({}, q)) })),
      set(g, d) {   // a phone turned the other way swaps rows and columns
        const turned = d.cols !== g.cols;
        d.cells.forEach(q => { const o = g.cell(turned ? q.r : q.c, turned ? q.c : q.r); Object.assign(o, q, { c: o.c, r: o.r }); });
        g.time = d.time; g.laid = d.laid; g.show();
      }, label: d => Math.floor(d.time) + ' seconds',
    },
    notes: ['Small field, 10 mines.', 'Bigger field, 28 mines.', 'Huge field, 55 mines.'],
    create: env => new Game(env),
    icon(ctx) {
      ['1f..', '12f.', '.m1.'].forEach((row, r) => { for (let c = -1; c < 5; c++) {
        const s = 67, x = c * s + 26, y = r * s, ch = row[c] || '.', odd = (r + c) & 1, up = ch === '.' || ch === 'f';
        ctx.fillStyle = up ? (odd ? '#8ccb5a' : '#99d765') : odd ? '#ead9b6' : '#f3e6c8'; ctx.fillRect(x, y, s + 1, s + 1);
        if (ch === 'f') flag(ctx, x + s / 2, y + s / 2, s); else if (ch === 'm') mine(ctx, x + s / 2, y + s / 2, s);
        else if (!up) Draw.text(ctx, ch, x + s / 2, y + s / 2, 40, NUM[ch]);
      } });
    },
  });
})();
