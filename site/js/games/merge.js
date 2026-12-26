'use strict';
(() => {
  const COLORS = ['#efe3cb', '#f7cf8a', '#ffb05c', '#ff8a5c', '#ff6b6b', '#ff7ac6', '#c07cff', '#7f8cff', '#4d9dff', '#2ec4b6', '#3ddc84', '#ffd23f'];
  const color = v => COLORS[(Math.log2(v) - 1) % COLORS.length];
  function tile(ctx, x, y, s, v) {
    Draw.box(ctx, x - s / 2, y - s / 2, s, s, s * 0.12, color(v));
    const n = String(v); Draw.text(ctx, n, x, y + s * 0.03, s * [0, 0.5, 0.44, 0.36, 0.29, 0.24, 0.2][Math.min(n.length, 6)], C.ink);
  }

  /// Slides one line towards its start. Returns moves: { from, to, merged? } and the points made.
  function squash(line) {
    const moves = [], out = []; let points = 0;
    line.forEach((v, i) => {
      if (!v) return;
      const last = out[out.length - 1];
      if (last && last.v === v && !last.merged) { last.v *= 2; last.merged = true; points += last.v; moves.push({ from: i, to: out.length - 1, v }); }
      else { out.push({ v, merged: false }); moves.push({ from: i, to: out.length - 1, v }); }
    });
    return { moves, points, out: line.map((_, i) => (out[i] ? out[i].v : 0)) };
  }

  class Game {
    constructor(env) {
      this.env = env;
      this.n = env.byLevel(5, 4, 3); this.g = Array(this.n * this.n).fill(0);
      this.score = 0; this.best = 0; this.t = 1; this.moves = []; this.born = []; this.fx = new Particles();
      this.s = 580 / this.n;
      this.grow(); this.grow(); this.show();
    }
    show() { this.env.hud({ Score: this.score, Biggest: Math.max(...this.g) }); }
    grow() {
      const free = this.g.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
      if (!free.length) return;
      const i = pick(free); this.g[i] = Math.random() < 0.9 ? 2 : 4; this.born.push(i);
    }
    /// The squares of line k, starting from the side the tiles move to.
    line(dir, k) {
      return Array.from({ length: this.n }, (_, i) => {
        const j = dir === 'right' || dir === 'down' ? this.n - 1 - i : i;
        return dir === 'left' || dir === 'right' ? k * this.n + j : j * this.n + k;
      });
    }
    key(k, dir, repeat) {
      if (!dir || repeat || this.stuck) return;
      const next = this.g.slice(), moves = []; let points = 0;
      for (let l = 0; l < this.n; l++) {
        const at = this.line(dir, l), r = squash(at.map(i => this.g[i]));
        at.forEach((i, j) => { next[i] = r.out[j]; });
        r.moves.forEach(m => moves.push({ from: at[m.from], to: at[m.to], v: m.v }));
        points += r.points;
      }
      if (next.every((v, i) => v === this.g[i])) return;
      this.g = next; this.moves = moves; this.t = 0; this.born = []; this.score += points;
      const big = Math.max(...next);
      if (big > this.best && big >= 128) { this.cheer = { text: big + '!', t: 1.2 }; Sound.win(); } else if (points) Sound.good(); else Sound.tick();
      this.best = Math.max(this.best, big);
      this.grow(); this.show();
      if (!this.canMove()) this.stuck = 1.3;
    }
    canMove() {
      return this.g.some((v, i) => !v || (i + 1) % this.n && v === this.g[i + 1] || v === this.g[i + this.n]);
    }
    update(dt) {
      this.t = Math.min(1, this.t + dt / 0.11);
      if (this.cheer && (this.cheer.t -= dt) <= 0) this.cheer = null;
      if (this.stuck && (this.stuck -= dt) <= 0) this.env.over({ score: this.score, title: 'No more moves', text: 'Your biggest tile was ' + Math.max(...this.g) + '.' });
    }
    xy(i) { return [10 + (i % this.n + 0.5) * this.s, 10 + (Math.floor(i / this.n) + 0.5) * this.s]; }
    draw(ctx) {
      Draw.bg(ctx, '#4a4270');
      const s = this.s - 12;
      this.g.forEach((_, i) => { const [x, y] = this.xy(i); Draw.box(ctx, x - s / 2, y - s / 2, s, s, s * 0.12, '#5d5488'); });
      if (this.t < 1) {
        for (const m of this.moves) { const [ax, ay] = this.xy(m.from), [bx, by] = this.xy(m.to); tile(ctx, ax + (bx - ax) * this.t, ay + (by - ay) * this.t, s, m.v); }
      } else this.g.forEach((v, i) => { if (v) tile(ctx, ...this.xy(i), s, v); });
      if (this.cheer) { ctx.globalAlpha = Math.min(1, this.cheer.t * 2); Draw.box(ctx, 170, 235, 260, 130, 30, C.ink); Draw.text(ctx, this.cheer.text, 300, 304, 74, C.yellow); ctx.globalAlpha = 1; }
    }
  }

  Arcade.register({
    id: 'merge', music: 'calm', name: 'Double Up', color: '#f7cf8a', record: 'high',
    goal: 'Slide all the tiles at once. Two the same join and double!',
    keys: () => [['Arrow keys', 'slide the tiles'], ['Tip', 'keep the biggest in a corner']],
    touch: () => [['Swipe', 'slide the tiles'], ['Tip', 'keep the biggest in a corner']],
    swipe: 'once',
    view: () => [0, 0, 600, 600],
    saves: { get: g => (g.stuck ? null : keep(g, 'g score best')), set(g, d) { Object.assign(g, d); g.born = []; g.show(); }, label: d => d.score + ' points' },
    notes: ['Roomy 5 by 5 board.', 'Classic 4 by 4 board. Can you make 2048?', 'Tiny 3 by 3 board.'],
    create: env => new Game(env),
    parts: { squash },
    icon(ctx) {
      ctx.fillStyle = '#4a4270'; ctx.fillRect(0, 0, 320, 200);
      [[2, 0, 0], [8, 1, 0], [32, 2, 0], [4, 3, 0], [16, 0, 1], [128, 1, 1], [128, 2, 1], [64, 3, 1]].forEach(([v, c, r]) => tile(ctx, 46 + c * 76, 62 + r * 76, 68, v));
    },
  });
})();
