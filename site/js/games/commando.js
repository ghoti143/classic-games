'use strict';
(() => {
  const T = 40, ROWS = 15, W = 960;
  // 16 tiles wide, last row is the ground. # solid  - platform (drop through with down + jump)
  // g gunner  t gun turret  a jumping alien  c flying crate with a new gun
  const PIECES = {
    start: ['................', '################'],
    flat: ['.....c..........', '................', '................', '............g...', '################'],
    decks: ['...........g....', '..........-----.', '................', '................', '....g...........', '..------..-----.', '................', '................', '..............g.', '################'],
    gap: ['................', '................', '.............g..', '######..########'],
    nest: ['.........t......', '.......#####....', '................', '................', '....g...........', '..-----....---..', '................', '................', '................', '################'],
    swamp: ['..c.............', '................', '................', '................', '................', '..----.----.....', '................', '................', '..............g.', '##............##'],
    hill: ['................', '.......t........', '.....#####......', '...#########..g.', '################'],
    aliens: ['................', '................', '.....a...a...a..', '################'],
    towers: ['................', '...t......t.....', '..###....###....', '..###..a.###....', '################'],
    gaps: ['.......c........', '................', '......g.........', '####..#####..###'],
    arena: ['................', '................', '................', '..----..........', '................', '................', '................', '################'],
    end: ['................', '################'],
  };
  const STAGES = [
    { name: 'Alien Jungle', sky: '#12352f', far: '#1c5042', top: '#58c95e', dirt: '#5b4a33', boss: 'gate', list: 'start flat decks gap aliens nest swamp hill gaps decks arena end' },
    { name: 'Ice Base', sky: '#1b2c55', far: '#2c4580', top: '#dff1ff', dirt: '#5a6f9c', boss: 'robot', list: 'start hill gaps nest towers swamp aliens decks gap towers flat arena end' },
    { name: 'Alien Hive', sky: '#35122f', far: '#5a1f4a', top: '#ff7ac6', dirt: '#5e2742', boss: 'brain', list: 'start aliens towers gaps nest aliens swamp hill decks towers gaps flat arena end' },
  ];
  const GUNS = { normal: { cool: 0.2, dmg: 1 }, M: { cool: 0.09, dmg: 1, color: '#4d9dff' }, S: { cool: 0.3, dmg: 1, color: '#ff5d5d' }, L: { cool: 0.38, dmg: 5, color: '#3ddc84' } };
  const CODE = 'up up down down left right left right b a';
  function build(list) { const rows = Array.from({ length: ROWS }, () => ''); for (const n of list.split(' ')) { const p = PIECES[n], at = ROWS - 1 - p.length; for (let r = 0; r < ROWS; r++) rows[r] += r === ROWS - 1 ? p[p.length - 1] : p[r - at] || '................'; } return rows.map(r => [...r]); }

  function soldier(ctx, x, y, face, aim, step, duck, color, s) {   // (x, y) between the feet
    ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s); const h = duck ? 14 : 0;
    ctx.fillStyle = '#2f4bbd'; if (duck) ctx.fillRect(-14, -9, 28, 9); else { ctx.fillRect(-8 - step * 7, -16, 7, 16); ctx.fillRect(1 + step * 7, -16, 7, 16); }
    Draw.box(ctx, -9, -34 + h, 18, 20, 5, '#ffcf9e'); ctx.fillStyle = C.ink; ctx.fillRect(-9, -20 + h, 18, 4); Draw.circle(ctx, 1, -40 + h, 9, '#ffcf9e'); ctx.fillStyle = color; ctx.fillRect(-9, -46 + h, 20, 5); ctx.fillRect(-16, -45 + h, 8, 4); Draw.circle(ctx, 6, -39 + h, 1.7, C.ink);
    ctx.translate(2, -27 + h); ctx.rotate(aim); ctx.fillStyle = '#3a4160'; ctx.fillRect(0, -4, 27, 7); ctx.fillStyle = '#ffcf9e'; ctx.fillRect(4, -2, 8, 7); ctx.restore();
  }
  function robotGuy(ctx, x, y, face, step, aim) { ctx.save(); ctx.translate(x, y); ctx.scale(face, 1); ctx.fillStyle = '#6d7698'; ctx.fillRect(-9 - step * 7, -14, 7, 14); ctx.fillRect(2 + step * 7, -14, 7, 14); Draw.box(ctx, -12, -36, 24, 24, 5, '#9aa3c4'); Draw.box(ctx, -9, -52, 20, 17, 5, '#c7cce0'); ctx.fillStyle = C.red; ctx.fillRect(0, -46, 10, 5); if (aim !== undefined) { ctx.translate(0, -28); ctx.rotate(aim); ctx.fillStyle = C.ink; ctx.fillRect(0, -3, 24, 6); } ctx.restore(); }
  function alien(ctx, x, y, up) { Draw.box(ctx, x - 17, y - (up ? 40 : 30), 34, up ? 34 : 28, 13, '#c14fd6'); ctx.strokeStyle = '#8a2ca0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 12, y - 8); ctx.lineTo(x - 18, y); ctx.moveTo(x + 12, y - 8); ctx.lineTo(x + 18, y); ctx.stroke(); for (const d of [-8, 0, 8]) Draw.circle(ctx, x + d, y - (up ? 28 : 20), 3.5, C.yellow); }
  function turret(ctx, x, y, aim, hurt) { Draw.circle(ctx, x, y - 18, 20, hurt ? '#fff' : '#8b2f3d'); ctx.save(); ctx.translate(x, y - 18); ctx.rotate(aim); ctx.fillStyle = '#d9dcec'; ctx.fillRect(4, -5, 26, 10); ctx.restore(); Draw.circle(ctx, x, y - 18, 9, C.red); }
  function crate(ctx, x, y, k, t) { const w = Math.sin(t * 12) * 6; ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * 24, y - 4, 13, 6, s * w * 0.06, 0, Math.PI * 2); ctx.fill(); } Draw.box(ctx, x - 17, y - 13, 34, 26, 10, GUNS[k].color); Draw.text(ctx, k, x, y + 1, 20, '#fff'); }
  function bossArt(ctx, b, t) {
    const hurt = b.hurt > 0, { x, y } = b;
    if (b.kind === 'gate') { Draw.box(ctx, x - 70, y - 300, 190, 300, 10, '#4c5575'); ctx.fillStyle = '#39405c'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 70, y - 290 + i * 75, 190, 6); Draw.circle(ctx, x, y - 110, 48, '#2a2f47'); Draw.circle(ctx, x, y - 110, 36, hurt ? '#fff' : C.red); Draw.circle(ctx, x, y - 110, 15 + Math.sin(t * 8) * 4, C.yellow); for (const d of [-230, -40]) turret(ctx, x - 58, y + d + 20, Math.PI, hurt); }
    else if (b.kind === 'robot') { const s = b.air ? 0 : Math.sin(t * 8) * 8; ctx.fillStyle = '#6d7698'; ctx.fillRect(x - 38 - s, y - 50, 28, 50); ctx.fillRect(x + 10 + s, y - 50, 28, 50); Draw.box(ctx, x - 58, y - 140, 116, 96, 14, hurt ? '#fff' : '#9aa3c4'); Draw.box(ctx, x - 30, y - 178, 60, 44, 10, hurt ? '#fff' : '#c7cce0'); ctx.fillStyle = C.red; ctx.fillRect(x - 22, y - 164, 44, 12); Draw.circle(ctx, x, y - 95, 20, C.orange); for (const d of [-1, 1]) Draw.box(ctx, x + d * 72 - 14, y - 130, 28, 66, 10, '#6d7698'); }
    else { const p = 1 + Math.sin(t * 5) * 0.05; for (let i = 0; i < 7; i++) { ctx.strokeStyle = '#8a2ca0'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 60 + i * 20, y - 60); ctx.quadraticCurveTo(x - 90 + i * 30, y - 10, x - 75 + i * 25 + Math.sin(t * 3 + i) * 18, y + 45); ctx.stroke(); } ctx.lineCap = 'butt'; ctx.beginPath(); ctx.ellipse(x, y - 100, 92 * p, 72 * p, 0, 0, Math.PI * 2); ctx.fillStyle = hurt ? '#fff' : '#ff7ac6'; ctx.fill(); ctx.strokeStyle = '#c14f8f'; ctx.lineWidth = 6; for (const d of [-45, 0, 45]) { ctx.beginPath(); ctx.arc(x + d, y - 128, 22, 0.3, 2.8); ctx.stroke(); } Draw.circle(ctx, x, y - 78, 25, '#fff'); Draw.circle(ctx, x - 5, y - 78, 12, C.ink); }
  }

  class Game {
    constructor(env) {
      this.env = env; this.w = env.tall ? 600 : W; this.pan = 0; this.score = 0; this.at = 0; this.time = 0; this.fx = new Particles(); this.typed = [];
      const lives = env.byLevel(8, 5, 3); this.men = Array.from({ length: env.players }, (_, i) => ({ n: i, lives, gun: 'normal', color: ['#ff5d5d', '#4d9dff'][i] })); this.load();
    }
    show() { const h = { Score: this.score }; this.men.forEach((m, i) => { h[this.men.length > 1 ? ['Red', 'Blue'][i] : 'Lives'] = m.lives; }); h.Stage = this.at + 1; this.env.hud(h); }
    load() {
      this.look = STAGES[this.at]; this.map = build(this.look.list); this.cols = this.map[0].length; this.cam = 0; this.foes = []; this.shots = []; this.bullets = []; this.items = []; this.boss = null; this.won = 0; this.banner = 2.2; this.spawn = 3;
      this.map.forEach((row, r) => row.forEach((ch, c) => { if ('gtac'.includes(ch)) { row[c] = '.'; const x = c * T + 20, y = (r + 1) * T; this.foes.push({ k: ch, x, y, y0: y, hp: { g: 1, t: this.env.byLevel(3, 5, 6), a: 1, c: 1 }[ch], t: rand(0.5, 1.6), vy: 0, dir: -1, hurt: 0, gun: pick(['M', 'S', 'S', 'L']), aim: Math.PI }); } }));
      this.men.forEach((m, i) => { if (m.lives > 0) this.drop(m, 90 + i * 60); }); this.show();
    }
    drop(m, x) {
      if (x === undefined) { let c = Math.floor((this.cam + 100) / T); while (c < this.cols && !(this.solid(c, 13) && this.solid(c + 1, 13))) c++; x = c * T + 30; }
      Object.assign(m, { x, y: 60, vx: 0, vy: 0, face: 1, aim: 0, step: 0, ground: false, duck: false, cool: 0, want: 0, safe: 2.5, dead: 0, armor: this.env.level === 0 });
    }
    tile(c, r) { return r < 0 || r >= ROWS || c < 0 || c >= this.cols ? '.' : this.map[r][c]; }
    solid(c, r) { return this.tile(c, r) === '#'; }
    /// Which buttons a player holds. Alone, either half of the keyboard works.
    input(m) {
      const e = this.env, r = k => (e.raw(k) ? 1 : 0), two = this.men.length > 1;
      if (!two) return { dx: (e.held('right') ? 1 : 0) - (e.held('left') ? 1 : 0), dy: (e.held('down') ? 1 : 0) - (e.held('up') ? 1 : 0), fire: r('f') || r('x') || r('j') };
      return m.n ? { dx: r('right') - r('left'), dy: r('down') - r('up'), fire: r('.') } : { dx: r('d') - r('a'), dy: r('s') - r('w'), fire: r('f') };
    }
    key(k, dir, repeat) {
      if (repeat) return; this.typed.push(k); this.typed = this.typed.slice(-10);
      if (this.typed.join(' ') === CODE && !this.cheat) { this.cheat = true; this.men.forEach(m => { m.lives = 30; }); this.show(); this.banner = 0; this.note = { text: '30 lives!', t: 2 }; Sound.win(); }
      const two = this.men.length > 1, who = !two ? (k === 'space' ? 0 : -1) : k === 'g' || k === 'space' ? 0 : k === '/' ? 1 : -1; if (who >= 0) this.men[who].want = 0.13;
    }
    slide(b, dx, dy, w, h) {
      const hit = {}; b.x += dx; const c = Math.floor((b.x + Math.sign(dx) * w / 2) / T);
      if (dx) for (let r = Math.floor((b.y - h + 1) / T); r <= Math.floor((b.y - 1) / T); r++) if (this.solid(c, r)) { b.x = dx > 0 ? c * T - w / 2 - 0.01 : (c + 1) * T + w / 2 + 0.01; hit.wall = true; break; }
      const was = b.y; b.y += dy; const cs = [Math.floor((b.x - w / 2 + 2) / T), Math.floor((b.x + w / 2 - 2) / T)];
      if (dy >= 0) { const r = Math.floor(b.y / T); if (cs.some(q => this.solid(q, r) || this.tile(q, r) === '-' && was <= r * T + 0.5 && !(b.through > 0))) { b.y = r * T; hit.floor = true; hit.deck = !cs.some(q => this.solid(q, r)); } }
      return hit;   // nothing stops a jump from below, as in the old games
    }
    update(dt) {
      this.time += dt; this.fx.update(dt); this.banner -= dt; if (this.note && (this.note.t -= dt) <= 0) this.note = null;
      const on = this.men.filter(m => m.lives > 0 || m.dead > 0);
      if (!on.length) { this.env.over({ score: this.score, text: 'You made it to stage ' + (this.at + 1) + ', ' + this.look.name + '.' }); return; }
      if (this.won > 0) {
        if ((this.won -= dt) <= 0) { if (this.at + 1 < STAGES.length) { this.at++; this.load(); } else { this.score += this.men.reduce((n, m) => n + m.lives * 500, 0); this.show(); this.env.over({ score: this.score, win: true, title: 'You saved the Earth!', text: 'All three alien bosses are beaten.' }); } return; }
      }
      for (const m of on) this.moveMan(m, dt);
      const live = on.filter(m => !m.dead), end = this.cols * T - W;
      if (live.length) { const front = Math.max(...live.map(m => m.x)), back = Math.min(...live.map(m => m.x)); this.cam = clamp(Math.max(this.cam, Math.min(front - W * 0.45, back - 24)), 0, end); }
      if (this.w < W && live.length) {   // an upright phone shows part of the scene, with more room ahead
        const m = live[0], aim = clamp(m.x - this.cam - (this.boss ? 90 : m.face > 0 ? 180 : 420), 0, W - this.w); this.pan += (aim - this.pan) * Math.min(1, dt * 4);
      }
      if (!this.boss && !this.won && this.cam >= end - 1) this.meet();
      if (this.boss) this.moveBoss(dt); else if (!this.won) this.runners(dt);
      for (const f of this.foes) this.moveFoe(f, dt, live);
      this.foes = this.foes.filter(f => !f.gone && f.x > this.cam - 80 && f.y < 700); this.fly(dt);
    }
    moveMan(m, dt) {
      if (m.dead) { m.vy += 1500 * dt; m.y = Math.min(m.y + m.vy * dt, 900); m.dead -= dt; if (m.dead <= 0) { m.dead = 0; if (m.lives > 0) this.drop(m); } return; }
      const i = this.input(m); m.safe -= dt; m.cool -= dt; m.want -= dt; m.through -= dt;
      m.duck = m.ground && i.dy > 0 && !i.dx; const go = m.duck ? 0 : i.dx * 215; m.vx = go; if (i.dx) { m.face = i.dx; m.step += dt * 13; }
      m.aim = i.dy < 0 ? (i.dx ? -Math.PI / 4 : -Math.PI / 2) : i.dy > 0 && !m.duck ? (i.dx ? Math.PI / 4 : Math.PI / 2) : 0;
      if (m.want > 0 && m.ground) { m.want = 0; if (m.duck && m.deck) { m.through = 0.25; m.ground = false; } else { m.vy = -790; m.ground = false; Sound.tone(260, 0.12, { to: 480, vol: 0.03 }); } }
      m.vy = Math.min(m.vy + 1900 * dt, 850); const hit = this.slide(m, m.vx * dt, m.vy * dt, 24, 46);
      m.x = clamp(m.x, this.cam + 16, this.cam + W - 16); m.ground = !!hit.floor; m.deck = hit.deck; if (hit.floor) m.vy = 0;
      if (i.fire && m.cool <= 0) this.shoot(m);
      if (m.y > 680) this.kill(m, true);
      for (const p of this.items) if (Math.abs(p.x - m.x) < 32 && Math.abs(p.y - 16 - (m.y - 24)) < 42) { p.gone = true; m.gun = p.k; this.add(100); Sound.good(); this.note = { text: { M: 'Machine gun!', S: 'Spread gun!', L: 'Laser!' }[p.k], t: 1.2 }; }
    }
    shoot(m) {
      const g = GUNS[m.gun], a0 = m.face > 0 ? m.aim : Math.PI - m.aim, y = m.y - (m.duck ? 13 : 27), turns = m.gun === 'S' ? [-0.3, -0.15, 0, 0.15, 0.3] : [0]; m.cool = g.cool;
      for (const t of turns) { const a = a0 + t; this.shots.push({ x: m.x + Math.cos(a0) * 26, y: y + Math.sin(a0) * 26, vx: Math.cos(a) * 680, vy: Math.sin(a) * 680, dmg: g.dmg, laser: m.gun === 'L', a, t: 1.1, hit: new Set() }); } Sound.tone(m.gun === 'L' ? 1100 : 700, 0.07, { to: 220, vol: 0.025 });
    }
    add(n) { this.score += n; this.show(); }
    kill(m, pit) {
      if (m.dead || !pit && m.safe > 0) return; if (!pit && m.armor) { m.armor = false; m.safe = 1.6; Sound.bad(); return; }
      m.lives--; m.gun = 'normal'; m.dead = 1.3; m.vy = -480; this.fx.burst(m.x, Math.min(m.y - 20, 560), m.color, 26); Sound.boom(); this.show();
    }
    runners(dt) {
      if ((this.spawn -= dt) > 0) return; this.spawn = this.env.byLevel(3.4, 2.2, 1.5) * rand(0.7, 1.3); const left = Math.random() < 0.2 && this.cam > 200, x = left ? this.cam - 20 : this.cam + W + 20, c = Math.floor(x / T);
      if (this.solid(c, 13) && !this.solid(c, 12)) this.foes.push({ k: 'r', x, y: 520, hp: 1, vy: 0, dir: left ? 1 : -1, hurt: 0, t: 9 });
    }
    bang(x, y, a, v) { this.bullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v }); }
    moveFoe(f, dt, live) {
      f.hurt -= dt; if (f.x > this.cam + (f.k === 'r' ? W + 60 : this.pan + this.w + 10)) return; const e = this.env, aimAt = live.slice().sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0], v = e.byLevel(190, 250, 310);
      const near = (w, h) => { for (const m of live) if (Math.abs(m.x - f.x) < w && m.y > f.y - h && m.y - (m.duck ? 24 : 46) < f.y) this.kill(m); };
      if (f.k === 'r') { f.vy += 1500 * dt; if (f.ground && !this.solid(Math.floor((f.x + f.dir * 14) / T), 13) && f.y > 500) f.vy = -560; const h = this.slide(f, f.dir * e.byLevel(120, 150, 180) * dt, f.vy * dt, 22, 46); f.ground = !!h.floor; if (h.floor) f.vy = 0; if (h.wall) { if (f.ground) f.vy = -640; } near(20, 44); }
      else if (f.k === 'a') { f.vy += 1300 * dt; const h = this.slide(f, f.up ? f.dir * 170 * dt : 0, f.vy * dt, 28, 32); if (h.floor) { f.vy = 0; f.up = false; if ((f.t -= dt) <= 0 && aimAt) { f.dir = aimAt.x < f.x ? -1 : 1; f.vy = -560; f.up = true; f.t = e.byLevel(1.2, 0.8, 0.5); } } near(24, 32); }
      else if (f.k === 'c') { f.x += 70 * dt; f.y = f.y0 + Math.sin(this.time * 3) * 34; }
      else if (aimAt) {
        const gy = f.y - (f.k === 't' ? 18 : 28); f.dir = aimAt.x < f.x ? -1 : 1; f.aim = Math.atan2(aimAt.y - 26 - gy, aimAt.x - f.x);
        if ((f.t -= dt) <= 0) { f.t = e.byLevel(2.6, 1.9, 1.3) * rand(0.8, 1.2); this.bang(f.x + Math.cos(f.aim) * 26, gy + Math.sin(f.aim) * 26, f.aim, v); Sound.tick(); } if (f.k === 'g') near(20, 44);
      }
    }
    fly(dt) {
      const inView = b => b.x > this.cam - 30 && b.x < this.cam + W + 30 && b.y > -30 && b.y < 620, sizes = { r: [16, 50], g: [16, 50], a: [20, 36], t: [22, 40], c: [26, 24] };
      for (const s of this.shots) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; if (!inView(s)) { s.t = 0; continue; }
        for (const f of this.foes) { if (f.gone || s.hit.has(f)) continue; const [w, h] = sizes[f.k], top = f.k === 'c' ? f.y - 14 : f.y - h; if (Math.abs(s.x - f.x) < w && s.y > top - 4 && s.y < top + h + 4) { s.hit.add(f); if (!s.laser) s.t = 0; this.wound(f, s.dmg); if (s.t <= 0) break; } }
        const b = this.boss; if (b && s.t > 0 && !s.hit.has(b)) { const [cx, cy, r] = this.core(); if (Math.hypot(s.x - cx, s.y - cy) < r) { s.hit.add(b); if (!s.laser) s.t = 0; b.hp -= s.dmg; b.hurt = 0.06; Sound.tone(140, 0.04); if (b.hp <= 0) this.beat(); } }
      }
      this.shots = this.shots.filter(s => s.t > 0);
      for (const b of this.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.g) b.vy += b.g * dt; for (const m of this.men) if (!m.dead && m.lives > 0 && Math.abs(b.x - m.x) < 13 && b.y < m.y - 2 && b.y > m.y - (m.duck ? 24 : 46)) { b.gone = true; this.kill(m); } }
      this.bullets = this.bullets.filter(b => !b.gone && inView(b) && !(b.g && b.y > 520));
      for (const p of this.items) { p.vy = Math.min(p.vy + 900 * dt, 500); const h = this.slide(p, 0, p.vy * dt, 30, 30); if (h.floor) p.vy = 0; } this.items = this.items.filter(p => !p.gone && p.y < 700);
    }
    wound(f, n) {
      f.hp -= n; f.hurt = 0.08; if (f.hp > 0) { Sound.tone(140, 0.04); return; } f.gone = true;
      if (f.k === 'c') { this.items.push({ k: f.gun, x: f.x, y: f.y, vy: -200 }); Sound.blip(); } else { this.fx.burst(f.x, f.y - 20, f.k === 'a' ? '#c14fd6' : C.orange, 16); Sound.tone(200, 0.16, { type: 'sawtooth', to: 50 }); } this.add({ r: 100, g: 150, a: 200, t: 300, c: 50 }[f.k]);
    }
    meet() { const kind = this.look.boss, end = this.cols * T, two = this.men.length > 1 ? 1.5 : 1; this.boss = { kind, x: end - (kind === 'gate' ? 100 : 200), y: kind === 'brain' ? 330 : 520, hp: Math.round({ gate: 40, robot: 55, brain: 60 }[kind] * this.env.byLevel(0.7, 1, 1.35) * two), t: 1.5, vy: 0, hurt: 0, time: 0 }; this.boss.full = this.boss.hp; this.note = { text: 'Boss!', t: 1.6 }; Sound.bad(); }
    core() { const b = this.boss; return b.kind === 'gate' ? [b.x, b.y - 110, 56] : b.kind === 'robot' ? [b.x, b.y - 100, 74] : [b.x, b.y - 95, 82]; }
    moveBoss(dt) {
      const b = this.boss, e = this.env, live = this.men.filter(m => !m.dead && m.lives > 0), m = live[0]; b.hurt -= dt; b.time += dt; b.t -= dt; if (!m) return; const v = e.byLevel(200, 260, 320), end = this.cols * T;
      const at = (x, y) => Math.atan2(m.y - 26 - y, m.x - x);
      if (b.kind === 'gate') { if (b.t <= 0) { b.t = e.byLevel(1.7, 1.15, 0.8); b.n = (b.n || 0) + 1; const y = b.n % 2 ? b.y - 228 : b.y - 38; if (b.n % 4) this.bang(b.x - 88, y, at(b.x - 88, y), v); else for (const s of [-260, -400, -540]) this.bullets.push({ x: b.x - 40, y: b.y - 290, vx: s, vy: -200, g: 700 }); } for (const q of live) q.x = Math.min(q.x, b.x - 95); }
      else if (b.kind === 'robot') {
        b.vy += 1300 * dt; b.y = Math.min(520, b.y + b.vy * dt); const landed = b.y >= 520; if (landed && b.air) { b.vy = 0; Sound.boom(); for (const a of [Math.PI, 0]) this.bang(b.x, 505, a, v * 1.1); } b.air = !landed;
        b.dir = b.dir || -1; b.x += b.dir * (b.air ? 170 : 60) * dt; if (b.x < this.cam + 330) b.dir = 1; if (b.x > end - 90) b.dir = -1;
        if (b.t <= 0) { b.n = (b.n || 0) + 1; b.t = e.byLevel(1.7, 1.2, 0.85); if (b.n % 3 === 0 && landed) { b.vy = -720; b.y -= 1; b.air = true; } else for (const s of [-0.22, 0, 0.22]) this.bang(b.x - 60, b.y - 110, at(b.x - 60, b.y - 110) + s, v); }
      } else {
        b.x = end - 260 + Math.sin(b.time * 0.7) * 150; b.y = 330 + Math.sin(b.time * 1.3) * 50;
        if (b.t <= 0) { b.n = (b.n || 0) + 1; b.t = e.byLevel(2, 1.5, 1.1); if (b.n % 3 === 0 && this.foes.length < 5) this.foes.push({ k: 'a', x: b.x, y: b.y + 20, hp: 1, t: 0.4, vy: 0, dir: -1, hurt: 0 }); else for (let i = 0; i < e.byLevel(6, 8, 10); i++) this.bang(b.x, b.y - 95, i / e.byLevel(6, 8, 10) * Math.PI * 2 + b.n * 0.3, v * 0.75); }
      }
      const [cx, cy, r] = this.core(); if (b.kind !== 'gate') for (const q of live) if (Math.hypot(q.x - cx, q.y - 24 - cy) < r + 8) this.kill(q);
    }
    beat() { const b = this.boss, [x, y] = this.core(); for (const c of [C.orange, C.yellow, C.red, '#fff']) this.fx.burst(x + rand(-50, 50), y + rand(-50, 50), c, 40); this.boss = null; this.bullets = []; this.foes = []; this.won = 2.8; this.men.forEach(m => { m.safe = 9; }); this.add(5000); this.note = { text: 'Stage clear!', t: 2.5 }; Sound.boom(); Sound.win(); }
    draw(ctx) {
      const L = this.look, cam = Math.round(this.cam), pan = Math.round(this.pan); ctx.save(); ctx.translate(-pan, 0); ctx.fillStyle = L.sky; ctx.fillRect(0, 0, W, 600); ctx.fillStyle = L.far;
      for (let i = Math.floor(cam * 0.4 / 120) - 1, n = i + 11; i < n; i++) { const x = i * 120 - cam * 0.4, h = 170 + ((i * 53) % 90 + 90) % 90; if (this.at === 0) { ctx.fillRect(x + 40, 520 - h, 22, h); Draw.circle(ctx, x + 51, 520 - h, 62, L.far); } else if (this.at === 1) ctx.fillRect(x, 520 - h, 84, h + 80); else { ctx.beginPath(); ctx.ellipse(x + 40, 0, 26, h + 60, 0, 0, Math.PI * 2); ctx.fill(); } }
      ctx.save(); ctx.translate(-cam, 0); ctx.fillStyle = 'rgba(77,157,255,.55)'; for (let c = Math.floor(cam / T); c <= (cam + W) / T; c++) if (!this.solid(c, 13)) { ctx.fillStyle = L.boss === 'brain' ? '#d3203a' : '#2f7bd0'; ctx.fillRect(c * T, 562 + Math.sin(this.time * 3 + c) * 3, T + 0.5, 60); }
      for (let c = Math.floor(cam / T); c <= Math.min(this.cols - 1, Math.floor((cam + W) / T)); c++) for (let r = 0; r < ROWS; r++) { const ch = this.map[r][c], x = c * T, y = r * T; if (ch === '#') { ctx.fillStyle = L.dirt; ctx.fillRect(x, y, T + 0.5, T + 0.5); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + 7, y + 19, 11, 6); if (!this.solid(c, r - 1)) { ctx.fillStyle = L.top; ctx.fillRect(x, y, T + 0.5, 9); } } else if (ch === '-') { ctx.fillStyle = L.dirt; ctx.fillRect(x, y, T + 0.5, 16); ctx.fillStyle = L.top; ctx.fillRect(x, y, T + 0.5, 7); } }
      if (this.boss) bossArt(ctx, this.boss, this.time);
      for (const f of this.foes) { const s = Math.sin(this.time * 12); if (f.k === 'r') robotGuy(ctx, f.x, f.y, f.dir, s); else if (f.k === 'g') robotGuy(ctx, f.x, f.y, f.dir, 0, f.dir > 0 ? f.aim : Math.PI - f.aim); else if (f.k === 'a') alien(ctx, f.x, f.y, f.up); else if (f.k === 't') turret(ctx, f.x, f.y, f.aim, f.hurt > 0); else crate(ctx, f.x, f.y, f.gun, this.time); }
      for (const p of this.items) { Draw.circle(ctx, p.x, p.y - 17, 18, '#fff'); Draw.circle(ctx, p.x, p.y - 17, 15, GUNS[p.k].color); Draw.text(ctx, p.k, p.x, p.y - 16, 20, '#fff'); }
      for (const s of this.shots) { if (s.laser) { ctx.strokeStyle = '#8bffc0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s.x - Math.cos(s.a) * 36, s.y - Math.sin(s.a) * 36); ctx.lineTo(s.x, s.y); ctx.stroke(); } else { Draw.circle(ctx, s.x, s.y, 6, C.yellow); Draw.circle(ctx, s.x, s.y, 3, '#fff'); } }
      for (const m of this.men) if (m.lives > 0 || m.dead) if (m.dead || !(m.safe > 0) || this.time % 0.16 > 0.07) soldier(ctx, m.x, m.y, m.face, m.aim, m.ground && m.vx ? Math.sin(m.step) : m.ground ? 0.2 : 0.9, m.duck && !m.dead, m.color, 1);
      for (const b of this.bullets) { Draw.circle(ctx, b.x, b.y, 7, '#ff5d5d'); Draw.circle(ctx, b.x, b.y, 3.5, '#fff'); } this.fx.draw(ctx); ctx.restore(); ctx.restore(); ctx.save(); ctx.translate(this.w / 2 - 480, 0);
      if (this.boss) { Draw.box(ctx, 330, 16, 300, 14, 7, 'rgba(0,0,0,.5)'); Draw.box(ctx, 330, 16, Math.max(14, 300 * this.boss.hp / this.boss.full), 14, 7, C.red); }
      const say = this.note ? this.note.text : this.banner > 0 ? L.name : ''; if (say) { Draw.box(ctx, 290, 84, 380, 68, 20, 'rgba(15,17,32,.85)'); Draw.text(ctx, say, 480, 120, 34, C.cream); } ctx.restore();
    }
  }
  Arcade.register({
    id: 'commando', music: 'action', name: 'Alien Commando', color: '#ff7f7f', action: true, two: true, record: 'high',
    goal: 'Run, jump and blast through three stages, each with an alien boss.',
    keys: players => (players === 2 ? [['Red', 'W A S D, F shoots, G jumps'], ['Blue', 'arrows, period shoots, slash jumps'], ['Aim', 'up, down and diagonal; down ducks'], ['Letters', 'Machine gun, Spread gun, Laser']] : [['Arrow keys', 'run and aim; down ducks'], ['Space', 'jump (with down: drop off a ledge)'], ['F or X', 'shoot (hold it down)'], ['Letters', 'Machine gun, Spread gun, Laser']]),
    touch: () => [['Arrows', 'run and aim; down ducks'], ['Jump, Fire', 'hold Fire down'], ['Letters', 'Machine gun, Spread gun, Laser']],
    pads: ['cross', [['space', 'Jump', 'half'], ['f', 'Fire', 'half']]],
    saves: { at: g => g.at, get: g => Object.assign(keep(g, 'at score cheat'), { men: g.men.map(m => keep(m, 'lives gun')) }), set(g, d) { Object.assign(g, { at: d.at, score: d.score, cheat: d.cheat }); d.men.forEach((m, i) => Object.assign(g.men[i], m)); g.load(); }, label: d => 'Stage ' + (d.at + 1) },
    notes: ['8 lives, and armor that stops one hit.', '5 lives.', '3 lives. Good luck, soldier!'], view: env => (env.tall ? [0, 0, 600, 600] : null), create: env => new Game(env), parts: { STAGES, PIECES },
    icon(ctx) { ctx.fillStyle = '#12352f'; ctx.fillRect(0, 0, 320, 200); for (const x of [40, 170, 290]) Draw.circle(ctx, x, 40, 60, '#1c5042'); ctx.fillStyle = '#5b4a33'; ctx.fillRect(0, 144, 320, 60); ctx.fillStyle = '#58c95e'; ctx.fillRect(0, 144, 320, 11); soldier(ctx, 92, 145, 1, -0.25, 0.8, false, '#ff5d5d', 2); for (let i = 0; i < 3; i++) Draw.circle(ctx, 172 + i * 26, 76 - i * 7, 7, C.yellow); alien(ctx, 266, 146, false); },
  });
})();
