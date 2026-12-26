'use strict';
(() => {
  const W = 960, H = 600, SHIP = 548;
  const ART = {
    bug: ['..#..#..', '.######.', '##o##o##', '########', '.#.##.#.', '#..##..#', '.#....#.'],
    wasp: ['#..##..#', '##.##.##', '##o##o##', '.######.', '..####..', '.#.##.#.', '#......#'],
    boss: ['..#.##.#..', '.########.', '##oo##oo##', '##########', '#.######.#', '#..####..#', '..#.##.#..', '.#......#.'],
  };
  const KIND = { bug: { hp: 1, pts: 50, color: '#4db8ff', px: 4.4 }, wasp: { hp: 1, pts: 80, color: '#ff6b6b', px: 4.4 }, boss: { hp: 2, pts: 150, color: '#3ddc84', px: 4.6 } };
  const POWERS = { double: ['D', '#4d9dff'], wide: ['W', '#ff9f43'], fast: ['F', '#3ddc84'], shield: ['S', '#c07cff'] };
  const curve = (p, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => p.reduce((s, q, j) => s + q[i] * k[j], 0)); };
  function foe(ctx, kind, x, y, flap, hurt, s) { const a = ART[kind], k = KIND[kind], px = k.px * (s || 1); ctx.save(); ctx.translate(x, y); ctx.scale(1 - flap * 0.14, 1); Draw.sprite(ctx, a, -a[0].length * px / 2, -a.length * px / 2, px, hurt ? '#fff' : k.color, { o: '#fff4dc' }); ctx.restore(); }
  function ship(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#e8ecf8'; ctx.beginPath(); [[0, -24], [6, -4], [20, 10], [20, 18], [6, 12], [0, 18], [-6, 12], [-20, 18], [-20, 10], [-6, -4]].forEach(p => ctx.lineTo(...p)); ctx.fill(); ctx.fillStyle = C.red; ctx.fillRect(-20, 4, 4, 14); ctx.fillRect(16, 4, 4, 14); Draw.circle(ctx, 0, 0, 4, C.blue); ctx.restore(); }
  function mother(ctx, x, y, s, hurt, t) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.ellipse(0, -14, 44, 34, 0, Math.PI, 0); ctx.fillStyle = 'rgba(127,216,255,.75)'; ctx.fill(); Draw.box(ctx, -96, -16, 192, 36, 18, hurt ? '#fff' : '#a06cff'); Draw.box(ctx, -60, 12, 120, 20, 10, '#6b3fc4'); for (let i = -3; i <= 3; i++) Draw.circle(ctx, i * 25, 2, 6, (Math.floor(t * 6) + i) % 2 ? C.yellow : C.pink); ctx.restore(); }

  class Game {
    constructor(env) {
      this.env = env; this.score = 0; this.lives = env.byLevel(5, 3, 3); this.wave = 0; this.time = 0; this.fx = new Particles();
      this.stars = Array.from({ length: 80 }, () => [rand(0, W), rand(0, H), rand(20, 90)]);
      this.x = 480; this.next();
      this.safe = 1.5; this.cool = 0; this.power = {}; this.shield = false; this.show();
    }
    show() { this.env.hud({ Score: this.score, Lives: this.lives, Wave: this.wave }); }
    next() {
      this.wave++; this.foes = []; this.shots = []; this.bombs = []; this.drops = this.drops || []; this.banner = 1.8; this.dive = 5; this.big = null; this.clear = 0;
      const n = this.wave; this.bonus = n % 4 === 3; this.hits = 0;
      if (n % 4 === 0) { this.big = { x: 480, y: -80, hp: this.env.byLevel(22, 34, 48) + n * 2, t: 0, hurt: 0 }; this.big.full = this.big.hp; }
      const paths = [[[-60, 300], [360, 560], [620, 330]], [[1020, 300], [600, 560], [340, 330]], [[330, -60], [60, 420], [560, 420]], [[630, -60], [900, 420], [400, 420]]];
      if (this.bonus) {   // a parade: nobody shoots, every hit counts
        for (let g = 0; g < 4; g++) for (let i = 0; i < 6; i++) { const p = [paths[g][0], paths[g][1], paths[(g + 1) % 4][2], [g % 2 ? -80 : 1040, 120]]; this.foes.push({ kind: ['bug', 'wasp', 'bug', 'boss'][g], p, t: -(g * 2.6 + i * 0.17), mode: 'parade', hp: 1, x: -99, y: -99 }); }
        this.total = 24; return;
      }
      const rows = this.big ? [['wasp', 6]] : [['boss', 4], ['wasp', 8], ['bug', n > 1 ? 10 : 8]]; if (n > 4 && !this.big) rows.push(['bug', 10]);
      let k = 0;
      rows.forEach(([kind, count], r) => { for (let i = 0; i < count; i++, k++) { const g = Math.floor(k / 6), hx = 480 + (i - (count - 1) / 2) * 62, hy = (this.big ? 230 : 84) + r * 50; this.foes.push({ kind, hx, hy, p: [...paths[g % 4], [hx, hy]], t: -(g * 1.1 + (k % 6) * 0.13), mode: 'in', hp: KIND[kind].hp, x: -99, y: -99, hurt: 0 }); } });
    }
    key() {}
    gesture(type, g) { if (type === 'slide') { this.x = clamp(this.x + g.mx * 1.2, 26, W - 26); this.auto = true; } else if (type === 'start') this.auto = true; else if (type === 'end') this.auto = false; }
    fire() {
      this.cool = this.power.fast > 0 ? 0.11 : 0.24; const s = (dx, vx) => this.shots.push({ x: this.x + dx, y: SHIP - 24, vx: vx || 0 });
      if (this.power.double > 0) { s(-13); s(13); } else s(0); if (this.power.wide > 0) { s(-8, -170); s(8, 170); }
      Sound.shoot();
    }
    kill(f) {
      const k = KIND[f.kind], dive = f.mode === 'dive'; f.dead = true; this.hits++; this.score += k.pts * (dive ? 2 : 1); this.fx.burst(f.x, f.y, k.color, 16); Sound.tone(f.kind === 'boss' ? 160 : 240, 0.14, { to: 60, type: 'sawtooth' });
      if (this.bonus ? false : Math.random() < (f.kind === 'boss' ? 0.4 : 0.06)) this.drops.push({ k: pick(Object.keys(POWERS)), x: f.x, y: f.y }); this.show();
    }
    update(dt) {
      const e = this.env; this.time += dt; this.fx.update(dt); this.banner -= dt; this.safe -= dt; this.cool -= dt;
      for (const s of this.stars) { s[1] += s[2] * dt; if (s[1] > H) { s[1] = 0; s[0] = rand(0, W); } }
      for (const k in this.power) this.power[k] -= dt;
      if (this.dead) { if ((this.dead -= dt) > 0) return this.moveFoes(dt); this.dead = 0; if (this.lives <= 0) return e.over({ score: this.score, text: 'You reached wave ' + this.wave + '.' }); this.x = 480; this.safe = 2.2; }
      this.x = clamp(this.x + ((e.held('right') ? 1 : 0) - (e.held('left') ? 1 : 0)) * 430 * dt, 26, W - 26);
      if ((e.raw('space') || this.auto) && this.cool <= 0) this.fire();
      this.moveFoes(dt);
      for (const s of this.shots) {
        s.y -= 760 * dt; s.x += s.vx * dt;
        const f = this.foes.find(q => !q.dead && Math.abs(q.x - s.x) < 23 && Math.abs(q.y - s.y) < 20);
        if (f) { s.y = -99; if (--f.hp <= 0) this.kill(f); else { f.hurt = 0.12; Sound.tick(); } }
        const b = this.big; if (b && Math.abs(b.x - s.x) < 100 && Math.abs(b.y - s.y) < 34) { s.y = -99; b.hurt = 0.06; Sound.tick(); if (--b.hp <= 0) { this.big = null; this.score += 2000; this.fx.burst(b.x, b.y, C.purple, 70); this.fx.burst(b.x, b.y, C.yellow, 50); Sound.boom(); this.drops.push({ k: 'double', x: b.x - 40, y: b.y }, { k: 'shield', x: b.x + 40, y: b.y }); this.show(); } }
      }
      this.shots = this.shots.filter(s => s.y > -20); this.foes = this.foes.filter(f => !f.dead && !f.gone);
      for (const b of this.bombs) { b.x += b.vx * dt; b.y += b.vy * dt; if (Math.abs(b.x - this.x) < 15 && Math.abs(b.y - SHIP) < 19) { b.y = 999; this.hit(); } }
      this.bombs = this.bombs.filter(b => b.y < H + 10);
      for (const d of this.drops) { d.y += 130 * dt; if (Math.abs(d.x - this.x) < 36 && Math.abs(d.y - SHIP) < 32) { d.y = 999; Sound.good(); if (d.k === 'shield') this.shield = true; else this.power[d.k] = 14; } }
      this.drops = this.drops.filter(d => d.y < H + 20);
      if (!this.foes.length && !this.big && (this.clear += dt) > 1) {
        if (this.bonus && this.hits) { this.score += this.hits * 50 + (this.hits === this.total ? 2000 : 0); }
        this.next(); this.show(); Sound.good();
      }
    }
    moveFoes(dt) {
      const e = this.env, sway = Math.sin(this.time * 0.9) * 46, quick = 1 + Math.min(this.wave, 12) * 0.03;
      const bomb = (x, y, aim) => { const v = e.byLevel(190, 250, 310) * quick, a = Math.atan2(SHIP - y, clamp(this.x - x, -170, 170)); this.bombs.push({ x, y, vx: aim ? Math.cos(a) * v : 0, vy: aim ? Math.sin(a) * v : v }); };
      for (const f of this.foes) {
        f.hurt -= dt;
        if (f.mode === 'home') { f.x = f.hx + sway; f.y = f.hy + Math.sin(this.time * 2 + f.hx) * 4; }
        else {
          f.t += dt / (f.mode === 'dive' ? e.byLevel(3.1, 2.5, 2.1) / quick : f.mode === 'parade' ? 2.9 : 1.9); if (f.t < 0) continue;
          const end = f.mode === 'in' ? [...f.p.slice(0, 3), [f.hx + sway, f.hy]] : f.p; [f.x, f.y] = curve(end, Math.min(1, f.t));
          if (f.mode === 'dive' && f.bombs && f.t > 0.25 * (3 - f.bombs)) { f.bombs--; if (!this.dead && f.y < 440) bomb(f.x, f.y, true); }
          if (f.t >= 1) { if (f.mode === 'parade') f.gone = true; else if (f.mode === 'in') f.mode = 'home'; else { f.mode = 'in'; f.t = 0; f.p = [[f.x, -40], [f.x, 40], [f.hx, 20], [f.hx, f.hy]]; } }
        }
        if (!this.dead && Math.abs(f.x - this.x) < 30 && Math.abs(f.y - SHIP) < 28 && this.safe <= 0) { this.kill(f); this.hit(); }
      }
      const home = this.foes.filter(f => f.mode === 'home');
      if ((this.dive -= dt) <= 0 && home.length && !this.dead) {
        this.dive = Math.max(0.6, e.byLevel(3, 2.1, 1.5) / quick); const lead = pick(home), side = lead.x < 480 ? -1 : 1, crew = lead.kind === 'boss' ? [lead, ...home.filter(f => f.kind === 'wasp' && Math.abs(f.hx - lead.hx) < 60).slice(0, 2)] : [lead];
        crew.forEach((f, i) => { f.mode = 'dive'; f.t = -i * 0.06; f.bombs = e.byLevel(1, 2, 2); f.p = [[f.x, f.y], [f.x + side * 210, f.y - 90], [this.x - side * 230, 430], [this.x + (i - 0.5) * 50, H + 60]]; }); Sound.tone(700, 0.4, { to: 180, vol: 0.03 });
      }
      const b = this.big;
      if (b) { b.hurt -= dt; b.t += dt; b.y = Math.min(110, b.y + 90 * dt); b.x = 480 + Math.sin(b.t * 0.8) * 300; if (b.y >= 110 && (b.gun = (b.gun || 1) - dt) <= 0 && !this.dead) { b.gun = e.byLevel(1.5, 1.1, 0.8); bomb(b.x - 60, b.y + 26, true); bomb(b.x + 60, b.y + 26, true); if (e.level) bomb(b.x, b.y + 30, false); } }
    }
    hit() {
      if (this.safe > 0 || this.dead) return;
      if (this.shield) { this.shield = false; this.safe = 1.2; this.fx.burst(this.x, SHIP, C.purple, 20); Sound.boom(); return; }
      this.lives--; this.show(); this.power = {}; this.auto = false; this.dead = 1.5; this.bombs = []; this.fx.burst(this.x, SHIP, C.orange, 40); this.fx.burst(this.x, SHIP, '#fff', 20); Sound.boom();
    }
    draw(ctx) {
      ctx.fillStyle = '#090b1a'; ctx.fillRect(0, 0, W, H); for (const s of this.stars) { ctx.fillStyle = s[2] > 60 ? '#fff' : '#6a74a8'; ctx.fillRect(s[0], s[1], 2, 2 + s[2] / 40); }
      if (this.big) { mother(ctx, this.big.x, this.big.y, 1, this.big.hurt > 0, this.time); Draw.box(ctx, 330, 14, 300, 12, 6, '#39416b'); Draw.box(ctx, 330, 14, Math.max(12, 300 * this.big.hp / this.big.full), 12, 6, C.pink); }
      for (const f of this.foes) foe(ctx, f.kind, f.x, f.y, Math.floor(this.time * 5) % 2, f.hurt > 0);
      for (const s of this.shots) Draw.box(ctx, s.x - 2.5, s.y - 11, 5, 20, 2, C.yellow); for (const b of this.bombs) { Draw.circle(ctx, b.x, b.y, 7, C.red); Draw.circle(ctx, b.x, b.y, 3.5, '#fff'); }
      for (const d of this.drops) { Draw.circle(ctx, d.x, d.y, 17, '#fff'); Draw.circle(ctx, d.x, d.y, 14, POWERS[d.k][1]); Draw.text(ctx, POWERS[d.k][0], d.x, d.y + 1, 19, C.ink); }
      if (!this.dead && !(this.safe > 0 && this.time % 0.2 < 0.08)) { ship(ctx, this.x, SHIP, 1); if (this.shield) { ctx.strokeStyle = '#c07cff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(this.x, SHIP, 32, 0, Math.PI * 2); ctx.stroke(); } }
      this.fx.draw(ctx);
      if (this.banner > 0) Draw.text(ctx, this.bonus ? 'Bonus wave: hit them all!' : this.wave % 4 === 0 ? 'Mothership!' : 'Wave ' + this.wave, 480, 330, 46, C.cream);
    }
  }
  Arcade.register({
    id: 'swarm', music: 'space', name: 'Star Swarm', color: '#7fa6ff', action: true, record: 'high',
    goal: 'The swarm loops in, lines up, then dives at you. Blast them all!',
    keys: () => [['← →', 'move'], ['Space', 'shoot (hold it down)'], ['Letters', 'Double, Wide, Fast, Shield'], ['Divers', 'are worth twice as much']],
    touch: () => [['Slide', 'move; shoots by itself'], ['Letters', 'Double, Wide, Fast, Shield'], ['Divers', 'are worth twice as much']],
    pads: [[['left', '', 'half'], ['right', '', 'half']], [['space', 'Fire', 'tall']]],
    saves: { at: g => g.wave, get: g => keep(g, 'wave score lives'), set(g, d) { Object.assign(g, d); g.wave--; g.next(); g.show(); }, label: d => 'Wave ' + d.wave },
    notes: ['5 ships and slow divers.', '3 ships.', '3 ships, quick divers and more shots.'], create: env => new Game(env),
    icon(ctx) { ctx.fillStyle = '#090b1a'; ctx.fillRect(0, 0, 320, 200); for (let i = 0; i < 30; i++) { ctx.fillStyle = '#6a74a8'; ctx.fillRect((i * 97) % 320, (i * 53) % 200, 2, 2); } foe(ctx, 'boss', 160, 42, 0, false, 1.4); foe(ctx, 'wasp', 84, 62, 0, false, 1.3); foe(ctx, 'wasp', 236, 62, 1, false, 1.3); foe(ctx, 'bug', 232, 122, 0, false, 1.3); ship(ctx, 130, 142, 1.3); Draw.box(ctx, 127, 78, 6, 24, 3, C.yellow); },
  });
})();
