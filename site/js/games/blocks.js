'use strict';
(() => {
  const COLS = 10, ROWS = 20, S = 28, X = 340, Y = 20;
  const SHAPES = {
    I: [['....', '####', '....', '....'], C.teal], O: [['##', '##'], C.yellow],
    T: [['.#.', '###', '...'], C.purple], S: [['.##', '##.', '...'], C.green],
    Z: [['##.', '.##', '...'], C.red], J: [['#..', '###', '...'], C.blue],
    L: [['..#', '###', '...'], C.orange],
  };
  const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]];
  const turn = m => m.map((_, r) => m.map((__, c) => m[m.length - 1 - c][r]));
  const make = k => ({ k, m: SHAPES[k][0].map(r => [...r].map(ch => ch === '#')) });

  function cell(ctx, x, y, s, color) {
    Draw.box(ctx, x + 1, y + 1, s - 2, s - 2, s * 0.16, color);
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fillRect(x + s * 0.2, y + s * 0.16, s * 0.6, s * 0.12);
  }
  function drawPiece(ctx, m, color, x, y, s) {
    m.forEach((row, r) => row.forEach((on, c) => { if (on) cell(ctx, x + c * s, y + r * s, s, color); }));
  }

  class Game {
    constructor(env) {
      this.env = env;
      this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      this.bag = []; this.queue = [];
      this.score = 0; this.lines = 0;
      this.firstLevel = env.byLevel(1, 1, 5);
      this.hold = null; this.flash = null;
      while (this.queue.length < 3) this.queue.push(this.deal());
      this.spawn(this.next());
      this.show();
    }
    get lvl() { return this.firstLevel + Math.floor(this.lines / 10); }
    get fallTime() {
      const l = Math.min(this.lvl, 15) - 1;
      return Math.pow(0.8 - l * 0.007, l) * this.env.byLevel(1.5, 0.9, 0.9);
    }
    show() { this.env.hud({ Score: this.score, Lines: this.lines, Level: this.lvl }); }
    deal() {
      if (!this.bag.length) this.bag = shuffle(Object.keys(SHAPES));
      return this.bag.pop();
    }
    next() { this.queue.push(this.deal()); return this.queue.shift(); }
    spawn(k) {
      const p = make(k);
      p.x = Math.floor((COLS - p.m.length) / 2); p.y = k === 'I' ? -1 : 0;
      this.p = p; this.fall = 0; this.lock = 0; this.nudges = 0;
      if (!this.fits(p.m, p.x, p.y)) { this.dead = true; }
    }
    fits(m, x, y) {
      return m.every((row, r) => row.every((on, c) => {
        if (!on) return true;
        const cx = x + c, cy = y + r;
        return cx >= 0 && cx < COLS && cy < ROWS && (cy < 0 || !this.grid[cy][cx]);
      }));
    }
    shift(dx) {
      if (!this.fits(this.p.m, this.p.x + dx, this.p.y)) return;
      this.p.x += dx; this.touch(); Sound.tick();
    }
    /// Moving a landed piece buys a little more time, but not forever.
    touch() { if (this.nudges++ < 15) this.lock = 0; }
    rotate() {
      const m = turn(this.p.m);
      for (const [dx, dy] of KICKS) {
        if (this.fits(m, this.p.x + dx, this.p.y + dy)) {
          this.p.m = m; this.p.x += dx; this.p.y += dy; this.touch(); Sound.blip();
          return;
        }
      }
    }
    key(k, dir, repeat) {
      if (repeat || this.flash) return;
      if (dir === 'left' || dir === 'right') { this.shift(DIRS[dir][0]); this.slide = 0.18; this.slideDir = dir; }
      else if (dir === 'up') this.rotate();
      else if (k === 'space') {
        const y = this.ghostY();
        this.score += (y - this.p.y) * 2; this.p.y = y; this.land();
      } else if (k === 'c' && !this.held) {
        const old = this.hold;
        this.hold = this.p.k; this.spawn(old || this.next()); this.held = true; Sound.blip();
      }
    }
    gesture(type, g) {
      if (type === 'start') this.gx = this.gy = 0;
      if (this.flash || this.dead) return;
      if (type === 'tap' || type === 'double') this.rotate();
      else if (type === 'hold') this.key('c', null, false);
      else if (type === 'flick' && g.dir === 'down') this.key('space', null, false);
      else if (type === 'slide') {
        // One square per square of finger travel, in whichever direction the finger mostly moves.
        if (Math.abs(g.mx) > Math.abs(g.my)) this.gx += g.mx; else this.gy = Math.max(0, this.gy + g.my);
        while (Math.abs(this.gx) >= S) { this.shift(Math.sign(this.gx)); this.gx -= Math.sign(this.gx) * S; }
        while (this.gy >= S) {
          this.gy -= S;
          if (this.fits(this.p.m, this.p.x, this.p.y + 1)) { this.p.y++; this.fall = 0; this.score++; this.show(); }
        }
      }
    }
    ghostY() { let y = this.p.y; while (this.fits(this.p.m, this.p.x, y + 1)) y++; return y; }
    land() {
      const { m, x, y, k } = this.p;
      m.forEach((row, r) => row.forEach((on, c) => { if (on && y + r >= 0) this.grid[y + r][x + c] = SHAPES[k][1]; }));
      this.held = false;
      const full = [];
      this.grid.forEach((row, r) => { if (row.every(Boolean)) full.push(r); });
      if (full.length) {
        this.flash = { rows: full, t: 0.25 };
        this.score += [0, 100, 300, 500, 800][full.length] * this.lvl;
        full.length === 4 ? Sound.win() : Sound.good();
      } else { this.tone(); this.spawn(this.next()); }
      this.show();
    }
    tone() { Sound.tone(140, 0.08); }
    update(dt) {
      if (this.dead) { this.env.over({ score: this.score }); return; }
      if (this.flash) {
        if ((this.flash.t -= dt) > 0) return;
        const rows = this.flash.rows;
        this.grid = this.grid.filter((_, r) => !rows.includes(r));
        while (this.grid.length < ROWS) this.grid.unshift(Array(COLS).fill(null));
        this.lines += rows.length; this.flash = null;
        this.spawn(this.next()); this.show();
        return;
      }
      if (this.slideDir) {
        if (!this.env.held(this.slideDir)) this.slideDir = null;
        else if ((this.slide -= dt) <= 0) { this.shift(DIRS[this.slideDir][0]); this.slide = 0.05; }
      }
      const soft = this.env.held('down');
      if (this.fits(this.p.m, this.p.x, this.p.y + 1)) {
        this.fall += dt;
        const wait = soft ? Math.min(0.05, this.fallTime) : this.fallTime;
        if (this.fall >= wait) {
          this.fall = 0; this.p.y++;
          if (soft) { this.score++; this.show(); }
        }
      } else if ((this.lock += dt) > 0.5) this.land();
    }
    draw(ctx) {
      Draw.bg(ctx, C.ink);
      Draw.box(ctx, X - 6, Y - 6, COLS * S + 12, ROWS * S + 12, 10, C.line);
      ctx.fillStyle = C.deep; ctx.fillRect(X, Y, COLS * S, ROWS * S);
      ctx.fillStyle = '#1a1e33';
      for (let c = 1; c < COLS; c += 2) ctx.fillRect(X + c * S, Y, S, ROWS * S);
      this.grid.forEach((row, r) => {
        const lit = this.flash && this.flash.rows.includes(r);
        row.forEach((color, c) => { if (color) cell(ctx, X + c * S, Y + r * S, S, lit ? C.cream : color); });
      });
      if (!this.flash) {
        const color = SHAPES[this.p.k][1];
        ctx.save();
        ctx.beginPath(); ctx.rect(X, Y, COLS * S, ROWS * S); ctx.clip();
        ctx.globalAlpha = 0.25;
        drawPiece(ctx, this.p.m, color, X + this.p.x * S, Y + this.ghostY() * S, S);
        ctx.globalAlpha = 1;
        drawPiece(ctx, this.p.m, color, X + this.p.x * S, Y + this.p.y * S, S);
        ctx.restore();
      }
      Draw.text(ctx, 'Next', 700, 40, 22, C.dim);
      this.queue.slice(0, 3).forEach((k, i) => this.preview(ctx, k, 700, 100 + i * 90));
      Draw.text(ctx, this.env.touch ? 'Saved' : 'Saved (C)', 260, 40, 22, C.dim);
      if (this.hold) this.preview(ctx, this.hold, 260, 100);
    }
    preview(ctx, k, x, y) {
      const { m } = make(k), n = m.length, s = 24;
      const used = m.map((r, i) => r.some(Boolean) ? i : -1).filter(i => i >= 0);
      drawPiece(ctx, m, SHAPES[k][1], x - n * s / 2, y - (used[0] + used[used.length - 1] + 1) * s / 2, s);
    }
  }

  Arcade.register({
    id: 'blocks', music: 'action', name: 'Block Drop', color: C.teal, action: true, record: 'high',
    goal: 'Fill a whole row and it disappears. Don’t let the pile reach the top!',
    keys: () => [['← →', 'move'], ['↑', 'turn'], ['↓', 'fall faster'], ['Space', 'drop'], ['C', 'save a piece for later']],
    touch: () => [['Slide', 'move sideways, or down to fall faster'], ['Tap', 'turn'], ['Flick down', 'drop'], ['Hold', 'save a piece for later']],
    pads: [[['left'], ['right'], ['down', '', 'wide']], [['up', 'Turn', 'wide'], ['space', 'Drop'], ['c', 'Save']]],
    view: env => env.tall || env.touch ? [205, 0, 550, 600] : null,
    saves: {
      get: g => (g.flash || g.dead ? null : Object.assign(keep(g, 'grid bag queue hold score lines'), { piece: g.p.k })),
      set(g, d) { for (const k of ['grid', 'bag', 'queue', 'hold', 'score', 'lines']) g[k] = d[k]; g.spawn(d.piece); g.show(); }, label: d => d.lines + ' lines',
    },
    notes: ['Blocks fall slowly.', 'Speeds up as you clear rows.', 'Starts fast and gets faster.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = C.deep; ctx.fillRect(0, 0, 320, 200);
      const s = 40, base = ['JJ.LLL.Z', 'JOOLSSZZ', 'JOO.TSSZ'];
      base.forEach((row, r) => [...row].forEach((k, c) => { if (k !== '.') cell(ctx, c * s, 80 + r * s, s, SHAPES[k][1]); }));
      drawPiece(ctx, make('T').m, C.purple, 3 * s, -8, s);
    },
  });
})();
