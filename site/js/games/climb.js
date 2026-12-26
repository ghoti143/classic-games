'use strict';
(() => {
  // Floors from the bottom up. Barrels roll the way each floor slopes: dir 1 is right.
  const FLOORS = [
    { x0: 0, x1: 640, l: 610, r: 610, dir: 1 }, { x0: 70, x1: 640, l: 500, r: 486, dir: -1 }, { x0: 0, x1: 570, l: 374, r: 388, dir: 1 },
    { x0: 70, x1: 640, l: 276, r: 262, dir: -1 }, { x0: 0, x1: 570, l: 150, r: 164, dir: 1 }, { x0: 310, x1: 470, l: 72, r: 72, dir: 1 },
  ];
  // [lower floor, x]
  const LADDERS = [[0, 560], [0, 250], [1, 120], [1, 400], [2, 520], [2, 210], [3, 490], [3, 270], [4, 350]].map(([f, x]) => ({ f, x }));
  const TOP = 5, HAMMERS = [{ f: 1, x: 500 }, { f: 3, x: 390 }];
  const floorY = (f, x) => { const p = FLOORS[f]; return p.l + (p.r - p.l) * clamp((x - p.x0) / (p.x1 - p.x0), 0, 1); };

  function girder(ctx, p) {
    ctx.beginPath(); ctx.moveTo(p.x0, p.l); ctx.lineTo(p.x1, p.r); ctx.lineTo(p.x1, p.r + 15); ctx.lineTo(p.x0, p.l + 15); ctx.closePath();
    ctx.fillStyle = '#c2476b'; ctx.fill();
    ctx.strokeStyle = '#8a2c49'; ctx.lineWidth = 3; ctx.beginPath();
    const at = x => p.l + (p.r - p.l) * (x - p.x0) / (p.x1 - p.x0);
    for (let x = p.x0, up = false; x < p.x1; x += 14, up = !up) { ctx.moveTo(x, at(x) + (up ? 3 : 13)); ctx.lineTo(Math.min(x + 14, p.x1), at(Math.min(x + 14, p.x1)) + (up ? 13 : 3)); }
    ctx.stroke();
  }
  function ladder(ctx, x, top, bottom) {
    ctx.strokeStyle = '#7fd8ff'; ctx.lineWidth = 4; ctx.beginPath();
    for (const s of [-11, 11]) { ctx.moveTo(x + s, top); ctx.lineTo(x + s, bottom); }
    for (let y = top + 8; y < bottom; y += 13) { ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); }
    ctx.stroke();
  }
  function barrel(ctx, x, y, a, r) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    Draw.circle(ctx, 0, 0, r, '#b8692e'); Draw.circle(ctx, 0, 0, r * 0.72, '#e39a4d');
    ctx.fillStyle = '#7a4019'; ctx.fillRect(-r * 0.72, -r * 0.12, r * 1.44, r * 0.24); ctx.fillRect(-r * 0.12, -r * 0.72, r * 0.24, r * 1.44);
    ctx.restore();
  }
  /// (x, y) is between the feet
  function hero(ctx, x, y, face, step, s, hammer) {
    ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s);
    ctx.fillStyle = '#2f4bbd'; ctx.fillRect(-7 - step * 4, -9, 6, 9); ctx.fillRect(1 + step * 4, -9, 6, 9);
    Draw.box(ctx, -8, -21, 16, 14, 4, '#3ddc84');
    Draw.circle(ctx, 0, -26, 8, '#ffcf9e');
    ctx.beginPath(); ctx.arc(0, -27, 8.6, Math.PI, 0); ctx.fillStyle = C.yellow; ctx.fill(); ctx.fillRect(0, -29, 12, 3);
    Draw.circle(ctx, 4, -24, 1.5, C.ink);
    if (hammer !== undefined) { ctx.translate(6, -15); ctx.rotate(hammer); mallet(ctx, 0, -12); }
    ctx.restore();
  }
  function mallet(ctx, x, y) { ctx.fillStyle = '#c98b55'; ctx.fillRect(x - 2, y - 4, 4, 20); Draw.box(ctx, x - 10, y - 12, 20, 11, 3, '#c7cce0'); }
  function yeti(ctx, x, y, s, arm) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (const d of [-1, 1]) {
      Draw.circle(ctx, d * 15, -6, 9, '#a9c6e8');
      ctx.save(); ctx.translate(d * 24, -38); ctx.rotate(d * (-0.4 - (d > 0 ? arm : 0.2))); Draw.box(ctx, -7, -4, 14, 32, 7, '#cfe2f7'); ctx.restore();
    }
    Draw.box(ctx, -26, -52, 52, 48, 20, '#e4f0fc');
    Draw.box(ctx, -20, -72, 40, 34, 15, '#e4f0fc'); Draw.box(ctx, -14, -62, 28, 21, 9, '#7ea6d6');
    for (const d of [-1, 1]) { Draw.circle(ctx, d * 6, -54, 4, '#fff'); Draw.circle(ctx, d * 6 + 1, -53, 2, C.ink); }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-11, -61); ctx.lineTo(-3, -58); ctx.moveTo(11, -61); ctx.lineTo(3, -58); ctx.moveTo(-5, -45); ctx.lineTo(5, -45); ctx.stroke();
    ctx.restore();
  }
  function kitten(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = C.orange;
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 9, -18); ctx.lineTo(d * 9, -30); ctx.lineTo(d * 1, -23); ctx.fill(); }
    Draw.box(ctx, -7, -13, 14, 13, 5, C.orange); Draw.circle(ctx, 0, -17, 9, C.orange);
    for (const d of [-1, 1]) Draw.circle(ctx, d * 4, -18, 1.7, C.ink);
    Draw.circle(ctx, 0, -14, 1.5, C.pink);
    ctx.restore();
  }

  class Game {
    constructor(env) {
      this.env = env;
      this.score = 0; this.lives = env.byLevel(5, 3, 3); this.stage = 0; this.fx = new Particles();
      this.bg = Draw.layer(640, 640, ctx => {
        Draw.bg(ctx, '#1b1636');
        LADDERS.forEach(l => ladder(ctx, l.x, floorY(l.f + 1, l.x), floorY(l.f, l.x)));
        FLOORS.forEach(p => girder(ctx, p));
      });
      this.load();
    }
    show() { this.env.hud({ Score: this.score, Lives: this.lives, Stage: this.stage + 1 }); }
    load() { this.time = 0; this.hammers = HAMMERS.map(h => Object.assign({}, h)); this.reached = 0; this.place(); }
    place() {
      this.p = { x: 60, f: 0, y: 610, vy: 0, mode: 'walk', face: 1, step: 0 };
      this.barrels = []; this.next = 0.6; this.throwing = 0; this.hammer = 0; this.stop = null; this.show();
    }
    key(k, dir, repeat) { if (k === 'space' && !repeat) this.jump(); }
    gesture(type) { if (type === 'tap' || type === 'double') this.jump(); }
    jump() {
      const p = this.p;
      if (this.stop || p.mode !== 'walk') return;
      p.mode = 'jump'; p.vy = -335; Sound.tone(300, 0.18, { to: 620 });
    }
    update(dt) {
      this.fx.update(dt); this.time += dt; this.throwing -= dt;
      if (this.pop && (this.pop.t -= dt) <= 0) this.pop = null;
      if (this.stop) {
        if ((this.stop.t -= dt) > 0) return;
        if (this.stop.won) { this.stage++; this.load(); }
        else if (this.lives <= 0) this.env.over({ score: this.score });
        else this.place();
        return;
      }
      this.movePlayer(dt);
      this.moveBarrels(dt);
    }
    movePlayer(dt) {
      const p = this.p, e = this.env, held = d => e.held(d);
      const dx = (held('right') ? 1 : 0) - (held('left') ? 1 : 0), dy = (held('down') ? 1 : 0) - (held('up') ? 1 : 0);
      this.hammer -= dt;
      if (p.mode === 'climb') {
        const l = p.ladder, top = floorY(l.f + 1, l.x), bottom = floorY(l.f, l.x);
        p.y += dy * 105 * dt; p.step += Math.abs(dy) * dt * 9;
        if (p.y <= top) { p.y = top; this.stand(l.f + 1); } else if (p.y >= bottom) { p.y = bottom; this.stand(l.f); }
        return;
      }
      const f = FLOORS[p.f];
      p.x = clamp(p.x + dx * 135 * dt, f.x0 + 9, f.x1 - 9);
      if (p.f === 4) p.x = Math.max(p.x, 122);   // the yeti is in the way
      if (dx) { p.face = dx; p.step += dt * 12; }
      if (p.mode === 'jump') {
        p.vy += 900 * dt; p.y += p.vy * dt;
        const ground = floorY(p.f, p.x);
        if (p.vy > 0 && p.y >= ground) { p.y = ground; p.mode = 'walk'; }
      } else {
        p.y = floorY(p.f, p.x);
        if (dy && this.hammer <= 0) {
          const l = LADDERS.find(q => Math.abs(q.x - p.x) < 17 && q.f === (dy < 0 ? p.f : p.f - 1));
          if (l) { p.mode = 'climb'; p.ladder = l; p.x = l.x; }
        }
        if (p.f === TOP) this.win();
      }
      const got = this.hammers.findIndex(h => h.f === p.f && Math.abs(h.x - p.x) < 20 && p.mode !== 'climb');
      if (got >= 0) { this.hammers.splice(got, 1); this.hammer = 8; Sound.good(); }
    }
    stand(f) {
      this.p.mode = 'walk'; this.p.f = f;
      if (f > this.reached) { this.reached = f; this.score += 50; Sound.blip(); this.show(); }
    }
    add(points, x, y) { this.score += points; this.pop = { text: points, x, y, t: 0.8 }; this.show(); }
    win() {
      this.add(500 + Math.max(0, 60 - Math.floor(this.time)) * 10, 390, 60);
      this.fx.burst(430, 50, C.pink, 40); this.barrels = []; this.stop = { won: true, t: 1.6 }; Sound.win();
    }
    moveBarrels(dt) {
      const e = this.env, p = this.p, faster = 1 + Math.min(this.stage, 6) * 0.08, v = e.byLevel(105, 140, 170) * faster;
      if ((this.next -= dt) <= 0) {
        this.barrels.push({ x: 118, y: floorY(4, 118), f: 4, a: 0, vy: 0, mode: 'roll' });
        this.next = e.byLevel(3.6, 2.6, 1.9) * rand(0.75, 1.3) / faster; this.throwing = 0.35; Sound.tick();
      }
      for (const b of this.barrels) {
        const floor = FLOORS[b.f];
        if (b.mode === 'roll') {
          const was = b.x;
          b.x += floor.dir * v * dt; b.a += floor.dir * v * dt / 13; b.y = floorY(b.f, b.x);
          if (b.f > 0 && (b.x > floor.x1 + 8 || b.x < floor.x0 - 8)) { b.mode = 'fall'; b.f--; b.vy = 0; }
          else if (b.f > 0) {
            const l = LADDERS.find(q => q.f === b.f - 1 && (q.x - was) * (q.x - b.x) <= 0 && q.x !== was);
            if (l && Math.random() < e.byLevel(0, 0.12, 0.25)) { b.mode = 'ladder'; b.x = l.x; b.f--; }
          }
        } else {
          b.vy = b.mode === 'fall' ? b.vy + 900 * dt : 120; b.y += b.vy * dt; b.a += dt * 4;
          const ground = floorY(b.f, b.x);
          if (b.y >= ground) { b.y = ground; b.mode = 'roll'; }
        }
        const dx = Math.abs(b.x - p.x), dy = (b.y - 13) - (p.y - 15);
        if (this.hammer > 0 && dx < 40 && Math.abs(dy) < 30) { b.gone = true; this.add(200, b.x, b.y - 30); this.fx.burst(b.x, b.y - 13, C.orange, 16); Sound.boom(); }
        else if (dx < 18 && Math.abs(dy) < 23) { this.die(); return; }
        else if (p.mode === 'jump' && !b.jumped && dx < 12 && dy > 0 && dy < 75) { b.jumped = true; this.add(100, p.x, p.y - 45); Sound.blip(); }
      }
      this.barrels = this.barrels.filter(b => !b.gone && b.x < 665 && b.x > -25);
    }
    die() {
      this.lives--; this.show(); this.fx.burst(this.p.x, this.p.y - 15, C.yellow, 30); this.stop = { won: false, t: 1.1 };
      if (this.lives > 0) Sound.bad();
    }
    draw(ctx) {
      ctx.drawImage(this.bg, 0, 0, 640, 640);
      yeti(ctx, 62, 152, 1, this.throwing > 0 ? 1.5 : 0.2);
      const won = this.stop && this.stop.won;
      kitten(ctx, 435, 72 - (won ? Math.abs(Math.sin(this.stop.t * 9)) * 12 : 0), 1);
      if (won) Draw.text(ctx, '♥', 410, 30, 34, C.pink);
      for (const h of this.hammers) mallet(ctx, h.x, floorY(h.f, h.x) - 28);
      for (const b of this.barrels) barrel(ctx, b.x, b.y - 13, b.a, 13);
      const p = this.p, swing = this.hammer > 0 && (this.hammer > 1.5 || this.hammer % 0.3 > 0.1) ? (Math.sin(this.time * 18) > 0 ? 1.4 : 0) : undefined;
      if (!this.stop || won) hero(ctx, p.x, p.y, p.face, Math.sin(p.step), 1, swing);
      if (this.pop) Draw.text(ctx, this.pop.text, this.pop.x, this.pop.y - (0.8 - this.pop.t) * 25, 19, C.cream);
      this.fx.draw(ctx);
    }
  }

  Arcade.register({
    id: 'climb', music: 'playful', name: 'Barrel Climb', color: '#ffb38a', action: true, record: 'high',
    goal: 'Climb to the top and rescue the kitten from the grumpy yeti!',
    keys: () => [['← →', 'walk'], ['↑ ↓', 'climb ladders'], ['Space', 'jump over barrels'], ['Hammer', 'smash them for 8 seconds']],
    touch: () => [['Arrows', 'walk and climb'], ['Jump', 'or tap the game to jump'], ['Hammer', 'smash barrels for 8 seconds']],
    pads: ['cross', [['space', 'Jump', 'tall']]],
    view: () => [0, 0, 640, 640],
    saves: { at: g => g.stage, get: g => keep(g, 'stage score lives'), set(g, d) { Object.assign(g, d); g.load(); }, label: d => 'Stage ' + (d.stage + 1) },
    notes: ['Slow barrels and 5 lives.', 'Barrels can come down ladders. 3 lives.', 'Fast barrels, and lots of them.'],
    create: env => new Game(env),
    parts: { FLOORS, LADDERS },
    icon(ctx) {
      ctx.fillStyle = '#1b1636'; ctx.fillRect(0, 0, 320, 200);
      ladder(ctx, 268, 88, 176);
      girder(ctx, { x0: -5, x1: 325, l: 84, r: 92 }); girder(ctx, { x0: -5, x1: 325, l: 180, r: 172 });
      yeti(ctx, 56, 86, 1.05, 1.2); barrel(ctx, 138, 66, 0.5, 21); kitten(ctx, 268, 90, 1.7);
      hero(ctx, 92, 158, 1, 1, 1.75); barrel(ctx, 196, 154, 1, 21);
    },
  });
})();
