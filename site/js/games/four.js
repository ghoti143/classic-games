'use strict';
(() => {
  const COLS = 7, ROWS = 6, S = 82, X = (960 - COLS * S) / 2, Y = 96, COLORS = ['', C.red, C.yellow];
  const cx = c => X + (c + 0.5) * S, cy = r => Y + (r + 0.5) * S;
  const LINES = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
    const ec = c + dc * 3, er = r + dr * 3;
    if (ec >= 0 && ec < COLS && er < ROWS) LINES.push([0, 1, 2, 3].map(i => (r + dr * i) * COLS + c + dc * i));
  }
  const ORDER = [3, 2, 4, 1, 5, 0, 6];
  const landing = (b, c) => { for (let r = ROWS - 1; r >= 0; r--) if (!b[r * COLS + c]) return r; return -1; };
  const winLine = b => LINES.find(l => b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]] && b[l[0]] === b[l[3]]);

  function judge(b, me) {
    let total = 0;
    for (const l of LINES) {
      let mine = 0, theirs = 0;
      for (const i of l) { if (b[i] === me) mine++; else if (b[i]) theirs++; }
      if (mine && theirs) continue;
      total += [0, 1, 6, 30, 0][mine] - [0, 1, 6, 30, 0][theirs];
    }
    for (let r = 0; r < ROWS; r++) { const v = b[r * COLS + 3]; if (v) total += v === me ? 3 : -3; }
    return total;
  }
  function look(b, me, depth, lo, hi) {
    if (winLine(b)) return -10000 - depth;   // the player who just moved has won
    if (depth === 0) return judge(b, me);
    let best = -Infinity;
    for (const c of ORDER) {
      const r = landing(b, c);
      if (r < 0) continue;
      b[r * COLS + c] = me;
      const v = -look(b, 3 - me, depth - 1, -hi, -lo);
      b[r * COLS + c] = 0;
      if (v > best) best = v;
      if (v > lo) lo = v;
      if (lo >= hi) break;
    }
    return best === -Infinity ? 0 : best;
  }
  function think(b, me, level) {
    const moves = ORDER.filter(c => landing(b, c) >= 0);
    if (level === 0 && Math.random() < 0.35) return pick(moves);
    const depth = [1, 2, 6][level], fuzz = [14, 5, 0.5][level];
    let best = moves[0], top = -Infinity;
    for (const c of moves) {
      const i = landing(b, c) * COLS + c;
      b[i] = me;
      const v = -look(b, 3 - me, depth, -Infinity, Infinity) + rand(0, fuzz);
      b[i] = 0;
      if (v > top) { top = v; best = c; }
    }
    return best;
  }
  function board(ctx, x, y, cols, rows, s) {
    ctx.beginPath();
    ctx.rect(x - 8, y - 8, cols * s + 16, rows * s + 16);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const hx = x + (c + 0.5) * s, hy = y + (r + 0.5) * s;
      ctx.moveTo(hx + s * 0.4, hy); ctx.arc(hx, hy, s * 0.4, 0, Math.PI * 2, true);
    }
    ctx.fillStyle = '#2f6fe0'; ctx.fill('evenodd');
  }
  function disc(ctx, x, y, r, color) { Draw.circle(ctx, x, y, r, color); Draw.circle(ctx, x, y, r * 0.68, 'rgba(0,0,0,.12)'); }

  class Game {
    constructor(env) {
      this.env = env; this.b = Array(COLS * ROWS).fill(0);
      this.turn = 1; this.col = 3; this.fall = null; this.end = null; this.pause = 0;
      this.show();
    }
    show() {
      const names = this.env.players === 2 ? ['Red', 'Yellow'] : ['Yours', 'Computer’s'];
      this.env.hud({ Turn: names[this.turn - 1] });
    }
    get mine() { return !this.fall && !this.end && (this.env.players === 2 || this.turn === 1); }
    drop(c) {
      const r = landing(this.b, c);
      if (r < 0) return;
      this.fall = { c, r, y: Y - S / 2, v: 0 };
    }
    key(k, dir) {
      if (dir === 'left' || dir === 'right') this.col = clamp(this.col + DIRS[dir][0], 0, COLS - 1);
      else if ((k === 'space' || k === 'enter' || dir === 'down') && this.mine) this.drop(this.col);
    }
    pointer(type, x) {
      if (x < X || x > X + COLS * S) return;
      this.col = clamp(Math.floor((x - X) / S), 0, COLS - 1);
      if (type === 'down' && this.mine) this.drop(this.col);
    }
    update(dt) {
      if (this.end) {
        if ((this.end.t -= dt) > 0) return;
        const w = this.end.who, two = this.env.players === 2;
        this.env.over(!w ? { title: 'It’s a tie!' } : { win: two || w === 1, title: two ? (w === 1 ? 'Red wins!' : 'Yellow wins!') : w === 1 ? 'You win!' : 'The computer wins' });
        return;
      }
      const f = this.fall;
      if (f) {
        f.v += 3600 * dt; f.y += f.v * dt;
        if (f.y < cy(f.r)) return;
        this.b[f.r * COLS + f.c] = this.turn; this.fall = null; Sound.tone(180, 0.1);
        const line = winLine(this.b);
        if (line) { this.line = line; this.end = { who: this.turn, t: 1.2 }; }
        else if (this.b.every(Boolean)) this.end = { who: 0, t: 0.8 };
        else { this.turn = 3 - this.turn; this.pause = 0.5; this.show(); }
      } else if (!this.mine && (this.pause -= dt) <= 0) this.drop(think(this.b, this.turn, this.env.level));
    }
    draw(ctx) {
      Draw.bg(ctx, '#16284d');
      if (this.mine) disc(ctx, cx(this.col), Y - S / 2 - 6, S * 0.4, COLORS[this.turn]);
      if (this.fall) disc(ctx, cx(this.fall.c), this.fall.y, S * 0.41, COLORS[this.turn]);
      this.b.forEach((v, i) => { if (v) disc(ctx, cx(i % COLS), cy(Math.floor(i / COLS)), S * 0.41, COLORS[v]); });
      board(ctx, X, Y, COLS, ROWS, S);
      if (this.line) for (const i of this.line) Draw.star(ctx, cx(i % COLS), cy(Math.floor(i / COLS)), 20, '#fff');
    }
  }

  Arcade.register({
    id: 'four', music: 'calm', name: 'Four in a Row', color: '#ff7b6b', two: true, levelsOnlySolo: true, record: 'wins',
    goal: 'Drop discs and line up four: across, down or slanted.',
    keys: () => [['Click', 'drop a disc'], ['← → and Space', 'work too']],
    touch: n => [['Tap', n === 2 ? 'drop a disc, then swap' : 'tap a column to drop a disc']],
    view: env => env.tall || env.touch ? [180, 0, 600, 600] : null,
    notes: ['The computer makes mistakes.', 'The computer pays attention.', 'The computer plans ahead. Good luck!'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = '#16284d'; ctx.fillRect(0, 0, 320, 200);
      ['.....', '..YR.', '.RRY.', 'RYYR.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') disc(ctx, 32 + c * 64, 4 + r * 64, 27, ch === 'R' ? C.red : C.yellow); }));
      board(ctx, 0, -28, 5, 4, 64);
    },
  });
})();
