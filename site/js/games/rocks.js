'use strict';
(() => {
  let W = 960, H = 600;   // the constructor picks the shape
  const SIZES = [0, 17, 31, 52], POINTS = [0, 100, 50, 20], TINTS = ['#b9a48c', '#a893c4', '#8fb0b8'];
  const wrap = p => { p.x = (p.x + W) % W; p.y = (p.y + H) % H; };
  /// Shortest distance on a screen whose edges join up.
  const gap = (a, b) => {
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    return Math.hypot(Math.min(dx, W - dx), Math.min(dy, H - dy));
  };
  const outline = () => Array.from({ length: 11 }, () => rand(0.78, 1.12));
  function rock(ctx, x, y, r, a, shape, color) {
    ctx.beginPath();
    shape.forEach((f, i) => { const t = a + i / shape.length * Math.PI * 2; ctx.lineTo(x + Math.cos(t) * r * f, y + Math.sin(t) * r * f); });
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    Draw.circle(ctx, x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, r * 0.2, 'rgba(0,0,0,.18)');
    Draw.circle(ctx, x + Math.cos(a + 2.5) * r * 0.45, y + Math.sin(a + 2.5) * r * 0.45, r * 0.13, 'rgba(0,0,0,.18)');
  }
  function ship(ctx, x, y, a, s, flame) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
    if (flame) { ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-rand(18, 26), 0); ctx.lineTo(-8, 6); ctx.fillStyle = C.orange; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -12); ctx.lineTo(-7, 0); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fillStyle = C.cream; ctx.fill();
    Draw.circle(ctx, 2, 0, 4, C.blue);
    ctx.restore();
  }

  class Game {
    constructor(env) {
      this.env = env;
      [W, H] = env.tall ? [640, 760] : [960, 600];
      this.score = 0; this.wave = 0; this.lives = env.byLevel(5, 3, 3); this.nextLife = 3000;
      this.fx = new Particles(); this.aim = null; this.zoom = 0; this.shots = []; this.reload = 0;
      this.stars = Array.from({ length: 70 }, () => [rand(0, W), rand(0, H), rand(1, 2.5)]);
      this.place(); this.load();
    }
    show() { this.env.hud({ Score: this.score, Lives: this.lives, Wave: this.wave + 1 }); }
    place() { this.s = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2 }; this.safe = 3; }
    add(x, y, size) {
      const a = rand(0, 7), v = rand(0.6, 1.2) * this.env.byLevel(38, 58, 78) * (1 + (3 - size) * 0.45) * (1 + this.wave * 0.06);
      this.rocks.push({ x, y, size, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, spin: rand(-1, 1), shape: outline(), color: pick(TINTS) });
    }
    load() {
      this.rocks = [];
      const n = this.env.byLevel(3, 4, 5) + Math.min(this.wave, 6);
      while (this.rocks.length < n) {
        const p = { x: rand(0, W), y: rand(0, H) };
        if (gap(p, this.s) > 200) this.add(p.x, p.y, 3);
      }
      this.safe = Math.max(this.safe, 2); this.show();
    }
    fire() {
      if (this.reload > 0 || this.shots.length > 7) return;
      const { x, y, a, vx, vy } = this.s;
      this.shots.push({ x: x + Math.cos(a) * 18, y: y + Math.sin(a) * 18, vx: vx * 0.5 + Math.cos(a) * 560, vy: vy * 0.5 + Math.sin(a) * 560, t: 0.95 });
      this.reload = 0.2; Sound.shoot();
    }
    key(k) { if (k === 'space') this.fire(); }
    gesture(type, g) {
      if (type === 'slide' && Math.hypot(g.dx, g.dy) > 20) this.aim = Math.atan2(g.dy, g.dx);
      if (type === 'end') this.aim = null;
      if (type === 'tap' || type === 'double') this.fire();
      if (type === 'double') { this.s.vx += Math.cos(this.s.a) * 240; this.s.vy += Math.sin(this.s.a) * 240; this.zoom = 0.3; Sound.tone(120, 0.25, { to: 300 }); }
    }
    update(dt) {
      const e = this.env, s = this.s;
      this.fx.update(dt); this.reload -= dt; this.safe -= dt;
      s.a += ((e.held('right') ? 1 : 0) - (e.held('left') ? 1 : 0)) * 4 * dt;
      if (typeof this.aim === 'number') {
        const off = Math.atan2(Math.sin(this.aim - s.a), Math.cos(this.aim - s.a));   // shortest way round
        s.a += clamp(off, -7 * dt, 7 * dt);
      }
      this.zoom -= dt;
      this.thrust = e.held('up') || this.zoom > 0;
      if (e.held('up')) { s.vx += Math.cos(s.a) * 380 * dt; s.vy += Math.sin(s.a) * 380 * dt; }
      // Easy has strong brakes in space, so the ship does not drift away.
      const drag = Math.pow(e.byLevel(0.2, 0.5, 0.7) * (e.held('down') ? 0.05 : 1), dt), v = Math.hypot(s.vx, s.vy), top = v > 420 ? 420 / v : 1;
      s.vx *= drag * top; s.vy *= drag * top;
      s.x += s.vx * dt; s.y += s.vy * dt; wrap(s);
      if (e.raw('space')) this.fire();

      for (const b of this.shots) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; wrap(b); }
      for (const r of this.rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.spin * dt; wrap(r); }
      for (const b of this.shots) {
        const i = this.rocks.findIndex(r => gap(r, b) < SIZES[r.size] + 3);
        if (i < 0) continue;
        b.t = 0; this.smash(i);
      }
      this.shots = this.shots.filter(b => b.t > 0);
      if (this.safe <= 0) {
        const i = this.rocks.findIndex(r => gap(r, s) < SIZES[r.size] * 0.92 + 10);
        if (i >= 0) {
          this.fx.burst(s.x, s.y, C.orange, 36); this.smash(i);
          this.lives--; this.show();
          if (this.lives <= 0) { e.over({ score: this.score }); return; }
          Sound.bad(); this.place();
        }
      }
      if (!this.rocks.length) { this.wave++; this.score += 200; Sound.win(); this.load(); }
    }
    smash(i) {
      const [r] = this.rocks.splice(i, 1);
      this.score += POINTS[r.size]; this.fx.burst(r.x, r.y, r.color, 8 + r.size * 4); Sound.boom();
      if (r.size > 1) { this.add(r.x, r.y, r.size - 1); this.add(r.x, r.y, r.size - 1); }
      if (this.score >= this.nextLife) { this.lives++; this.nextLife += 3000; Sound.win(); }
      this.show();
    }
    draw(ctx) {
      Draw.bg(ctx, '#0f1026');
      ctx.fillStyle = '#6a6f9c'; for (const [x, y, z] of this.stars) ctx.fillRect(x, y, z, z);
      for (const r of this.rocks) {
        const R = SIZES[r.size] * 1.12;
        // Draw again on the far side when a rock straddles an edge.
        for (const ox of [0, r.x < R ? W : r.x > W - R ? -W : 0]) for (const oy of [0, r.y < R ? H : r.y > H - R ? -H : 0]) {
          rock(ctx, r.x + ox, r.y + oy, SIZES[r.size], r.a, r.shape, r.color);
        }
      }
      for (const b of this.shots) Draw.circle(ctx, b.x, b.y, 4, C.yellow);
      if (this.env.level === 0) {
        ctx.fillStyle = 'rgba(255,244,220,.35)';
        for (let i = 2; i < 7; i++) ctx.fillRect(this.s.x + Math.cos(this.s.a) * i * 26 - 1.5, this.s.y + Math.sin(this.s.a) * i * 26 - 1.5, 3, 3);
      }
      if (this.safe <= 0 || this.safe % 0.25 > 0.1) ship(ctx, this.s.x, this.s.y, this.s.a, 1, this.thrust);
      this.fx.draw(ctx);
    }
  }

  const SHAPE = [1, 0.85, 1.1, 0.95, 0.8, 1.05, 1, 0.82, 1.1, 0.9, 1];
  Arcade.register({
    id: 'rocks', music: 'space', name: 'Space Rocks', color: C.purple, action: true, record: 'high',
    goal: 'Blast the big rocks into little rocks, then blast those too.',
    keys: () => [['← →', 'turn'], ['↑', 'fly forward'], ['↓', 'brake'], ['Space', 'shoot (hold it down)']],
    touch: () => [['Slide', 'point the ship that way'], ['Tap', 'shoot'], ['Double-tap', 'zoom forward'], ['Buttons', 'work too']],
    pads: [[['left', '', 'half'], ['right', '', 'half']], [['up', 'Fly', 'half'], ['space', 'Fire', 'half']]],
    view: env => env.tall ? [0, 0, 640, 760] : null,
    saves: { at: g => g.wave, get: g => keep(g, 'wave score lives nextLife'), set(g, d) { Object.assign(g, d); g.place(); g.load(); }, label: d => 'Wave ' + (d.wave + 1) },
    notes: ['Slow rocks, 5 lives and an aiming line.', '3 lives.', 'More rocks, faster rocks.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = '#0f1026'; ctx.fillRect(0, 0, 320, 200);
      rock(ctx, 248, 64, 48, 0.4, SHAPE, TINTS[0]); rock(ctx, 58, 48, 26, 1, SHAPE, TINTS[1]); rock(ctx, 268, 164, 19, 2, SHAPE, TINTS[2]);
      ship(ctx, 96, 146, -0.52, 1.9, false);
      Draw.circle(ctx, 152, 114, 5, C.yellow); Draw.circle(ctx, 180, 98, 5, C.yellow);
    },
  });
})();
