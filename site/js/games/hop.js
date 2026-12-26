'use strict';
(() => {
  const COLS = 17, S = 48, W = COLS * S, X = (960 - W) / 2, Y = 12, BAYS = [1, 4.5, 8, 11.5, 15];
  const FROG = ['.#......#.', '###.##.###', '#w######w#', '..######..', '.########.', '##.####.##', '#..####..#', '..######..', '.##....##.', '##......##'];
  // speed is squares per second; negative goes left
  const LANES = {
    1: { kind: 'log', len: 4, n: 3, v: 1.5 }, 2: { kind: 'pad', len: 3, n: 4, v: -1.3 }, 3: { kind: 'log', len: 5, n: 2, v: 2.1 },
    4: { kind: 'log', len: 3, n: 4, v: -1.1 }, 5: { kind: 'pad', len: 3, n: 4, v: 1.2 },
    7: { kind: 'truck', len: 2.2, n: 3, v: -1.7, color: C.purple }, 8: { kind: 'car', len: 1.3, n: 3, v: 3.1, color: C.red },
    9: { kind: 'car', len: 1.3, n: 4, v: -2, color: C.yellow }, 10: { kind: 'car', len: 1.3, n: 3, v: 1.5, color: C.blue },
  };
  const SPAN = W + 6 * S;

  function vehicle(ctx, x, y, w, kind, color, right) {
    ctx.fillStyle = '#15171f';
    for (const wx of [x + 8, x + w - 20]) { ctx.fillRect(wx, y + 4, 12, 5); ctx.fillRect(wx, y + S - 9, 12, 5); }
    Draw.box(ctx, x + 2, y + 7, w - 4, S - 14, 9, color);
    const glass = '#bfe6ff';
    if (kind === 'truck') {
      ctx.fillStyle = C.cream; ctx.fillRect(right ? x + 6 : x + 34, y + 10, w - 40, S - 20);
      ctx.fillStyle = glass; ctx.fillRect(right ? x + w - 18 : x + 10, y + 13, 8, S - 26);
    } else {
      ctx.fillStyle = glass; ctx.fillRect(right ? x + w - 24 : x + 14, y + 13, 9, S - 26);
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(x + w / 2 - 12, y + 12, 18, S - 24);
    }
    ctx.fillStyle = '#fffbd0'; const lx = right ? x + w - 6 : x + 2;
    ctx.fillRect(lx, y + 10, 4, 6); ctx.fillRect(lx, y + S - 16, 4, 6);
  }
  function log(ctx, x, y, w) {
    Draw.box(ctx, x + 2, y + 7, w - 4, S - 14, 15, '#8a5a34');
    ctx.fillStyle = '#734827'; for (let i = 0; i < w / 48; i++) ctx.fillRect(x + 16 + i * 46, y + 15 + (i % 3) * 8, 24, 4);
    Draw.circle(ctx, x + w - 15, y + S / 2, 11, '#c69565'); Draw.circle(ctx, x + w - 15, y + S / 2, 5, '#8a5a34');
  }
  function pad(ctx, x, y) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 21, 0.35, Math.PI * 2 - 0.25); ctx.closePath(); ctx.fillStyle = '#2fae62'; ctx.fill();
    Draw.circle(ctx, x - 5, y - 4, 5, C.pink);
  }
  const frog = (ctx, x, y, px, dir) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate({ up: 0, right: 1, down: 2, left: 3 }[dir] * Math.PI / 2);
    Draw.sprite(ctx, FROG, -5 * px, -5 * px, px, '#8cf25a', { w: '#fff' });
    ctx.restore();
  };

  class Game {
    constructor(env) {
      this.env = env;
      this.score = 0; this.lives = env.byLevel(5, 4, 3); this.stage = 0; this.fx = new Particles();
      this.bg = Draw.layer(960, 600, ctx => {
        Draw.bg(ctx, '#17351f');
        ctx.fillStyle = '#2f8f4e'; ctx.fillRect(X, Y, W, S);
        ctx.fillStyle = '#2465b8'; ctx.fillRect(X, Y + S, W, 5 * S);
        BAYS.forEach(c => Draw.box(ctx, X + c * S - 5, Y + 4, S + 10, S - 4, 8, '#2465b8'));
        ctx.fillStyle = '#4bab5c'; ctx.fillRect(X, Y + 6 * S, W, S); ctx.fillRect(X, Y + 11 * S, W, S);
        ctx.fillStyle = '#3a3e4d'; ctx.fillRect(X, Y + 7 * S, W, 4 * S);
        ctx.fillStyle = '#8d93a8'; for (let r = 8; r < 11; r++) for (let x = 10; x < W; x += 60) ctx.fillRect(X + x, Y + r * S - 2, 30, 4);
      });
      this.load();
    }
    load() {
      this.homes = BAYS.map(() => false);
      this.things = [];
      for (const r of Object.keys(LANES)) {
        const lane = LANES[r], water = r < 6;
        // Easy: more to stand on and less traffic. Hard: the other way round.
        const n = clamp(lane.n + this.env.byLevel(water ? 1 : -1, 0, water ? 0 : 1), 2, 5), start = rand(0, SPAN);
        const len = lane.len * S;
        const count = Math.min(n, Math.floor(SPAN / (len + S * (water ? 1 : 2.4))));
        for (let i = 0; i < count; i++) this.things.push({ r: +r, x: (start + i * SPAN / count) % SPAN, w: len, lane });
      }
      this.place();
    }
    get pace() { return this.env.byLevel(0.6, 0.95, 1.25) * (1 + Math.min(this.stage, 6) * 0.12); }
    place() { this.f = { x: W / 2, r: 11, from: null, t: 1, dir: 'up' }; this.best = 11; this.clock = 0; this.show(); }
    show() { this.env.hud({ Score: this.score, Lives: this.lives, Home: this.homes.filter(Boolean).length + ' of 5' }); }
    key(k, dir, repeat) {
      const f = this.f;
      if (!dir || repeat || this.dead > 0 || f.t < 0.6) return;
      const [dx, dy] = DIRS[dir], x = f.x + dx * S, r = f.r + dy;
      f.dir = dir;
      if (r > 11 || x < S * 0.4 || x > W - S * 0.4) return;
      f.from = { x: f.x, r: f.r }; f.x = x; f.r = r; f.t = 0;
      if (r < this.best) { this.best = r; this.score += 10; this.show(); }
      Sound.tone(420, 0.09, { to: 700 });
    }
    left(t) { return t.x - 3 * S; }
    update(dt) {
      this.fx.update(dt); this.clock += dt;
      for (const t of this.things) t.x = (t.x + t.lane.v * this.pace * S * dt + SPAN) % SPAN;
      if (this.dead > 0) {
        if ((this.dead -= dt) > 0) return;
        if (this.lives <= 0) { this.env.over({ score: this.score }); return; }
        this.place(); return;
      }
      const f = this.f, row = LANES[f.r];
      f.t = Math.min(1, f.t + dt / 0.12);
      if (f.r === 0) { if (f.t >= 1) this.arrive(); return; }
      if (!row) return;
      const mine = this.things.filter(t => t.r === f.r);
      if (f.r < 6) {
        const on = mine.some(t => f.x > this.left(t) - 6 && f.x < this.left(t) + t.w + 6);
        if (on) f.x += row.v * this.pace * S * dt;
        if (!on && f.t >= 1) this.die('splash');
        else if (f.x < -6 || f.x > W + 6) this.die('splash');
      } else if (mine.some(t => f.x + 14 > this.left(t) && f.x - 14 < this.left(t) + t.w)) this.die('crash');
    }
    arrive() {
      const i = BAYS.findIndex((c, j) => Math.abs(this.f.x - (c + 0.5) * S) < S * 0.62 && !this.homes[j]);
      if (i < 0) { this.die('crash'); return; }
      this.homes[i] = true;
      this.score += 50 + Math.max(0, 30 - Math.floor(this.clock)) * 2;
      this.fx.burst(X + (BAYS[i] + 0.5) * S, Y + S / 2, C.yellow, 24);
      if (this.homes.every(Boolean)) { this.stage++; this.score += 300; Sound.win(); this.load(); }
      else { Sound.good(); this.place(); }
    }
    die(how) {
      this.lives--; this.dead = 0.8; this.show();
      this.fx.burst(X + clamp(this.f.x, 0, W), Y + (this.f.r + 0.5) * S, how === 'splash' ? '#9fd4ff' : '#8cf25a', 26);
      if (this.lives > 0) how === 'splash' ? Sound.bad() : Sound.boom();
    }
    draw(ctx) {
      ctx.drawImage(this.bg, 0, 0, 960, 600);
      ctx.save();
      ctx.beginPath(); ctx.rect(X, Y, W, 12 * S); ctx.clip();
      for (const t of this.things) {
        const x = X + this.left(t), y = Y + t.r * S;
        if (t.lane.kind === 'log') log(ctx, x, y, t.w);
        else if (t.lane.kind === 'pad') for (let i = 0; i < t.lane.len; i++) pad(ctx, x + (i + 0.5) * S, y + S / 2);
        else vehicle(ctx, x, y, t.w, t.lane.kind, t.lane.color, t.lane.v > 0);
      }
      this.homes.forEach((h, i) => { if (h) frog(ctx, X + (BAYS[i] + 0.5) * S, Y + S / 2 + 2, 3.6, 'down'); });
      const f = this.f;
      if (!(this.dead > 0)) {
        const k = f.from ? f.t : 1, a = f.from || f;
        const x = a.x + (f.x - a.x) * k, r = a.r + (f.r - a.r) * k;
        frog(ctx, X + x, Y + (r + 0.5) * S, 3.8 + Math.sin(k * Math.PI) * 1, f.dir);
      }
      ctx.restore();
      this.fx.draw(ctx);
    }
  }

  Arcade.register({
    id: 'hop', music: 'playful', name: 'Hop Home', color: '#8cf25a', action: true, record: 'high',
    goal: 'Hop over the road, ride the logs, and get 5 frogs home.',
    keys: () => [['Arrow keys', 'hop'], ['Water', 'land on logs and lily pads only']],
    touch: () => [['Tap', 'hop forward'], ['Swipe', 'hop any way (arrows work too)'], ['Water', 'land on logs and lily pads only']],
    pads: 'cross', swipe: 'once', tap: 'up',
    view: env => env.tall || env.touch ? [66, 0, 828, 600] : null,
    saves: { at: g => g.stage + '.' + g.homes.filter(Boolean).length, get: g => keep(g, 'stage score lives homes'), set(g, d) { Object.assign(g, d); g.load(); g.homes = d.homes; g.show(); }, label: d => 'Stage ' + (d.stage + 1) },
    notes: ['Slow traffic and 5 lives.', 'Busier road, 4 lives.', 'Fast and crowded, 3 lives.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = '#2465b8'; ctx.fillRect(0, 0, 320, 80);
      ctx.fillStyle = '#4bab5c'; ctx.fillRect(0, 80, 320, 40);
      ctx.fillStyle = '#3a3e4d'; ctx.fillRect(0, 120, 320, 80);
      log(ctx, 30, 16, 180); pad(ctx, 262, 42);
      vehicle(ctx, 24, 138, 74, 'car', C.red, true); vehicle(ctx, 196, 138, 110, 'truck', C.purple, false);
      frog(ctx, 146, 96, 7, 'up');
    },
  });
})();
