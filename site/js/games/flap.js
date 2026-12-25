'use strict';
(() => {
  const R = 17, POST = 74;

  function bee(ctx, x, y, s, tilt, wing) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const k of [-7, 3]) { ctx.beginPath(); ctx.ellipse(k, -15, 6, 12, -0.35 + wing, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(-18, -4); ctx.lineTo(-26, 1); ctx.lineTo(-18, 5); ctx.fill();
    Draw.box(ctx, -20, -13, 40, 27, 13, C.yellow);
    ctx.fillStyle = C.ink; ctx.fillRect(-10, -13, 6, 27); ctx.fillRect(1, -13, 6, 27);
    Draw.circle(ctx, 14, -4, 4.5, '#fff'); Draw.circle(ctx, 15.5, -4, 2.3, C.ink);
    ctx.restore();
  }
  /// A flower stem from the edge to y; up means it grows from the ground.
  function stem(ctx, x, y, edge, color, up) {
    const top = Math.min(y, edge), h = Math.abs(edge - y);
    Draw.box(ctx, x + 17, top, POST - 34, h, 6, '#2f9e55');
    ctx.fillStyle = '#58c97b'; ctx.fillRect(x + 23, top, 7, h);
    const cy = up ? y + 15 : y - 15;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; Draw.circle(ctx, x + POST / 2 + Math.cos(a) * 21, cy + Math.sin(a) * 9, 15, color); }
    Draw.box(ctx, x, up ? y : y - 30, POST, 30, 14, color);
    Draw.circle(ctx, x + POST / 2, cy, 11, C.yellow);
  }
  const cloud = (ctx, x, y, s) => { for (const [dx, dy, r] of [[-28, 5, 20], [0, -5, 27], [30, 5, 21]]) Draw.circle(ctx, x + dx * s, y + dy * s, r * s, 'rgba(255,255,255,.75)'); };
  const HUES = [C.pink, C.red, C.purple, C.orange];

  class Game {
    constructor(env) {
      this.env = env;
      [this.w, this.h] = env.tall ? [600, 840] : [960, 600];
      this.ground = this.h - 46;
      this.x = this.w * 0.28; this.y = this.h * 0.45; this.v = 0; this.t = 0;
      this.score = 0; this.posts = []; this.last = this.h * 0.45; this.flying = false; this.wing = 0;
      this.fx = new Particles(); this.show();
    }
    show() { this.env.hud({ Score: this.score }); }
    get gap() { return this.env.byLevel(225, 185, 152); }
    flap() {
      if (this.dead) return;
      this.flying = true; this.v = -this.env.byLevel(345, 385, 400); this.wing = 0.18; Sound.tone(420, 0.08, { to: 620, vol: 0.03 });
    }
    key(k, dir, repeat) { if (!repeat && (k === 'space' || dir === 'up')) this.flap(); }
    pointer(type) { if (type === 'down') this.flap(); }
    update(dt) {
      this.t += dt; this.wing -= dt; this.fx.update(dt);
      if (this.dead) {
        this.v += 1500 * dt; this.y = Math.min(this.y + this.v * dt, this.ground - R);
        if ((this.dead -= dt) <= 0) this.env.over({ score: this.score });
        return;
      }
      if (!this.flying) { this.y = this.h * 0.45 + Math.sin(this.t * 4) * 9; return; }
      this.v += this.env.byLevel(980, 1250, 1350) * dt; this.y += this.v * dt;
      if (this.y < R) { this.y = R; this.v = 0; }
      const speed = this.env.byLevel(165, 205, 245) + Math.min(this.score, 40) * 1.2;
      for (const p of this.posts) {
        p.x -= speed * dt;
        if (!p.done && p.x + POST < this.x - R) { p.done = true; this.score++; this.show(); Sound.good(); }
      }
      this.posts = this.posts.filter(p => p.x > -POST - 20);
      const end = this.posts[this.posts.length - 1];
      if (!end || end.x < this.w - this.env.byLevel(330, 310, 290)) {
        const edge = this.gap / 2 + 60;
        this.last = clamp(this.last + rand(-1, 1) * this.env.byLevel(130, 170, 200), edge, this.ground - edge);
        this.posts.push({ x: this.w + 30, y: this.last, color: pick(HUES) });
      }
      const hit = this.posts.some(p => {
        const dx = this.x - clamp(this.x, p.x, p.x + POST), g = this.gap / 2;
        const up = this.y - Math.min(this.y, p.y - g), down = Math.max(this.y, p.y + g) - this.y;
        return Math.hypot(dx, up) < R - 3 || Math.hypot(dx, down) < R - 3;
      });
      if (hit || this.y > this.ground - R) { this.dead = 0.9; this.v = -220; this.fx.burst(this.x, this.y, C.yellow, 24); Sound.boom(); }
    }
    draw(ctx) {
      Draw.bg(ctx, '#8fd9f7');
      for (let i = 0; i < 4; i++) cloud(ctx, this.w + 80 - (this.t * 18 + i * 290) % (this.w + 200), 90 + (i * 137) % 230, 0.8 + i % 2 * 0.5);
      for (const p of this.posts) { stem(ctx, p.x, p.y - this.gap / 2, -20, p.color, false); stem(ctx, p.x, p.y + this.gap / 2, this.ground + 4, p.color, true); }
      ctx.fillStyle = '#58c97b'; ctx.fillRect(0, this.ground, this.w, 60); ctx.fillStyle = '#3fae63'; ctx.fillRect(0, this.ground, this.w, 8);
      bee(ctx, this.x, this.y, 1, clamp(this.v / 700, -0.45, 0.9), this.wing > 0 ? 0.7 : 0);
      this.fx.draw(ctx);
      Draw.text(ctx, this.score, this.w / 2, 70, 66, '#fff');
      if (!this.flying) Draw.text(ctx, this.env.touch ? 'Tap to flap' : 'Press Space or click to flap', this.w / 2, this.h * 0.68, 28, '#1f5f7d');
    }
  }

  Arcade.register({
    id: 'flap', music: 'playful', name: 'Flappy Bee', color: '#8fd9f7', action: true, record: 'high', unit: ' flowers',
    goal: 'Keep flapping and fly between the flowers.',
    keys: () => [['Space', 'flap (or click)'], ['Stop', 'and the bee drops']],
    touch: () => [['Tap', 'flap'], ['Stop', 'and the bee drops']],
    view: env => (env.tall ? [0, 0, 600, 840] : null),
    notes: ['Wide gaps and a gentle bee.', 'Narrower gaps.', 'Tight gaps, and fast.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = '#8fd9f7'; ctx.fillRect(0, 0, 320, 200); cloud(ctx, 70, 45, 0.9);
      stem(ctx, 210, 50, -20, C.pink, false); stem(ctx, 210, 152, 230, C.pink, true); bee(ctx, 108, 104, 1.9, -0.2, 0.5);
    },
  });
})();
