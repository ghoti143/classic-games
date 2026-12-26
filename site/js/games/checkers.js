'use strict';
(() => {
  // Board: 64 squares. 1 and 2 are the players' pieces, 3 and 4 the same players' kings.
  // Player 1 starts at the bottom and moves up.
  const S = 73, O = 8, COLORS = ['', C.red, C.cream];
  const owner = v => (v ? (v - 1) % 2 + 1 : 0), king = v => v > 2;
  const steps = v => (king(v) ? [-1, 1] : owner(v) === 1 ? [-1] : [1]);
  const cx = i => O + (i % 8 + 0.5) * S, cy = i => O + (Math.floor(i / 8) + 0.5) * S;
  const crown = (v, i) => (v === 1 && i < 8 || v === 2 && i > 55 ? v + 2 : v);

  function jumpsFrom(b, i) {
    const v = b[i], r = Math.floor(i / 8), c = i % 8, out = [];
    for (const dr of steps(v)) for (const dc of [-1, 1]) {
      const r2 = r + dr * 2, c2 = c + dc * 2;
      if (r2 < 0 || r2 > 7 || c2 < 0 || c2 > 7) continue;
      const over = (r + dr) * 8 + c + dc, to = r2 * 8 + c2;
      if (b[over] && owner(b[over]) !== owner(v) && !b[to]) out.push({ from: i, to, over });
    }
    return out;
  }
  function stepsFrom(b, i) {
    const r = Math.floor(i / 8), c = i % 8, out = [];
    for (const dr of steps(b[i])) for (const dc of [-1, 1]) {
      const r2 = r + dr, c2 = c + dc;
      if (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && !b[r2 * 8 + c2]) out.push({ from: i, to: r2 * 8 + c2 });
    }
    return out;
  }
  /// Single hops a player may make now. If any piece can capture, one must.
  function moves(b, who) {
    const mine = []; b.forEach((v, i) => { if (owner(v) === who) mine.push(i); });
    const jumps = [].concat(...mine.map(i => jumpsFrom(b, i)));
    return jumps.length ? jumps : [].concat(...mine.map(i => stepsFrom(b, i)));
  }
  /// Makes one hop. Returns the new board and whether the same piece must jump again.
  function hop(b, m) {
    const n = b.slice(), before = n[m.from];
    n[m.from] = 0; n[m.to] = crown(before, m.to);
    if (m.over === undefined) return { b: n, again: false };
    n[m.over] = 0;
    return { b: n, again: n[m.to] === before && jumpsFrom(n, m.to).length > 0 };   // a new king stops
  }
  function judge(b, me) {
    let t = 0;
    b.forEach((v, i) => {
      if (!v) return;
      const r = Math.floor(i / 8), c = i % 8, ahead = owner(v) === 1 ? 7 - r : r;
      t += (owner(v) === me ? 1 : -1) * (king(v) ? 170 : 100 + ahead * 3 + (ahead === 0 ? 8 : 0)) + (owner(v) === me ? 1 : -1) * (c > 1 && c < 6 ? 2 : 0);
    });
    return t;
  }
  function look(b, who, depth, lo, hi, from) {
    const list = from === undefined ? moves(b, who) : jumpsFrom(b, from);
    if (!list.length) return -10000 - depth;
    if (depth <= 0 && list[0].over === undefined) return judge(b, who);
    for (const m of list) {
      const r = hop(b, m), v = r.again ? look(r.b, who, depth, lo, hi, m.to) : -look(r.b, 3 - who, depth - 1, -hi, -lo);
      if (v > lo) lo = v;
      if (lo >= hi) break;
    }
    return lo;
  }
  function think(b, who, level, from) {
    const list = from === undefined ? moves(b, who) : jumpsFrom(b, from), depth = [1, 3, 6][level], fuzz = [60, 12, 2][level];
    let best = list[0], top = -Infinity;
    for (const m of shuffle(list.slice())) {
      const r = hop(b, m);
      const v = (r.again ? look(r.b, who, depth, -1e6, 1e6, m.to) : -look(r.b, 3 - who, depth - 1, -1e6, 1e6)) + rand(0, fuzz);
      if (v > top) { top = v; best = m; }
    }
    return best;
  }

  function piece(ctx, x, y, r, v) {
    Draw.circle(ctx, x, y + r * 0.12, r, 'rgba(0,0,0,.35)'); Draw.circle(ctx, x, y, r, COLORS[owner(v)]);
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, Math.PI * 2); ctx.stroke();
    if (!king(v)) return;
    ctx.beginPath();
    [[-0.45, 0.32], [-0.5, -0.3], [-0.22, -0.02], [0, -0.45], [0.22, -0.02], [0.5, -0.3], [0.45, 0.32]].forEach(([a, b]) => ctx.lineTo(x + a * r, y + b * r));
    ctx.closePath(); ctx.fillStyle = C.yellow; ctx.fill(); ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2; ctx.stroke();
  }
  function squares(ctx, s, n) { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { ctx.fillStyle = (r + c) % 2 ? '#3f7d5a' : '#e9dcbc'; ctx.fillRect(c * s, r * s, s, s); } }

  class Game {
    constructor(env) {
      this.env = env;
      this.b = Array.from({ length: 64 }, (_, i) => ((i % 8 + Math.floor(i / 8)) % 2 ? (i < 24 ? 2 : i > 39 ? 1 : 0) : 0));
      this.turn = 1; this.sel = null; this.chain = undefined; this.anim = null; this.wait = 0; this.quiet = 0; this.cur = null; this.end = null;
      this.fx = new Particles(); this.refresh();
    }
    refresh() {
      this.can = this.chain === undefined ? moves(this.b, this.turn) : jumpsFrom(this.b, this.chain);
      const left = w => this.b.filter(v => owner(v) === w).length, two = this.env.players === 2;
      this.env.hud({ Turn: two ? (this.turn === 1 ? 'Red' : 'White') : this.turn === 1 ? 'You' : 'Them', [two ? 'Red' : 'You']: left(1), [two ? 'White' : 'Them']: left(2) });
    }
    get mine() { return !this.anim && !this.end && (this.env.players === 2 || this.turn === 1); }
    tapSquare(i) {
      if (!this.mine) return;
      const move = this.can.find(m => m.from === this.sel && m.to === i);
      if (move) this.go(move);
      else if (this.can.some(m => m.from === i)) { this.sel = i; Sound.tick(); }
      else if (this.chain === undefined) this.sel = null;
    }
    pointer(type, x, y) {
      const c = Math.floor((x - O) / S), r = Math.floor((y - O) / S);
      if (type !== 'down' || c < 0 || r < 0 || c > 7 || r > 7) return;
      this.cur = null; this.tapSquare(r * 8 + c);
    }
    key(k, dir) {
      if (dir) {
        if (this.cur === null) { this.cur = this.can.length ? this.can[0].from : 44; return; }
        const c = this.cur % 8 + DIRS[dir][0], r = Math.floor(this.cur / 8) + DIRS[dir][1];
        if (c >= 0 && r >= 0 && c < 8 && r < 8) this.cur = r * 8 + c;
      } else if ((k === 'space' || k === 'enter') && this.cur !== null) this.tapSquare(this.cur);
    }
    go(m) { this.anim = { m, v: this.b[m.from], t: 0 }; this.sel = null; }
    land(m) {
      const r = hop(this.b, m), crowned = king(r.b[m.to]) && !king(this.b[m.from]);
      this.b = r.b;
      if (m.over !== undefined) { this.fx.burst(cx(m.over), cy(m.over), COLORS[3 - this.turn], 14); Sound.good(); this.quiet = 0; } else { Sound.tone(200, 0.07); this.quiet++; }
      if (crowned) { this.fx.burst(cx(m.to), cy(m.to), C.yellow, 24); Sound.win(); this.quiet = 0; }
      if (r.again) { this.chain = this.sel = m.to; this.wait = 0.25; this.refresh(); return; }
      this.chain = undefined; this.turn = 3 - this.turn; this.wait = 0.45; this.refresh();
      if (!this.can.length) this.end = { who: 3 - this.turn, t: 0.9 };
      else if (this.quiet >= 60) this.end = { who: 0, t: 0.5 };
    }
    update(dt) {
      this.fx.update(dt);
      if (this.end) {
        if ((this.end.t -= dt) > 0) return;
        const w = this.end.who, two = this.env.players === 2;
        this.env.over(!w ? { title: 'It’s a tie!', text: 'Nobody has captured anything for a long time.' } : { win: two || w === 1, title: two ? (w === 1 ? 'Red wins!' : 'White wins!') : w === 1 ? 'You win!' : 'The computer wins' });
      } else if (this.anim) {
        if ((this.anim.t += dt / 0.2) >= 1) { const { m } = this.anim; this.anim = null; this.land(m); }
      } else if (!this.mine && (this.wait -= dt) <= 0) this.go(think(this.b, this.turn, this.env.level, this.chain));
    }
    draw(ctx) {
      Draw.bg(ctx, '#5b3a29');
      ctx.save(); ctx.translate(O, O); squares(ctx, S, 8); ctx.restore();
      if (this.mine) for (const i of new Set(this.can.map(m => m.from))) {
        ctx.fillStyle = i === this.sel ? C.yellow : 'rgba(255,210,63,.45)'; ctx.fillRect(cx(i) - S / 2, cy(i) - S / 2, S, S);
      }
      this.b.forEach((v, i) => { if (v && !(this.anim && this.anim.m.from === i)) piece(ctx, cx(i), cy(i), S * 0.38, v); });
      if (this.mine && this.sel !== null) for (const m of this.can) if (m.from === this.sel) Draw.circle(ctx, cx(m.to), cy(m.to), 13, C.yellow);
      if (this.cur !== null) { ctx.strokeStyle = C.blue; ctx.lineWidth = 5; ctx.strokeRect(cx(this.cur) - S / 2 + 3, cy(this.cur) - S / 2 + 3, S - 6, S - 6); }
      if (this.anim) {
        const { m, v, t } = this.anim;
        piece(ctx, cx(m.from) + (cx(m.to) - cx(m.from)) * t, cy(m.from) + (cy(m.to) - cy(m.from)) * t - Math.sin(t * Math.PI) * (m.over === undefined ? 4 : 22), S * 0.4, v);
      }
      this.fx.draw(ctx);
    }
  }

  Arcade.register({
    id: 'checkers', music: 'calm', name: 'Checkers', color: '#e0a3ff', two: true, levelsOnlySolo: true, record: 'wins',
    goal: 'Jump over the other side’s pieces to take them all.',
    keys: () => [['Click', 'pick a glowing piece, then a dot'], ['Must jump', 'if you can take a piece, you have to'], ['Crown', 'reach the far side to move both ways']],
    touch: () => [['Tap', 'pick a glowing piece, then a dot'], ['Must jump', 'if you can take a piece, you have to'], ['Crown', 'reach the far side to move both ways']],
    view: () => [0, 0, 600, 600],
    saves: { get: g => (g.end || g.anim ? null : keep(g, 'b turn chain quiet')), set(g, d) { g.chain = undefined; Object.assign(g, d); g.wait = 0.5; g.sel = g.chain === undefined ? null : g.chain; g.refresh(); }, label: d => d.b.filter(v => v % 2).length + ' against ' + d.b.filter(v => v && v % 2 === 0).length },
    notes: ['The computer makes mistakes.', 'The computer pays attention.', 'The computer plans ahead. Good luck!'],
    create: env => new Game(env),
    parts: { moves, hop },
    icon(ctx) {
      squares(ctx, 64, 5);
      [[32, 96, 1], [96, 160, 2], [160, 96, 3], [224, 32, 2], [288, 96, 1], [224, 160, 1]].forEach(([x, y, v]) => piece(ctx, x, y, 25, v));
    },
  });
})();
