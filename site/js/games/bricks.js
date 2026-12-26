'use strict';
(() => {
  const BH = 26, Y = 50, R = 8;
  let W = 960, H = 600, BW = 74, X = 36, PY = 560;   // the constructor picks the shape
  const COLORS = { r: C.red, o: C.orange, y: C.yellow, g: C.green, b: C.blue, p: C.purple, k: C.pink, s: '#9aa3c7' };
  const POWERS = { wide: [C.blue, 'W'], balls: [C.pink, '3'], slow: [C.green, 'S'], life: [C.red, '+'] };
  // 12 columns. 's' bricks take two hits.
  const MAPS = [
    ['rrrrrrrrrrrr', 'oooooooooooo', 'yyyyyyyyyyyy', 'gggggggggggg', 'bbbbbbbbbbbb'],
    ['.....rr.....', '....oooo....', '...yyyyyy...', '..gggggggg..', '.bbbbbbbbbb.', 'pppppppppppp'],
    ['k.k.k.k.k.k.', '.p.p.p.p.p.p', 'b.b.b.b.b.b.', '.g.g.g.g.g.g', 'y.y.y.y.y.y.', '.o.o.o.o.o.o'],
    ['..rr....rr..', '.rrrr..rrrr.', '.rrrrrrrrrr.', '.rrrrrrrrrr.', '..kkkkkkkk..', '...kkkkkk...', '.....kk.....'],
    ['ssssssssssss', 's..........s', 's.yyyyyyyy.s', 's.oooooooo.s', 's.rrrrrrrr.s', '............', 'ss..ssss..ss'],
    ['..g......g..', '...g....g...', '..gggggggg..', '.gg.gggg.gg.', 'gggggggggggg', 'g.gggggggg.g', 'g.g......g.g', '...gg..gg...'],
  ];

  class Game {
    constructor(env) {
      this.env = env;
      [W, H, BW, X, PY] = env.tall ? [600, 840, 48, 12, 780] : [960, 600, 74, 36, 560];
      this.lives = env.byLevel(5, 3, 3); this.score = 0; this.stage = 0;
      this.px = W / 2; this.fx = new Particles(); this.mouse = null;
      this.load();
    }
    load() {
      this.bricks = [];
      MAPS[this.stage % MAPS.length].forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch !== '.') this.bricks.push({ x: X + c * BW, y: Y + r * BH, color: COLORS[ch], hp: ch === 's' ? 2 : 1, tough: ch === 's' });
      }));
      this.reset();
    }
    reset() {
      this.balls = [{ x: this.px, y: PY - R, vx: 0, vy: 0, stuck: true }];
      this.drops = []; this.wide = 0; this.slow = 0;
      this.show();
    }
    show() { this.env.hud({ Score: this.score, Lives: this.lives, Stage: this.stage + 1 }); }
    get pw() { return this.env.byLevel(150, 120, 95) * (W < 900 ? 0.85 : 1) * (this.wide > 0 ? 1.5 : 1); }
    get speed() { return (this.env.byLevel(340, 430, 520) + Math.min(this.stage * 20, 120)) * (this.slow > 0 ? 0.65 : 1); }
    launch() {
      for (const b of this.balls) if (b.stuck) { b.stuck = false; this.aim(b, rand(-0.4, 0.4)); Sound.blip(); }
    }
    aim(b, a) { b.vx = Math.sin(a); b.vy = -Math.cos(a); }
    key(k, dir) { if (k === 'space' || dir === 'up') this.launch(); }
    pointer(type, x) {
      if (type === 'up' || type === 'cancel') return;
      this.mouse = x; if (type === 'down') this.launch();
    }
    update(dt) {
      this.fx.update(dt);
      this.wide -= dt; this.slow -= dt;
      const m = (this.env.held('right') ? 1 : 0) - (this.env.held('left') ? 1 : 0);
      if (m) { this.px += m * 720 * dt; this.mouse = null; }
      else if (this.mouse !== null) this.px = this.mouse;
      this.px = clamp(this.px, this.pw / 2 + 6, W - 6 - this.pw / 2);

      const steps = Math.ceil(this.speed * dt / 5), d = this.speed * dt / steps;
      for (const b of this.balls) {
        if (b.stuck) { b.x = this.px; b.y = PY - R; continue; }
        for (let i = 0; i < steps; i++) {
          b.x += b.vx * d;
          if (b.x < R && b.vx < 0 || b.x > W - R && b.vx > 0) { b.vx *= -1; Sound.tick(); }
          if (this.hit(b)) { b.vx *= -1; b.x += b.vx * d; }
          b.y += b.vy * d;
          if (b.y < R && b.vy < 0) { b.vy *= -1; Sound.tick(); }
          if (this.hit(b)) { b.vy *= -1; b.y += b.vy * d; }
          if (b.vy > 0 && b.y + R >= PY && b.y < PY + 12 && Math.abs(b.x - this.px) < this.pw / 2 + R) {
            this.aim(b, clamp((b.x - this.px) / (this.pw / 2), -1, 1) * 1.05);
            b.y = PY - R; Sound.blip();
          }
        }
      }
      this.balls = this.balls.filter(b => b.y < H + 20);
      for (const p of this.drops) {
        p.y += 150 * dt;
        if (p.y > PY - 12 && p.y < PY + 24 && Math.abs(p.x - this.px) < this.pw / 2 + 14) { p.y = 9999; this.power(p.kind); }
      }
      this.drops = this.drops.filter(p => p.y < H + 20);

      if (!this.bricks.length) {
        this.stage++; this.score += 200; Sound.win(); this.load();
      } else if (!this.balls.length) {
        this.lives--; this.show();
        if (this.lives <= 0) this.env.over({ score: this.score });
        else { Sound.bad(); this.reset(); }
      }
    }
    hit(b) {
      const i = this.bricks.findIndex(k => {
        const dx = b.x - clamp(b.x, k.x, k.x + BW), dy = b.y - clamp(b.y, k.y, k.y + BH);
        return dx * dx + dy * dy < R * R;
      });
      if (i < 0) return false;
      const k = this.bricks[i];
      if (--k.hp === 0) {
        this.bricks.splice(i, 1);
        this.score += k.tough ? 20 : 10; this.show();
        this.fx.burst(k.x + BW / 2, k.y + BH / 2, k.color, 8);
        if (Math.random() < this.env.byLevel(0.2, 0.14, 0.1)) {
          this.drops.push({ x: k.x + BW / 2, y: k.y, kind: pick(['wide', 'wide', 'balls', 'balls', 'slow', 'slow', 'life']) });
        }
      }
      Sound.tone(440 + (400 - k.y), 0.06);
      return true;
    }
    power(kind) {
      Sound.good(); this.score += 5;
      if (kind === 'wide') this.wide = 12;
      if (kind === 'slow') this.slow = 10;
      if (kind === 'life') this.lives++;
      if (kind === 'balls') {
        const b = this.balls.find(q => !q.stuck);
        if (b && this.balls.length < 9) for (const a of [-0.5, 0.5]) { const n = Object.assign({}, b); this.aim(n, a); this.balls.push(n); }
      }
      this.show();
    }
    draw(ctx) {
      Draw.bg(ctx, '#241a3a');
      for (const k of this.bricks) {
        Draw.box(ctx, k.x + 2, k.y + 2, BW - 4, BH - 4, 5, k.color);
        if (k.tough && k.hp === 2) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(k.x + 8, k.y + 7, BW - 16, 4); }
      }
      Draw.box(ctx, this.px - this.pw / 2, PY, this.pw, 16, 8, this.wide > 0 && (this.wide > 2 || this.wide % 0.3 > 0.15) ? C.blue : C.cream);
      for (const p of this.drops) {
        const [color, letter] = POWERS[p.kind];
        Draw.box(ctx, p.x - 18, p.y - 12, 36, 24, 12, color); Draw.text(ctx, letter, p.x, p.y + 1, 18, C.ink);
      }
      for (const b of this.balls) Draw.circle(ctx, b.x, b.y, R, C.yellow);
      this.fx.draw(ctx);
      if (this.balls.some(b => b.stuck)) Draw.text(ctx, this.env.touch ? 'Tap to launch' : 'Press Space or click to launch', W / 2, 400, 24, C.dim);
    }
  }

  Arcade.register({
    id: 'bricks', music: 'action', name: 'Brick Breaker', color: C.orange, action: true, record: 'high',
    goal: 'Bounce the ball to smash every brick. Catch falling prizes!',
    keys: () => [['← →', 'move (or use the mouse)'], ['Space', 'launch the ball'], ['W  3  S  +', 'wide, 3 balls, slow, extra life']],
    touch: () => [['Slide', 'slide your finger to move'], ['Tap', 'launch the ball'], ['W  3  S  +', 'wide, 3 balls, slow, extra life']],
    view: env => env.tall ? [0, 0, 600, 840] : null,
    saves: { at: g => g.stage, get: g => keep(g, 'stage score lives'), set(g, d) { Object.assign(g, d); g.load(); }, label: d => 'Stage ' + (d.stage + 1) },
    notes: ['Big paddle and 5 lives.', '3 lives.', 'Small paddle, fast ball.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = '#241a3a'; ctx.fillRect(0, 0, 320, 200);
      [C.red, C.orange, C.yellow].forEach((color, r) => {
        for (let c = 0; c < 5; c++) if (!(r === 2 && c > 2) && !(r === 1 && c === 3)) Draw.box(ctx, 3 + c * 64, 10 + r * 27, 58, 22, 5, color);
      });
      Draw.box(ctx, 120, 168, 104, 15, 7, C.cream); Draw.circle(ctx, 226, 112, 10, C.yellow);
    },
  });
})();
