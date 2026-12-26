'use strict';
(() => {
  // Tracks are made of blocks of squares: F is flat, X and Y are ramps along that axis.
  // [kind, x, y, width, length, height, (height at the far end)]
  const TRACKS = [
    { name: 'Practice', start: [2.5, 2.5], goal: [20.5, 10.5], hue: 205, time: 40, parts: [['F', 0, 0, 5, 5, 8], ['X', 5, 1, 3, 3, 8, 6], ['F', 8, 0, 5, 5, 6], ['Y', 9, 5, 3, 3, 6, 4], ['F', 8, 8, 6, 5, 4], ['X', 14, 9, 4, 3, 4, 2], ['F', 18, 8, 5, 5, 2]] },
    { name: 'Beginner', start: [2.5, 2.5], goal: [10, 23], hue: 145, time: 45, balls: [[21, 23]], parts: [['F', 0, 0, 5, 5, 10], ['X', 5, 1, 4, 3, 10, 7], ['F', 9, 0, 4, 6, 7], ['F', 10, 6, 2, 5, 7], ['F', 9, 11, 5, 4, 7], ['X', 14, 12, 3, 2, 7, 8.5], ['F', 17, 10, 5, 6, 8.5], ['Y', 18, 16, 3, 5, 8.5, 4], ['F', 16, 21, 7, 4, 4], ['F', 13, 22, 3, 2, 4], ['F', 8, 20, 5, 6, 2]] },
    { name: 'Canyon', start: [3, 3], goal: [12, 20.5], hue: 25, time: 50, slime: [[15, 12, 2]], balls: [[25.5, 13]], parts: [['F', 0, 0, 6, 6, 12], ['Y', 2, 6, 2, 5, 12, 9], ['F', 0, 11, 7, 3, 9], ['F', 7, 11, 5, 2, 9], ['F', 12, 9, 6, 6, 9], ['X', 18, 10, 4, 3, 9, 5], ['F', 22, 9, 5, 6, 5], ['Y', 23, 15, 2, 4, 5, 6.5], ['F', 21, 19, 6, 3, 6.5], ['X', 16, 19, 5, 3, 3, 6.5], ['F', 10, 18, 6, 5, 3]] },
    { name: 'Sky High', start: [2.5, 2.5], goal: [13, 29], hue: 265, time: 55, slime: [[23.5, 10.5, 1.6]], balls: [[11, 11.5]], parts: [['F', 0, 0, 5, 5, 16], ['F', 5, 1, 5, 2, 16], ['F', 10, 0, 4, 4, 13.5], ['Y', 11, 4, 2, 4, 13.5, 11], ['F', 9, 8, 6, 5, 11], ['F', 15, 10, 6, 1, 11], ['F', 21, 8, 5, 5, 11], ['Y', 22, 13, 3, 3, 11, 12.5], ['F', 21, 16, 5, 4, 12.5], ['X', 15, 17, 6, 2, 8, 12.5], ['F', 10, 15, 5, 6, 8], ['Y', 11, 21, 2, 5, 8, 5], ['F', 9, 26, 7, 5, 5]] },
    { name: 'Madness', start: [2.5, 2.5], goal: [17, 34], hue: 340, time: 65, slime: [[13, 12.5, 1.7], [17, 23, 2]], balls: [[14.5, 1.5], [27.5, 24.5], [30.5, 22.5]], parts: [['F', 0, 0, 5, 5, 20], ['X', 5, 1, 6, 3, 20, 15], ['F', 11, 0, 5, 5, 15], ['F', 12, 5, 1, 5, 15], ['F', 10, 10, 6, 5, 15], ['X', 16, 11, 3, 3, 15, 17], ['F', 19, 10, 4, 5, 17], ['F', 23, 11, 4, 2, 17], ['F', 27, 9, 5, 6, 14], ['Y', 28, 15, 3, 6, 14, 8], ['F', 26, 21, 6, 5, 8], ['X', 20, 22, 6, 2, 6, 8], ['F', 14, 20, 6, 6, 6], ['F', 15, 26, 1, 5, 6], ['F', 13, 31, 7, 6, 6]] },
  ];
  const TW = 62, TH = 31, ZH = 15, R = 0.3;
  const iso = (x, y, z) => [(x - y) * TW / 2, (x + y) * TH / 2 - z * ZH];

  class Track {
    constructor(t) {
      this.cells = new Map();
      for (const [kind, x0, y0, w, l, a, b] of t.parts) for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + l; y++) {
        const at = (px, py) => (kind === 'F' ? a : a + (b - a) * (kind === 'X' ? (px - x0) / w : (py - y0) / l));
        this.cells.set(x + ',' + y, { x, y, flat: kind === 'F', z: [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)] });
      }
      this.list = [...this.cells.values()].sort((p, q) => p.x + p.y - q.x - q.y);
    }
    cell(x, y) { return this.cells.get(Math.floor(x) + ',' + Math.floor(y)); }
    /// Height of a cell at a point, which may be on its edge
    height(c, x, y) { const u = clamp(x - c.x, 0, 1), v = clamp(y - c.y, 0, 1), [a, b, d, e] = c.z; return (a * (1 - u) + b * u) * (1 - v) + (e * (1 - u) + d * u) * v; }
    slope(c) { const [a, b, , e] = c.z; return [b - a, e - a]; }
  }

  function ball(ctx, x, y, r, color, spin) {
    Draw.circle(ctx, x, y, r, color); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = r * 0.3; ctx.beginPath(); ctx.ellipse(x, y, r * Math.abs(Math.sin(spin)) + 0.1, r, 0.6, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    Draw.circle(ctx, x - r * 0.35, y - r * 0.4, r * 0.24, '#fff');
  }
  function cellFace(ctx, track, c, hue, goal, rails) {
    const [a, b, d, e] = [iso(c.x, c.y, c.z[0]), iso(c.x + 1, c.y, c.z[1]), iso(c.x + 1, c.y + 1, c.z[2]), iso(c.x, c.y + 1, c.z[3])];
    const poly = (color, ...p) => { ctx.fillStyle = color; ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.fill(); };
    // Side walls facing the viewer, down to the neighbour or fading away
    const side = (n, za, zb, pa, pb, light) => {
      const lo = n ? [za(n), zb(n)] : [-Infinity, -Infinity], fall = i => (n ? 0 : 74);
      const da = n ? Math.max(0, pa[2] - lo[0]) * ZH : fall(), db = n ? Math.max(0, pb[2] - lo[1]) * ZH : fall();
      if (da > 0.5 || db > 0.5) poly('hsl(' + hue + ',38%,' + light + '%)', pa, pb, [pb[0], pb[1] + db], [pa[0], pa[1] + da]);
    };
    const B = [...b, c.z[1]], D = [...d, c.z[2]], E = [...e, c.z[3]], right = track.cells.get((c.x + 1) + ',' + c.y), down = track.cells.get(c.x + ',' + (c.y + 1));
    side(right, n => n.z[0], n => n.z[3], B, D, 26); side(down, n => n.z[0], n => n.z[1], E, D, 36);
    const [sx, sy] = track.slope(c), dark = (c.x + c.y) % 2, light = 66 + dark * 7 - sx * 9 + sy * 7;
    poly(goal ? (dark ? '#fff' : '#171a2b') : 'hsl(' + hue + ',52%,' + light + '%)', a, b, d, e);
    if (!c.flat && dark) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; const m = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], q = iso(c.x + 0.5 - Math.sign(sx) * 0.3, c.y + 0.5 - Math.sign(sy) * 0.3, (c.z[0] + c.z[2]) / 2 - (Math.abs(sx) + Math.abs(sy)) * 0.3); ctx.beginPath(); ctx.moveTo(m[0], m[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
    if (rails) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; for (const [n, p, q] of [[right, b, d], [down, e, d], [track.cells.get((c.x - 1) + ',' + c.y), a, e], [track.cells.get(c.x + ',' + (c.y - 1)), a, b]]) if (!n) { ctx.beginPath(); ctx.moveTo(p[0], p[1] - 3); ctx.lineTo(q[0], q[1] - 3); ctx.stroke(); } }
  }

  class Game {
    constructor(env) { this.env = env; [this.h, this.cy] = env.tall ? [760, 400] : [600, 320]; this.score = 0; this.at = 0; this.left = 0; this.time = 0; this.fx = new Particles(); this.rails = env.level === 0; this.load(); }
    show() { this.env.hud({ Score: this.score, Track: this.at + 1, Time: Math.max(0, Math.ceil(this.left)) }); }
    load() {
      const t = this.t = TRACKS[this.at]; this.track = new Track(t);
      this.left += Math.round(t.time * this.env.byLevel(1.6, 1.15, 0.85)); this.safe = t.start; this.done = null; this.banner = 2;
      this.foes = (t.balls || []).map(([x, y]) => ({ x, y, x0: x, y0: y, vx: 0, vy: 0 }));
      this.slimes = (t.slime || []).map(([x, y, r]) => ({ cx: x, cy: y, r, a: 0, x, y }));
      this.place(); this.cam = null; this.show();
    }
    place() { const [x, y] = this.safe, c = this.track.cell(x, y); this.m = { x, y, z: this.track.height(c, x, y), vx: 0, vy: 0, vz: 0, air: false, from: 0, spin: 0, safe: 2 }; this.out = null; this.foes.forEach(f => Object.assign(f, { x: f.x0, y: f.y0, vx: 0, vy: 0, gone: false })); }
    key() {}
    pointer(type, x, y) { if (type === 'down') this.pull = [x, y]; else if (type === 'move' && this.pull) this.pull = [x, y]; else if (type === 'up' || type === 'cancel') this.pull = null; }
    /// Moves a ball over the track, bouncing off anything higher. Returns false once it is over the edge.
    roll(b, dt) {
      const T = this.track;
      for (const [axis, v] of [['x', 'vx'], ['y', 'vy']]) {
        const d = b[v] * dt, next = { x: b.x, y: b.y }; next[axis] += d;
        const probe = { x: next.x, y: next.y }; probe[axis] += Math.sign(d) * R;
        const wall = T.cell(probe.x, probe.y), hits = wall ? T.height(wall, probe.x, probe.y) > b.z + 0.45 : this.rails && !b.foe;
        if (hits) { if (Math.abs(b[v]) > 2 && b === this.m) Sound.tone(160, 0.05); b[v] *= -0.45; } else b[axis] = next[axis];
      }
      const c = T.cell(b.x, b.y), ground = c ? T.height(c, b.x, b.y) : -Infinity;
      if (!b.air) {
        if (ground < b.z - 0.4) { b.air = true; b.from = b.z; b.vz = 0; } else b.z = ground;
      } else {
        b.vz -= 22 * dt; b.z += b.vz * dt;
        if (b.z <= ground && b.z > ground - 1.5) { b.z = ground; b.air = false; if (b === this.m) { if (b.from - ground > 3.6) return this.lose('Too high!'), true; Sound.tone(120, 0.08); } }
      }
      return b.z > (c ? ground : b.from) - 9;
    }
    lose(why) { if (this.out) return; this.out = { t: 1.1, why }; this.pull = null; Sound.bad(); if (why !== 'Whoops!') { const [x, y] = this.screen(this.m); this.fx.burst(x, y - 10, '#7fd8ff', 30); } }
    screen(b) { const [x, y] = iso(b.x, b.y, b.z); return [x - this.cam[0] + 480, y - this.cam[1] + this.cy]; }
    update(dt) {
      this.time += dt; this.banner -= dt; this.fx.update(dt);
      const m = this.m, T = this.track, e = this.env, aim = iso(m.x, m.y, m.z);
      if (!this.cam) this.cam = aim; this.cam = [this.cam[0] + (aim[0] - this.cam[0]) * Math.min(1, dt * 6), this.cam[1] + (aim[1] - this.cam[1]) * Math.min(1, dt * 6)];
      if (this.done !== null) {
        if ((this.done -= dt) > 0) return;
        if (this.at + 1 < TRACKS.length) { this.at++; this.load(); } else e.over({ score: this.score, win: true, title: 'Marble master!', text: 'You finished every track with ' + Math.ceil(this.left) + ' seconds left.' });
        return;
      }
      const sec = Math.ceil(this.left); this.left -= dt;
      if (Math.ceil(this.left) !== sec) { this.show(); if (sec <= 10) Sound.tick(); }
      if (this.left <= 0) { e.over({ score: this.score, title: 'Time’s up!', text: 'You got to track ' + (this.at + 1) + ', ' + this.t.name + '.' }); return; }
      if (this.out) { if ((this.out.t -= dt) <= 0) this.place(); return; }
      // Arrow keys push the way they point on the screen
      let ax = (e.held('right') ? 1 : 0) - (e.held('left') ? 1 : 0), ay = (e.held('down') ? 1 : 0) - (e.held('up') ? 1 : 0);
      if (this.pull) { const [sx, sy] = this.screen(m), dx = this.pull[0] - sx, dy = (this.pull[1] - sy) * 2, far = Math.hypot(dx, dy); if (far > 12) { ax = dx / Math.max(far, 90); ay = dy / Math.max(far, 90); } }
      const push = e.byLevel(9, 11, 12), n = Math.max(1, Math.hypot(ax, ay)), c = T.cell(m.x, m.y);
      if (!m.air) {
        m.vx += (ax + ay) / n * push * 0.75 * dt; m.vy += (ay - ax) / n * push * 0.75 * dt;
        if (c) { const [sx, sy] = T.slope(c); m.vx -= sx * 9 * dt; m.vy -= sy * 9 * dt; }
        const drag = Math.exp(-dt * (ax || ay ? 1.2 : 1.9)); m.vx *= drag; m.vy *= drag;
      }
      const v = Math.hypot(m.vx, m.vy), top = 9; if (v > top) { m.vx *= top / v; m.vy *= top / v; } m.spin += v * dt * 3; m.safe -= dt;
      if (!this.roll(m, dt)) { this.lose('Whoops!'); return; }
      if (this.out) return;
      if (!m.air && c && c.flat && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([x, y]) => T.cell(m.x + x, m.y + y))) this.safe = [c.x + 0.5, c.y + 0.5];
      for (const f of this.foes) {
        if (f.gone) continue; f.foe = true;
        const dx = m.x - f.x, dy = m.y - f.y, d = Math.hypot(dx, dy) || 1, near = d < 5.5 && Math.abs(m.z - f.z) < 1, home = Math.hypot(f.x0 - f.x, f.y0 - f.y) || 1, k = e.byLevel(2.5, 4, 5.5);
        if (f.z === undefined) f.z = T.height(T.cell(f.x, f.y), f.x, f.y);
        f.vx += (near ? dx / d : (f.x0 - f.x) / Math.max(home, 1)) * k * dt; f.vy += (near ? dy / d : (f.y0 - f.y) / Math.max(home, 1)) * k * dt; f.vx *= Math.exp(-dt * 1.2); f.vy *= Math.exp(-dt * 1.2);
        if (!this.roll(f, dt)) { f.gone = true; this.score += 250; this.show(); Sound.good(); }
        if (d < R * 2 && Math.abs(m.z - f.z) < 0.6) {   // bump: swap speeds along the line between them
          const nx = dx / d, ny = dy / d, rel = (f.vx - m.vx) * nx + (f.vy - m.vy) * ny;
          if (rel > 0) { m.vx += nx * rel * 1.1; m.vy += ny * rel * 1.1; f.vx -= nx * rel; f.vy -= ny * rel; Sound.tone(240, 0.06); }
        }
      }
      for (const s of this.slimes) { s.a += dt * e.byLevel(0.7, 1, 1.4); s.x = s.cx + Math.cos(s.a) * s.r; s.y = s.cy + Math.sin(s.a) * s.r; if (!m.air && m.safe <= 0 && Math.hypot(s.x - m.x, s.y - m.y) < 0.55) { this.lose('Slimed!'); return; } }
      if (!m.air && Math.hypot(m.x - this.t.goal[0], m.y - this.t.goal[1]) < 1.05) { this.done = 1.6; this.score += 1000 + Math.ceil(this.left) * 10; this.show(); Sound.win(); const [x, y] = this.screen(m); this.fx.burst(x, y - 10, C.yellow, 40); }
    }
    draw(ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, this.h); g.addColorStop(0, 'hsl(' + this.t.hue + ',45%,16%)'); g.addColorStop(1, '#0c0e1c'); ctx.fillStyle = g; ctx.fillRect(0, 0, 960, this.h);
      if (!this.cam) this.cam = iso(this.m.x, this.m.y, this.m.z);
      const m = this.m, T = this.track, goal = c => Math.abs(c.x + 0.5 - this.t.goal[0]) < 1.1 && Math.abs(c.y + 0.5 - this.t.goal[1]) < 1.1;
      ctx.save(); ctx.translate(480 - this.cam[0], this.cy - this.cam[1]);
      const things = [...this.slimes.map(s => ({ s, x: s.x, y: s.y, z: T.height(T.cell(s.x, s.y), s.x, s.y) })), ...this.foes.filter(f => !f.gone && f.z !== undefined).map(f => ({ f, x: f.x, y: f.y, z: f.z }))];
      if (!this.out || this.out.why === 'Whoops!') things.push({ me: true, x: m.x, y: m.y, z: m.z });
      const thing = o => {
        const [x, y] = iso(o.x, o.y, o.z), c = T.cell(o.x, o.y);
        if (o.s) { const w = Math.sin(this.time * 6) * 4; ctx.beginPath(); ctx.ellipse(x, y, 25 + w, 13 - w / 2, 0, 0, Math.PI * 2); ctx.fillStyle = '#58e05e'; ctx.fill(); for (const d of [-7, 7]) { Draw.circle(ctx, x + d, y - 7, 5, '#fff'); Draw.circle(ctx, x + d, y - 6, 2.4, C.ink); } return; }
        if (c) { const [sx, sy] = iso(o.x, o.y, Math.min(o.z, T.height(c, o.x, o.y))); ctx.beginPath(); ctx.ellipse(sx, sy, 14, 7, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); }
        if (o.me && m.safe > 0 && this.time % 0.2 < 0.07) return; ball(ctx, x, y - 13, 14, o.me ? '#2f7bff' : '#15172a', o.me ? m.spin : this.time);
      };
      // Back to front. A thing goes in front of the low squares next to it, but behind high ones.
      const wait = things.map(o => ({ o, d: Math.floor(o.x) + Math.floor(o.y), late: [] })), show = c => cellFace(ctx, T, c, this.t.hue, goal(c), this.rails);
      const flush = w => { thing(w.o); w.late.forEach(show); w.sent = true; };
      for (const c of T.list) {
        const [cx, cy] = iso(c.x, c.y, c.z[0]); const off = Math.abs(cx - this.cam[0]) > 580 || Math.abs(cy - this.cam[1]) > 520, d = c.x + c.y;
        for (const w of wait) if (!w.sent && d > w.d + 2) flush(w);
        if (off) continue;
        const w = wait.find(q => !q.sent && d > q.d && Math.abs(c.x - q.o.x) < 2.5 && Math.abs(c.y - q.o.y) < 2.5 && Math.max(...c.z) > q.o.z + 0.4);
        if (w) w.late.push(c); else show(c);
      }
      for (const w of wait) if (!w.sent) flush(w);
      const [gx, gy] = iso(this.t.goal[0], this.t.goal[1], T.height(T.cell(...this.t.goal), ...this.t.goal)); ctx.fillStyle = '#e8ecf8'; ctx.fillRect(gx - 2, gy - 72, 5, 72); ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(gx + 3, gy - 72); ctx.lineTo(gx + 40, gy - 58 + Math.sin(this.time * 5) * 3); ctx.lineTo(gx + 3, gy - 44); ctx.fill();
      ctx.restore(); this.fx.draw(ctx);
      Draw.text(ctx, Math.max(0, Math.ceil(this.left)), 480, 48, 54, this.left < 10 ? C.red : C.yellow);
      const say = this.out ? this.out.why : this.done !== null ? 'Goal!' : this.banner > 0 ? 'Track ' + (this.at + 1) + ': ' + this.t.name : '';
      if (say) { Draw.box(ctx, 270, 100, 420, 74, 22, 'rgba(15,17,32,.85)'); Draw.text(ctx, say, 480, 139, 36, C.cream); }
    }
  }
  Arcade.register({
    id: 'marble', music: 'playful', name: 'Marble Run', color: '#8fb8ff', action: true, record: 'high',
    goal: 'Roll the marble to the flag before time runs out. Do not fall off!',
    keys: () => [['Arrow keys', 'roll that way on the screen'], ['Mouse', 'or hold the button to pull the marble'], ['Watch out', 'black marbles push, green slime melts you'], ['Time', 'left over carries to the next track']],
    touch: () => [['Hold', 'a finger where you want to roll'], ['Watch out', 'black marbles push, green slime melts you'], ['Time', 'left over carries to the next track']],
    saves: { at: g => g.at, get: g => keep(g, 'at score left'), set(g, d) { g.at = d.at; g.score = d.score; g.load(); g.left = d.left; g.show(); }, label: d => 'Track ' + (d.at + 1) },
    notes: ['Rails stop you falling off, and lots of time.', 'No rails.', 'No rails, less time and meaner marbles.'],
    view: env => (env.tall ? [210, 0, 540, 760] : null), create: env => new Game(env), parts: { TRACKS },
    icon(ctx) {
      ctx.fillStyle = '#1b2350'; ctx.fillRect(0, 0, 320, 200); const t = new Track({ parts: [['F', 0, 0, 3, 3, 3], ['X', 3, 0, 2, 3, 3, 1.6], ['F', 5, 0, 3, 3, 1.6], ['F', 0, 3, 3, 1, 3]] });
      ctx.save(); ctx.translate(95, 95); t.list.forEach(c => cellFace(ctx, t, c, 205, false, false)); const [x, y] = iso(1.9, 1.6, 3); ctx.restore(); ball(ctx, 95 + x, 95 + y - 24, 27, '#2f7bff', 1.1);
    },
  });
})();
