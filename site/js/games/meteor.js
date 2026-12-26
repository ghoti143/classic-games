'use strict';
(() => {
  const W = 960, H = 600, GROUND = 545, BASES = [70, 480, 890], CITIES = [175, 270, 365, 595, 690, 785];
  function city(ctx, x, y, s, seed) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); [[-34, 24, 15], [-18, 40, 16], [-1, 30, 14], [14, 46, 13], [28, 22, 10]].forEach(([a, h, w], i) => { ctx.fillStyle = ['#4d9dff', '#7f8cff', '#2ec4b6', '#c07cff', '#4d9dff'][(i + seed) % 5]; ctx.fillRect(a, -h, w, h); ctx.fillStyle = '#ffe9a8'; for (let r = 5; r < h - 4; r += 9) for (let c = 3; c < w - 3; c += 6) ctx.fillRect(a + c, -h + r, 3, 4); }); ctx.restore(); }
  function rock(ctx, x, y, r, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2, d = r * (i % 2 ? 0.82 : 1.05); ctx.lineTo(Math.cos(q) * d, Math.sin(q) * d); } ctx.fillStyle = '#c98b55'; ctx.fill(); Draw.circle(ctx, -r * 0.3, -r * 0.2, r * 0.25, '#8a5a30'); ctx.restore(); }
  function base(ctx, x, n, aim) { ctx.fillStyle = '#6d7698'; ctx.beginPath(); ctx.arc(x, GROUND + 4, 36, Math.PI, 0); ctx.fill(); ctx.save(); ctx.translate(x, GROUND - 18); ctx.rotate(aim); ctx.fillStyle = '#c7cce0'; ctx.fillRect(-5, -34, 10, 36); ctx.restore(); Draw.text(ctx, n || 'OUT', x, GROUND + 28, n ? 26 : 20, n ? C.yellow : C.red); }

  class Game {
    constructor(env) { this.env = env; this.score = 0; this.wave = 0; this.cities = CITIES.map(() => true); this.time = 0; this.fx = new Particles(); this.cx = 480; this.cy = 300; this.spare = 0; this.mark = 10000; this.bombs = []; this.shots = []; this.booms = []; this.stars = Array.from({ length: 60 }, () => [rand(0, W), rand(0, 480)]); this.next(); }
    show() { this.env.hud({ Score: this.score, Cities: this.cities.filter(Boolean).length, Wave: this.wave }); }
    next() { this.wave++; this.ammo = BASES.map(() => this.env.byLevel(16, 12, 10)); this.left = Math.round(this.env.byLevel(8, 11, 14) + this.wave * 1.7); this.wait = 1.6; this.banner = 1.7; this.tally = null; this.show(); }
    fire(x, y) {
      if (this.tally || y > GROUND - 25) return; const near = [0, 1, 2].filter(i => this.ammo[i]).sort((a, b) => Math.abs(BASES[a] - x) - Math.abs(BASES[b] - x))[0];
      if (near === undefined) { Sound.tick(); return; } this.ammo[near]--; this.shots.push({ x0: BASES[near], y0: GROUND - 40, x: BASES[near], y: GROUND - 40, tx: x, ty: y }); Sound.shoot();
    }
    key(k, dir, repeat) { if (k === 'space' && !repeat) this.fire(this.cx, this.cy); }
    pointer(type, x, y) { if (type === 'move' || type === 'down') { this.cx = clamp(x, 0, W); this.cy = clamp(y, 0, GROUND - 30); } if (type === 'down') this.fire(x, y); }
    drop(x, y, split) {
      const aims = [...CITIES.filter((_, i) => this.cities[i]), ...BASES], tx = pick(aims), d = Math.hypot(tx - x, GROUND - y), v = this.env.byLevel(38, 52, 66) * (1 + Math.min(this.wave, 16) * 0.09) * rand(0.85, 1.2);
      this.bombs.push({ x, y, x0: x, y0: y, vx: (tx - x) / d * v, vy: (GROUND - y) / d * v, a: rand(0, 6), split: split && Math.random() < (this.wave > 2 ? 0.25 : 0) ? rand(130, 280) : 0, r: 12 });
    }
    boom(x, y, bad) { this.booms.push({ x, y, t: 0, top: bad ? 44 : this.env.byLevel(78, 64, 56), bad }); Sound.tone(bad ? 90 : 150, 0.3, { type: 'sawtooth', to: 40, vol: 0.06 }); }
    update(dt) {
      const e = this.env; this.time += dt; this.fx.update(dt); this.banner -= dt;
      const v = 560 * dt; this.cx = clamp(this.cx + ((e.held('right') ? 1 : 0) - (e.held('left') ? 1 : 0)) * v, 0, W); this.cy = clamp(this.cy + ((e.held('down') ? 1 : 0) - (e.held('up') ? 1 : 0)) * v, 0, GROUND - 30);
      if (this.left && (this.wait -= dt) <= 0) { this.wait = rand(0.35, 1.5) * e.byLevel(1.25, 1, 0.8) / (1 + this.wave * 0.04); const n = Math.min(this.left, Math.random() < 0.2 ? 3 : 1); for (let i = 0; i < n; i++) this.drop(rand(40, W - 40), -15, true); this.left -= n; }
      for (const s of this.shots) { const d = Math.hypot(s.tx - s.x, s.ty - s.y), go = 820 * dt; if (d <= go) { s.done = true; this.boom(s.tx, s.ty); } else { s.x += (s.tx - s.x) / d * go; s.y += (s.ty - s.y) / d * go; } }
      this.shots = this.shots.filter(s => !s.done);
      for (const b of this.booms) { b.t += dt / 1.1; b.r = b.top * Math.sin(Math.min(1, b.t) * Math.PI); } this.booms = this.booms.filter(b => b.t < 1);
      for (const b of this.bombs) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 2;
        if (b.split && b.y > b.split) { b.split = 0; this.drop(b.x, b.y, false); this.drop(b.x, b.y, false); }
        if (this.booms.some(q => !q.bad && Math.hypot(q.x - b.x, q.y - b.y) < q.r + b.r)) { b.gone = true; this.score += 25 * Math.min(5, 1 + Math.floor(this.wave / 3)); this.boom(b.x, b.y); this.fx.burst(b.x, b.y, C.orange, 10); this.show(); }
        else if (b.y >= GROUND - 6) {
          b.gone = true; this.boom(b.x, GROUND - 6, true); const c = CITIES.findIndex((x, i) => this.cities[i] && Math.abs(x - b.x) < 42), g = BASES.findIndex(x => Math.abs(x - b.x) < 36);
          if (c >= 0) { this.cities[c] = false; this.fx.burst(CITIES[c], GROUND - 15, C.red, 40); Sound.boom(); this.show(); } if (g >= 0) this.ammo[g] = Math.max(0, this.ammo[g] - 5);
        }
      }
      this.bombs = this.bombs.filter(b => !b.gone);
      if (this.tally) { if ((this.tally.t -= dt) <= 0) this.next(); return; }
      if (this.cities.every(c => !c)) { if ((this.end = (this.end || 1.2) - dt) <= 0) e.over({ score: this.score, title: 'The cities are gone', text: 'You held out until wave ' + this.wave + '.' }); return; }
      if (!this.left && !this.bombs.length && !this.shots.length && !this.booms.length) {
        const n = this.cities.filter(Boolean).length, a = this.ammo.reduce((p, q) => p + q, 0), gain = n * 100 + a * 10; this.score += gain; this.tally = { t: 2.6, text: n + ' cities, ' + a + ' rockets left: +' + gain }; Sound.win();
        if (this.score >= this.mark) { this.mark += 10000; const i = this.cities.indexOf(false); if (i >= 0) { this.cities[i] = true; this.tally.more = 'A city was rebuilt!'; } } this.show();
      }
    }
    draw(ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0d24'); g.addColorStop(1, '#45265c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; this.stars.forEach(([x, y]) => ctx.fillRect(x, y, 2, 2));
      ctx.lineWidth = 4; for (const b of this.bombs) { ctx.strokeStyle = 'rgba(255,140,60,.45)'; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 1.6, b.y - b.vy * 1.6); ctx.lineTo(b.x, b.y); ctx.stroke(); rock(ctx, b.x, b.y, b.r, b.a); }
      ctx.lineWidth = 3; for (const s of this.shots) { ctx.strokeStyle = '#7fd8ff'; ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(s.tx - 7, s.ty - 7); ctx.lineTo(s.tx + 7, s.ty + 7); ctx.moveTo(s.tx + 7, s.ty - 7); ctx.lineTo(s.tx - 7, s.ty + 7); ctx.stroke(); }
      for (const b of this.booms) { Draw.circle(ctx, b.x, b.y, b.r, b.bad ? C.red : '#ff9f43'); Draw.circle(ctx, b.x, b.y, b.r * 0.7, C.yellow); Draw.circle(ctx, b.x, b.y, b.r * 0.35, '#fff'); }
      ctx.fillStyle = '#2f7d4f'; ctx.fillRect(0, GROUND, W, 60);
      CITIES.forEach((x, i) => { if (this.cities[i]) city(ctx, x, GROUND + 2, 1, i); else { ctx.fillStyle = '#3b3340'; for (const d of [-24, -6, 14]) ctx.fillRect(x + d, GROUND - 8, 14, 9); } });
      BASES.forEach((x, i) => base(ctx, x, this.ammo[i], Math.atan2(this.cx - x, GROUND - 18 - this.cy)));
      ctx.strokeStyle = C.green; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(this.cx, this.cy, 15, 0, Math.PI * 2); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(this.cx + a * 9, this.cy + b * 9); ctx.lineTo(this.cx + a * 23, this.cy + b * 23); } ctx.stroke(); this.fx.draw(ctx);
      if (this.tally) { Draw.text(ctx, 'Wave ' + this.wave + ' done!', 480, 230, 46, C.cream); Draw.text(ctx, this.tally.text, 480, 285, 27, C.yellow); if (this.tally.more) Draw.text(ctx, this.tally.more, 480, 325, 27, C.green); } else if (this.banner > 0) Draw.text(ctx, 'Wave ' + this.wave, 480, 250, 50, C.cream);
    }
  }
  Arcade.register({
    id: 'meteor', music: 'action', name: 'Meteor Defense', color: '#ff9d7a', action: true, record: 'high',
    goal: 'Meteors are falling! Blow them up before they hit your six cities.',
    keys: () => [['Click', 'send a rocket there'], ['Keys', 'or arrows to aim and Space to fire'], ['Aim ahead', 'the blast needs a moment to grow'], ['Rockets', 'each base has only so many']],
    touch: () => [['Tap', 'send a rocket there'], ['Aim ahead', 'the blast needs a moment to grow'], ['Rockets', 'each base has only so many']],
    saves: { at: g => g.wave, get: g => keep(g, 'wave score cities mark'), set(g, d) { Object.assign(g, d); g.wave--; g.next(); }, label: d => 'Wave ' + d.wave },
    notes: ['Slow meteors and big blasts.', 'Faster meteors.', 'Fast meteors, small blasts, fewer rockets.'], create: env => new Game(env),
    icon(ctx) { const g = ctx.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#0b0d24'); g.addColorStop(1, '#45265c'); ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 200); ctx.strokeStyle = 'rgba(255,140,60,.6)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(300, -10); ctx.lineTo(222, 66); ctx.stroke(); rock(ctx, 220, 68, 24, 0.4); Draw.circle(ctx, 108, 66, 36, C.orange); Draw.circle(ctx, 108, 66, 24, C.yellow); Draw.circle(ctx, 108, 66, 11, '#fff'); ctx.fillStyle = '#2f7d4f'; ctx.fillRect(0, 152, 320, 50); city(ctx, 100, 154, 1.2, 0); city(ctx, 215, 154, 1.2, 2); },
  });
})();
