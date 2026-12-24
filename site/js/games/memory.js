'use strict';
(() => {
  const PICTURES = ['🐶', '🐱', '🦊', '🐸', '🐼', '🦁', '🐵', '🐷', '🐙', '🦄', '🐢', '🦋', '🐝', '🐳', '🐰', '🐧', '🦉', '🐞'];

  function card(ctx, x, y, w, h, face, turn, done) {
    // turn: 0 is face down, 1 is face up; squash the width half way to fake a flip
    const k = Math.max(0.03, Math.abs(turn * 2 - 1)), up = turn > 0.5;
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(k, 1);
    Draw.box(ctx, -w / 2, -h / 2, w, h, 12, up ? (done || C.cream) : '#d6406f');
    if (up) Draw.emoji(ctx, face, 0, 4, Math.min(w, h) * 0.62);
    else { Draw.box(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 8, '#e85a86'); Draw.star(ctx, 0, 2, Math.min(w, h) * 0.24, '#ffc2d4'); }
    ctx.restore();
  }

  class Game {
    constructor(env) {
      this.env = env;
      [this.cols, this.rows] = env.byLevel([4, 3], [6, 4], [9, 4]);
      const n = this.cols * this.rows / 2, set = shuffle([...PICTURES]).slice(0, n);
      if (env.tall) [this.cols, this.rows] = [this.rows, this.cols];
      const [W, H] = env.tall ? [600, 900] : [960, 600];
      this.w = Math.min(env.tall ? 180 : 130, (W - (env.tall ? 10 : 60) - this.cols * 12) / this.cols);
      this.h = Math.min(env.tall ? 210 : 170, (H - 20 - this.rows * 12) / this.rows);
      const gx = this.w + 12, gy = this.h + 12, ox = (W - this.cols * gx + 12) / 2, oy = (H - this.rows * gy + 12) / 2;
      this.cards = shuffle([...set, ...set]).map((face, i) => ({ face, i, turn: 0, up: false, x: ox + (i % this.cols) * gx, y: oy + Math.floor(i / this.cols) * gy }));
      this.open = []; this.tries = 0; this.turn = 0; this.pairs = [0, 0]; this.cur = null; this.wait = 0; this.fx = new Particles();
      this.show();
    }
    show() {
      this.env.hud(this.env.players === 2 ? { Blue: this.pairs[0], Orange: this.pairs[1], Turn: this.turn ? 'Orange' : 'Blue' }
        : { Tries: this.tries, Pairs: this.pairs[0] + ' of ' + this.cards.length / 2 });
    }
    flip(q) {
      if (!q || q.up || this.open.length === 2) return;
      q.up = true; this.open.push(q); Sound.blip();
      if (this.open.length < 2) return;
      this.tries++;
      const match = this.open[0].face === this.open[1].face;
      this.wait = match ? 0.45 : this.env.byLevel(1.4, 1.1, 0.8);
      this.show();
    }
    key(k, dir) {
      if (dir) {
        if (this.cur === null) this.cur = 0;
        else {
          const c = this.cur % this.cols + DIRS[dir][0], r = Math.floor(this.cur / this.cols) + DIRS[dir][1];
          if (c >= 0 && r >= 0 && c < this.cols && r < this.rows) this.cur = r * this.cols + c;
        }
      } else if ((k === 'space' || k === 'enter') && this.cur !== null) this.flip(this.cards[this.cur]);
    }
    pointer(type, x, y) {
      if (type !== 'down') return;
      this.cur = null;
      this.flip(this.cards.find(q => x > q.x && x < q.x + this.w && y > q.y && y < q.y + this.h));
    }
    update(dt) {
      this.fx.update(dt);
      for (const q of this.cards) q.turn = clamp(q.turn + (q.up ? dt : -dt) * 5, 0, 1);
      if (this.open.length === 2 && (this.wait -= dt) <= 0) {
        const [a, b] = this.open;
        this.open = [];
        if (a.face === b.face) {
          this.pairs[this.turn]++; Sound.good();
          for (const q of [a, b]) { q.done = this.env.players === 2 ? (this.turn ? '#ffd3a3' : '#b5d6ff') : '#c4f2d4'; this.fx.burst(q.x + this.w / 2, q.y + this.h / 2, C.yellow, 12); }
        } else {
          a.up = b.up = false;
          if (this.env.players === 2) this.turn = 1 - this.turn;
        }
        this.show();
        if (this.cards.every(q => q.done)) this.finish();
      }
    }
    finish() {
      const [a, b] = this.pairs;
      if (this.env.players === 1) this.env.over({ win: true, score: this.tries, title: 'All matched!' });
      else this.env.over({ win: true, title: a === b ? 'It’s a tie!' : a > b ? 'Blue wins!' : 'Orange wins!', text: a + ' to ' + b });
    }
    draw(ctx) {
      Draw.bg(ctx, this.env.players === 2 ? (this.turn ? '#6b4320' : '#1f3f70') : '#3a2350');
      for (const q of this.cards) {
        if (this.cur === q.i) Draw.box(ctx, q.x - 5, q.y - 5, this.w + 10, this.h + 10, 16, C.yellow);
        card(ctx, q.x, q.y, this.w, this.h, q.face, q.turn, q.done);
      }
      this.fx.draw(ctx);
    }
  }

  Arcade.register({
    id: 'memory', music: 'calm', name: 'Memory Match', color: '#ff8fb0', two: true, record: 'low', unit: ' tries',
    goal: 'Turn over two cards at a time and find all the pairs.',
    keys: n => [['Click', 'turn over a card'], ['Arrows + Space', 'work too']].concat(n === 2 ? [['Got a pair?', 'go again']] : []),
    touch: n => [['Tap', 'turn over a card']].concat(n === 2 ? [['Got a pair?', 'go again']] : []),
    view: env => env.tall ? [0, 0, 600, 900] : null,
    notes: ['6 pairs.', '12 pairs.', '18 pairs.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = '#3a2350'; ctx.fillRect(0, 0, 320, 200);
      card(ctx, 24, 32, 82, 136, '🦊', 1); card(ctx, 119, 32, 82, 136, '', 0); card(ctx, 214, 32, 82, 136, '🦊', 1);
    },
  });
})();
