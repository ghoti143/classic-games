'use strict';
(() => {
  const S = 38;
  let COLS = 24, ROWS = 15, X = 24, Y = 15;   // the constructor picks the board's shape
  const cx = c => X + (c + 0.5) * S, cy = r => Y + (r + 0.5) * S;

  function apple(ctx, x, y, r) {
    Draw.circle(ctx, x - r * 0.3, y, r * 0.75, C.red);
    Draw.circle(ctx, x + r * 0.3, y, r * 0.75, C.red);
    ctx.fillStyle = '#7a4a2b'; ctx.fillRect(x - 1.5, y - r * 1.25, 4, r * 0.7);
    ctx.beginPath(); ctx.ellipse(x + r * 0.45, y - r * 0.95, r * 0.4, r * 0.2, -0.5, 0, 7);
    ctx.fillStyle = C.green; ctx.fill();
  }
  function face(ctx, x, y, dir, r) {
    const [dx, dy] = DIRS[dir];
    for (const side of [-1, 1]) {
      const ex = x + dx * r * 0.25 - dy * side * r * 0.5, ey = y + dy * r * 0.25 + dx * side * r * 0.5;
      Draw.circle(ctx, ex, ey, r * 0.33, '#fff');
      Draw.circle(ctx, ex + dx * r * 0.12, ey + dy * r * 0.12, r * 0.17, C.ink);
    }
  }

  class Game {
    constructor(env) {
      this.env = env;
      [COLS, ROWS, X, Y] = env.tall ? [15, 16, 14, 14] : [24, 15, 24, 15];
      this.wrap = env.level === 0;
      this.body = [6, 5, 4, 3].map(c => ({ c, r: 7 }));
      this.tail = { c: 2, r: 7 };
      this.dir = 'right'; this.turns = [];
      this.t = 0; this.score = 0; this.eaten = 0; this.star = null;
      this.fx = new Particles();
      this.food = this.spot();
      this.show();
      this.bg = Draw.layer(960, 640, ctx => {
        Draw.bg(ctx, this.wrap ? '#2f7d46' : '#6b4a2f');
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          ctx.fillStyle = (r + c) % 2 ? '#a6d95b' : '#9bd04f';
          ctx.fillRect(X + c * S, Y + r * S, S, S);
        }
      });
    }
    show() { this.env.hud({ Score: this.score, Length: this.body.length }); }
    get stepTime() { return 1 / (this.env.byLevel(6, 8.5, 11) + Math.min(this.eaten * 0.08, 4)); }
    spot() {
      const free = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const used = p => p && p.c === c && p.r === r;
        if (!this.body.some(used) && !used(this.food) && !used(this.star)) free.push({ c, r });
      }
      return pick(free);
    }
    key(k, dir) {
      if (!dir || this.turns.length >= 2) return;
      const from = this.turns.length ? this.turns[this.turns.length - 1] : this.dir;
      if (dir !== from && dir !== OPPOSITE[from]) this.turns.push(dir);
    }
    update(dt) {
      this.fx.update(dt);
      if (this.star && (this.star.t -= dt) <= 0) this.star = null;
      if ((this.t += dt) < this.stepTime) return;
      this.t = 0;
      if (this.turns.length) this.dir = this.turns.shift();
      const [dx, dy] = DIRS[this.dir];
      const head = { c: this.body[0].c + dx, r: this.body[0].r + dy };
      if (this.wrap) { head.c = (head.c + COLS) % COLS; head.r = (head.r + ROWS) % ROWS; }
      const at = p => p && p.c === head.c && p.r === head.r;
      const grows = at(this.food);
      const inWall = head.c < 0 || head.r < 0 || head.c >= COLS || head.r >= ROWS;
      if (inWall || (grows ? this.body : this.body.slice(0, -1)).some(at)) {
        this.t = this.stepTime;
        this.env.over({ score: this.score, text: inWall ? 'You bumped into the wall.' : 'You bumped into yourself.' });
        return;
      }
      this.body.unshift(head);
      this.tail = this.body[this.body.length - 1];
      if (grows) {
        this.score += 10; this.eaten++;
        this.fx.burst(cx(head.c), cy(head.r), C.red); Sound.good();
        if (this.body.length === COLS * ROWS) { this.env.over({ score: this.score, win: true }); return; }
        this.food = this.spot();
        if (this.eaten % 5 === 0) { this.star = this.spot(); if (this.star) this.star.t = 8; }
      } else this.body.pop();
      if (at(this.star)) {
        this.score += 50; this.star = null;
        this.fx.burst(cx(head.c), cy(head.r), C.yellow, 24); Sound.win();
      }
      this.show();
    }
    draw(ctx) {
      ctx.drawImage(this.bg, 0, 0, 960, 640);
      apple(ctx, cx(this.food.c), cy(this.food.r) + 2, 15);
      if (this.star && (this.star.t > 2 || this.star.t % 0.3 > 0.12)) Draw.star(ctx, cx(this.star.c), cy(this.star.r), 18, C.yellow);
      ctx.save();
      ctx.beginPath(); ctx.rect(X, Y, COLS * S, ROWS * S); ctx.clip();
      // The head slides out of the square behind it and the tail slides into its square.
      const f = Math.min(1, this.t / this.stepTime), [dx, dy] = DIRS[this.dir], h = this.body[0];
      const hx = cx(h.c) - dx * S * (1 - f), hy = cy(h.r) - dy * S * (1 - f);
      const near = (a, b) => Math.abs(a.c - b.c) + Math.abs(a.r - b.r) === 1;
      const n = this.body.length, end = this.body[n - 1];
      ctx.lineWidth = S * 0.74; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#3b5bdb';
      ctx.beginPath(); ctx.moveTo(hx, hy);
      for (let i = 1; i < n; i++) {
        const a = this.body[i - 1], b = this.body[i];
        if (i > 1 && !near(a, b) || i === 1 && !near(a, b)) {
          // Wrapped round the edge: finish off-screen, then start again on the other side.
          const sx = Math.abs(a.c - b.c) > 1 ? Math.sign(a.c - b.c) : 0, sy = Math.abs(a.r - b.r) > 1 ? Math.sign(a.r - b.r) : 0;
          ctx.lineTo(cx(a.c + sx), cy(a.r + sy));
          ctx.moveTo(cx(b.c - sx), cy(b.r - sy));
        }
        ctx.lineTo(cx(b.c), cy(b.r));
      }
      if (near(this.tail, end)) ctx.lineTo(cx(this.tail.c) + (cx(end.c) - cx(this.tail.c)) * f, cy(this.tail.r) + (cy(end.r) - cy(this.tail.r)) * f);
      ctx.stroke();
      Draw.circle(ctx, hx, hy, S * 0.44, '#4c6ef5');
      face(ctx, hx, hy, this.dir, S * 0.44);
      ctx.restore();
      this.fx.draw(ctx);
    }
  }

  Arcade.register({
    id: 'snake', music: 'playful', name: 'Snake', color: C.green, action: true, record: 'high',
    goal: 'Eat apples to grow. Don’t bump into yourself!',
    keys: () => [['Arrow keys', 'steer'], ['Star', 'bonus points, but be quick']],
    touch: () => [['Swipe', 'steer (the arrows work too)'], ['Star', 'bonus points, but be quick']],
    pads: 'cross', swipe: 'many',
    view: env => env.tall ? [0, 0, 598, 636] : null,
    notes: ['Slow, and you can go through the walls.', 'Faster, and the walls are solid.', 'Very fast, and the walls are solid.'],
    create: env => new Game(env),
    icon(ctx) {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 ? '#a6d95b' : '#9bd04f'; ctx.fillRect(c * 40, r * 40, 40, 40);
      }
      ctx.lineWidth = 32; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#3b5bdb';
      ctx.beginPath(); ctx.moveTo(60, 60); ctx.lineTo(60, 140); ctx.lineTo(140, 140); ctx.lineTo(140, 60); ctx.lineTo(200, 60); ctx.stroke();
      Draw.circle(ctx, 200, 60, 20, '#4c6ef5'); face(ctx, 200, 60, 'right', 20);
      apple(ctx, 262, 62, 17);
    },
  });
})();
