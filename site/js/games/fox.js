'use strict';
(() => {
  const T = 40, ROWS = 15, HW = 26, HH = 36;
  // Pieces of level, 16 tiles wide. The last row is the ground; the rows above sit on top of it.
  // # ground  = brick  ? coin block  ! power block  * star block  o coin  - thin platform  P pipe
  // x spikes  j spring  e walker  s spiky (do not stomp)  h hopper  b boss  C checkpoint  F flag
  const PIECES = {
    start: ['................', '################'],
    coins: ['....=?=!=.......', '................', '................', '..........e.....', '################'],
    gap: ['......oooo......', '................', '................', '..o..........e..', '#######..#######'],
    pipes: ['.....oo.....oo..', '................', '.....PP.....PP..', '.....PP..e..PP..', '################'],
    stairs: ['.......oo.......', '................', '.......##.......', '.....#####......', '...########..e..', '################'],
    bridge: ['................', '...oo...oo......', '................', '..----.----.....', '................', '##............##'],
    high: ['......ooo.......', '.....=!=?=......', '................', '................', '................', '.===.......===..', '................', '................', '.....e...e......', '################'],
    spikes: ['....oo.....oo...', '................', '................', '....xx.....xx...', '################'],
    spring: ['....ooooooo.....', '....-------.....', '................', '................', '................', '................', '................', '................', '.j......e...e...', '################'],
    star: ['....*...........', '................', '................', '......e.e.e..e..', '################'],
    spiky: ['..?=?.....=!=...', '................', '................', '.......s......s.', '################'],
    islands: ['.....oo....oo...', '................', '................', '.......e........', '####..#####..###'],
    hoppers: ['......===.......', '................', '................', '....h......h....', '################'],
    hills: ['................', '.....oo...oo....', '....###..####...', '..e.###..####.e.', '################'],
    sky: ['.......ooo......', '................', '......-----.....', '................', '................', '.---........---.', '................', '................', '................', '#..............#'],
    check: ['................', '................', '.......C........', '################'],
    boss: ['..---......---..', '................', '................', '..........b.....', '################'],
    finish: ['................', '......#.........', '.....##.........', '....###....F....', '################'],
  };
  const LEVELS = [
    { name: 'Green Hills', sky: '#8fd9f7', hill: '#7cd08a', top: '#58c95e', dirt: '#b5713c', list: 'start coins gap pipes hills check stairs star gap high islands finish' },
    { name: 'Sunny Beach', sky: '#ffd9a0', hill: '#6cc5e8', top: '#ffe9a8', dirt: '#d9a55a', list: 'start pipes bridge coins hoppers islands check spring gap spikes stairs finish' },
    { name: 'Moon Woods', sky: '#1f2550', hill: '#2d3a72', top: '#3fae8f', dirt: '#5b4a78', list: 'start hills hoppers bridge spiky high check sky coins islands star pipes finish' },
    { name: 'Snow Peaks', sky: '#bfe3ff', hill: '#94bfe6', top: '#ffffff', dirt: '#7f9cc4', list: 'start stairs spikes sky hoppers spring check bridge spiky islands high gap pipes finish' },
    { name: 'Crystal Cave', sky: '#2a1a40', hill: '#472c68', top: '#c07cff', dirt: '#5a3b80', list: 'start spiky spikes islands high bridge hoppers check sky star spiky gap spring stairs finish' },
    { name: 'King Croc’s Castle', sky: '#3a1b22', hill: '#57262f', top: '#ff8a5c', dirt: '#6b3a45', list: 'start hoppers bridge spikes spiky sky coins islands check boss finish' },
  ];
  const SOLID = '#=?!*Pu';   // u is a used block

  function build(list) {
    const rows = Array.from({ length: ROWS }, () => '');
    for (const name of list.split(' ')) {
      const p = PIECES[name], at = ROWS - 1 - p.length;
      for (let r = 0; r < ROWS; r++) rows[r] += r === ROWS - 1 ? p[p.length - 1] : p[r - at] || '................';
    }
    return rows.map(r => [...r]);
  }

  // ---- Pictures
  function fox(ctx, x, y, face, step, s, glow) {   // (x, y) is between the feet
    ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s);
    const fur = glow || '#ff8a3c';
    ctx.save(); ctx.translate(-10, -12); ctx.rotate(-0.5 + step * 0.15); ctx.beginPath(); ctx.ellipse(-8, -2, 12, 6, 0, 0, Math.PI * 2); ctx.fillStyle = fur; ctx.fill(); Draw.circle(ctx, -17, -2, 5, '#fff'); ctx.restore();
    ctx.fillStyle = '#5b3425'; ctx.fillRect(-8 - step * 4, -7, 6, 7); ctx.fillRect(2 + step * 4, -7, 6, 7);
    Draw.box(ctx, -10, -20, 20, 15, 6, '#3b7dff');
    ctx.fillStyle = fur; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 11 + 2, -28); ctx.lineTo(d * 9 + 2, -41); ctx.lineTo(d * 2 + 2, -33); ctx.fill(); }
    Draw.box(ctx, -10, -36, 24, 19, 8, fur); Draw.box(ctx, 3, -26, 15, 9, 4, '#fff'); Draw.circle(ctx, 17, -24, 2.6, C.ink); Draw.circle(ctx, 7, -29, 2.3, C.ink);
    ctx.restore();
  }
  function walker(ctx, x, y, face, step, flat) {   // a grumpy mushroom-like blob
    ctx.save(); ctx.translate(x, y); ctx.scale(face, flat ? 0.35 : 1);
    ctx.fillStyle = C.ink; ctx.fillRect(-11 - step * 3, -5, 8, 5); ctx.fillRect(3 + step * 3, -5, 8, 5);
    Draw.box(ctx, -10, -15, 20, 12, 5, '#f3d6b0'); Draw.box(ctx, -17, -31, 34, 19, 9, '#a7467c');
    for (const d of [-6, 5]) { Draw.circle(ctx, d, -16, 4.5, '#fff'); Draw.circle(ctx, d + 1.5, -15, 2.2, C.ink); }
    ctx.restore();
  }
  function spiky(ctx, x, y) {
    ctx.fillStyle = '#d3203a'; for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - 0.3) * 13, y - 8 + Math.sin(a - 0.3) * 13); ctx.lineTo(x + Math.cos(a) * 27, y - 8 + Math.sin(a) * 27); ctx.lineTo(x + Math.cos(a + 0.3) * 13, y - 8 + Math.sin(a + 0.3) * 13); ctx.fill(); }
    Draw.box(ctx, x - 16, y - 23, 32, 21, 10, '#ff5d5d'); for (const d of [-6, 6]) { Draw.circle(ctx, x + d, y - 11, 4, '#fff'); Draw.circle(ctx, x + d, y - 10, 2, C.ink); }
  }
  function hopper(ctx, x, y, up) {
    Draw.box(ctx, x - 16, y - 8, 12, 8, 3, '#2a9d5c'); Draw.box(ctx, x + 4, y - 8, 12, 8, 3, '#2a9d5c'); Draw.box(ctx, x - 15, y - (up ? 31 : 26), 30, up ? 28 : 22, 11, '#45c97a');
    for (const d of [-8, 8]) { Draw.circle(ctx, x + d, y - (up ? 32 : 27), 6, '#fff'); Draw.circle(ctx, x + d, y - (up ? 32 : 27), 2.8, C.ink); }
  }
  function boss(ctx, x, y, face, step, hurt) {
    ctx.save(); ctx.translate(x, y); ctx.scale(face * 1.5, 1.5); const c = hurt ? '#fff' : '#3f9e5a';
    ctx.fillStyle = '#2c7541'; ctx.fillRect(-18 - step * 3, -9, 13, 9); ctx.fillRect(4 + step * 3, -9, 13, 9);
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-18, -8); ctx.lineTo(-38, -4); ctx.lineTo(-18, -26); ctx.fill();
    Draw.box(ctx, -22, -38, 40, 33, 12, c); Draw.box(ctx, -10, -28, 24, 22, 9, '#e8d98a'); Draw.box(ctx, -8, -58, 26, 26, 9, c); Draw.box(ctx, 6, -48, 27, 14, 6, c);
    ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 6, -38); ctx.lineTo(13 + i * 6, -31); ctx.lineTo(16 + i * 6, -38); ctx.fill(); }
    Draw.circle(ctx, 8, -51, 5, '#fff'); Draw.circle(ctx, 10, -51, 2.5, C.ink);
    ctx.fillStyle = C.yellow; ctx.beginPath(); [[-7, -57], [-9, -72], [-1, -64], [5, -74], [11, -64], [19, -72], [17, -57]].forEach(([a, b]) => ctx.lineTo(a, b)); ctx.fill();
    ctx.restore();
  }
  function coin(ctx, x, y, t) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(2, 11 * Math.abs(Math.cos(t * 3))), 13, 0, 0, Math.PI * 2); ctx.fillStyle = '#d99a12'; ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, 7 * Math.abs(Math.cos(t * 3))), 9, 0, 0, Math.PI * 2); ctx.fillStyle = C.yellow; ctx.fill(); }
  function berry(ctx, x, y) { Draw.circle(ctx, x - 6, y - 11, 10, '#e8384f'); Draw.circle(ctx, x + 6, y - 11, 10, '#e8384f'); Draw.circle(ctx, x, y - 6, 6, '#e8384f'); Draw.circle(ctx, x - 7, y - 14, 3, '#ff9fae'); Draw.box(ctx, x - 7, y - 25, 14, 6, 3, '#3f9e5a'); }
  function flag(ctx, x, y, color, up, h) { ctx.fillStyle = '#e8ecf8'; ctx.fillRect(x - 3, y - h, 6, h); Draw.circle(ctx, x, y - h, 7, C.yellow); ctx.fillStyle = color; const fy = y - 30 - (h - 40) * up; ctx.beginPath(); ctx.moveTo(x + 3, fy); ctx.lineTo(x + 42, fy + 14); ctx.lineTo(x + 3, fy + 28); ctx.fill(); }
  function block(ctx, ch, x, y, look, t) {
    if (ch === '=') {
      ctx.fillStyle = '#8a4326'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#d9744a';
      for (const [a, b, w] of [[1, 2, 18], [21, 2, 18], [1, 15, 8], [11, 15, 18], [31, 15, 8], [1, 28, 18], [21, 28, 18]]) ctx.fillRect(x + a, y + b, w, 10);
    } else if (ch === 'u') { Draw.box(ctx, x + 1, y + 1, T - 2, T - 2, 6, '#8f7a63'); Draw.box(ctx, x + 6, y + 6, T - 12, T - 12, 4, '#a8927a'); }
    else { Draw.box(ctx, x + 1, y + 1, T - 2, T - 2, 6, '#c47d0e'); Draw.box(ctx, x + 4, y + 4, T - 8, T - 8, 5, Math.sin(t * 5) > 0.6 ? '#ffe58a' : C.yellow); Draw.text(ctx, '?', x + T / 2, y + T / 2 + 2, 27, '#8a5200'); }
  }
  function ground(ctx, x, y, look, top) { ctx.fillStyle = look.dirt; ctx.fillRect(x, y, T + 0.5, T + 0.5); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x + 8, y + 20, 9, 6); ctx.fillRect(x + 25, y + 30, 7, 5); if (top) { ctx.fillStyle = look.top; ctx.fillRect(x, y, T + 0.5, 11); } }

  class Game {
    constructor(env) {
      this.env = env; this.w = env.tall ? 600 : 960;
      this.score = 0; this.coins = 0; this.lives = env.byLevel(6, 4, 3); this.at = 0; this.time = 0; this.fx = new Particles();
      this.big = env.level === 0; this.load();
    }
    show() { this.env.hud({ Score: this.score, Lives: this.lives, Level: this.at + 1 }); }
    load() {
      this.look = LEVELS[this.at]; this.map = build(this.look.list); this.cols = this.map[0].length; this.enemies = []; this.items = []; this.checked = null; this.clock = 0; this.banner = 2;
      this.map.forEach((row, r) => row.forEach((ch, c) => {
        const x = c * T + T / 2, y = (r + 1) * T;
        if ('eshb'.includes(ch)) { this.enemies.push({ k: ch, x, y, x0: x, dir: -1, vy: 0, hp: ch === 'b' ? this.env.byLevel(3, 4, 5) : 1, t: rand(0.6, 1.4) }); row[c] = '.'; }
        if (ch === 'F') { this.goal = { x, y }; row[c] = '.'; }
        if (ch === 'C') { this.flag = { x, y }; row[c] = '.'; }
      }));
      this.spawn(this.look.list && 100);
    }
    spawn(x) {
      this.me = { x, y: 520, vx: 0, vy: 0, face: 1, step: 0, ground: true, coyote: 0, want: 0 };
      this.safe = 1.5; this.star = 0; this.dead = null; this.won = null; this.cam = clamp(x - this.w * 0.4, 0, this.cols * T - this.w); this.show();
    }
    tile(c, r) { return c < 0 || c >= this.cols ? '#' : r < 0 || r >= ROWS ? '.' : this.map[r][c]; }
    solid(c, r) { return SOLID.includes(this.tile(c, r)); }
    key(k, dir, repeat) { if (!repeat && (k === 'space' || dir === 'up')) this.me.want = 0.13; }
    gesture(type) { if (type === 'start') { this.me.want = 0.13; this.thumb = true; } else if (type === 'end') this.thumb = false; }
    add(n, x, y) { this.score += n; if (x !== undefined) this.pop = { n, x, y, t: 0.7 }; this.show(); }
    getCoin(x, y) {
      this.coins++; this.add(10); this.fx.burst(x, y, C.yellow, 6); Sound.tone(900, 0.05, { vol: 0.03 }); Sound.tone(1350, 0.12, { at: 0.05, vol: 0.03 });
      if (this.coins % 50 === 0) { this.lives++; this.pop = { n: 'Extra life!', x, y: y - 20, t: 1.5 }; Sound.win(); this.show(); }
    }

    /// Moves a body and stops it at walls. Returns what it touched.
    slide(b, dx, dy, w, h) {
      const hit = {}, half = w / 2, rows = (y0, y1) => { const out = []; for (let r = Math.floor(y0 / T); r <= Math.floor(y1 / T); r++) out.push(r); return out; };
      b.x += dx;
      const side = dx > 0 ? b.x + half : b.x - half, c = Math.floor(side / T);
      if (dx && rows(b.y - h + 1, b.y - 1).some(r => this.solid(c, r))) { b.x = dx > 0 ? c * T - half - 0.01 : (c + 1) * T + half + 0.01; hit.wall = true; }
      const was = b.y; b.y += dy;
      const cs = [Math.floor((b.x - half + 2) / T), Math.floor((b.x + half - 2) / T)];
      if (dy >= 0) {
        const r = Math.floor(b.y / T);
        if (cs.some(q => this.solid(q, r) || this.tile(q, r) === '-' && was <= r * T + 0.5)) { b.y = r * T; hit.floor = true; }
      } else {
        const r = Math.floor((b.y - h) / T), found = cs.filter(q => this.solid(q, r)).sort((p, q) => Math.abs((p + 0.5) * T - b.x) - Math.abs((q + 0.5) * T - b.x));
        if (found.length) { b.y = (r + 1) * T + h; hit.head = [found[0], r]; }
      }
      return hit;
    }

    update(dt) {
      this.time += dt; this.fx.update(dt); this.banner -= dt;
      if (this.pop && (this.pop.t -= dt) <= 0) this.pop = null;
      const m = this.me;
      if (this.dead) {
        m.vy += 1500 * dt; m.y += m.vy * dt;
        if ((this.dead -= dt) > 0) return;
        if (this.lives <= 0) this.env.over({ score: this.score, text: 'You reached ' + this.look.name + '.' });
        else { this.big = this.env.level === 0; this.spawn(this.checked || 100); }
        return;
      }
      if (this.won) {
        this.won -= dt; m.x = Math.min(m.x + 90 * dt, this.goal.x + 90); m.step += dt * 10; m.y = Math.min(m.y + 400 * dt, 520);
        if (this.won > 0) return;
        this.won = null;
        if (this.at + 1 < LEVELS.length) { this.at++; this.load(); }
        else { this.score += this.lives * 500; this.show(); this.env.over({ score: this.score, win: true, title: 'You saved the forest!', text: 'You beat King Croc and finished every level.' }); }
        return;
      }
      this.clock += dt; this.safe -= dt; this.star -= dt;
      this.moveHero(dt); if (this.dead || this.won) return;
      for (const e of this.enemies) this.moveEnemy(e, dt);
      this.enemies = this.enemies.filter(e => !(e.flat !== undefined && (e.flat -= dt) <= 0) && e.y < 700);
      for (const i of this.items) {
        if (i.rise > 0) { i.rise -= dt; i.y -= T * dt / 0.4; continue; }
        i.vy = Math.min(i.vy + 1500 * dt, 700); const hit = this.slide(i, i.dir * 70 * dt, i.vy * dt, 26, 24);
        if (hit.wall) i.dir *= -1; if (hit.floor) i.vy = i.k === '*' ? -420 : 0;
        if (Math.abs(i.x - m.x) < 28 && Math.abs(i.y - m.y) < 36) { i.gone = true; this.take(i); }
      }
      this.items = this.items.filter(i => !i.gone && i.y < 700);
      const aim = clamp(m.x - this.w * 0.4, 0, this.cols * T - this.w); this.cam += (aim - this.cam) * Math.min(1, dt * 8);
    }
    take(i) {
      this.add(200, i.x, i.y - 40);
      if (i.k === '*') { this.star = 8; Sound.win(); } else { this.big = true; Sound.good(); }
    }
    moveHero(dt) {
      const m = this.me, e = this.env, dx = (e.held('right') ? 1 : 0) - (e.held('left') ? 1 : 0);
      const speed = 235, pull = m.ground ? 1500 : 1000;
      if (dx) { m.vx = clamp(m.vx + dx * pull * dt * (m.vx * dx < 0 ? 2 : 1), -speed, speed); m.face = dx; m.step += Math.abs(m.vx) * dt / 18; } else m.vx -= clamp(m.vx, -pull * dt, pull * dt);
      m.want -= dt; m.coyote = m.ground ? 0.1 : m.coyote - dt;
      if (m.want > 0 && m.coyote > 0) { m.vy = -800; m.want = m.coyote = 0; m.jumping = true; Sound.tone(330, 0.16, { to: 700, vol: 0.035 }); }
      // Let go early for a small jump
      if (m.jumping && m.vy < -330 && !(e.raw('space') || e.held('up') || this.thumb)) m.vy = -330;
      m.vy = Math.min(m.vy + 1900 * dt, 850);
      const hit = this.slide(m, m.vx * dt, m.vy * dt, HW, HH);
      if (hit.wall) m.vx = 0;
      m.ground = !!hit.floor;
      if (hit.floor) { m.vy = 0; m.jumping = false; }
      if (hit.head) { m.vy = 60; this.bump(...hit.head); }
      for (let r = Math.floor((m.y - HH) / T); r <= Math.floor((m.y - 1) / T); r++) for (const c of new Set([Math.floor((m.x - 12) / T), Math.floor((m.x + 12) / T)])) {
        const ch = this.tile(c, r), x = c * T + 20, y = r * T + 20;
        if (ch === 'o') { this.map[r][c] = '.'; this.getCoin(x, y); }
        else if (ch === 'x' && m.y > y && Math.abs(m.x - x) < 24) this.hurt();
        else if (ch === 'j' && m.vy >= 0 && m.y > y - 4) { m.vy = -1180; m.jumping = false; m.ground = false; Sound.tone(200, 0.3, { to: 900 }); }
      }
      if (this.dead) return;
      if (this.flag && !this.checked && m.x > this.flag.x) { this.checked = this.flag.x; this.pop = { n: 'Checkpoint!', x: m.x, y: m.y - 60, t: 1.2 }; Sound.good(); }
      if (m.y > 660) { this.die(); return; }
      if (m.x > this.goal.x) {
        if (this.enemies.some(q => q.k === 'b')) { m.x = this.goal.x; m.vx = 0; if (!this.pop) this.pop = { n: 'Beat King Croc first!', x: m.x - 60, y: m.y - 70, t: 1.2 }; return; }
        this.won = 2; this.add(500 + Math.max(0, 90 - Math.floor(this.clock)) * 10, m.x, m.y - 60); this.fx.burst(this.goal.x, 400, C.yellow, 40); Sound.win();
      }
    }
    bump(c, r) {
      const ch = this.map[r][c], x = c * T + 20, y = r * T;
      this.enemies.forEach(e => { if (e.flat === undefined && e.k !== 'b' && Math.abs(e.x - x) < 36 && Math.abs(e.y - y) < 6) this.squash(e); });   // knocked from below
      if (ch === '?') { this.map[r][c] = 'u'; this.getCoin(x, y - 16); }
      else if (ch === '!' || ch === '*') { this.map[r][c] = 'u'; this.items.push({ k: ch, x, y: y + T, dir: 1, vy: 0, rise: 0.4 }); Sound.blip(); }
      else if (ch === '=' && this.big) { this.map[r][c] = '.'; this.fx.burst(x, y + 20, '#d9744a', 16); this.add(10); Sound.boom(); }
      else Sound.tone(150, 0.06);
    }
    moveEnemy(e, dt) {
      if (e.flat !== undefined || Math.abs(e.x - this.cam - this.w / 2) > this.w / 2 + 140) return;
      const m = this.me, king = e.k === 'b', w = king ? 74 : 32, h = king ? 80 : 30, v = this.env.byLevel(48, 65, 85) * (king ? 1.4 : 1);
      e.hurt -= dt;
      let dx = 0;
      if (e.k === 'h' || king) {   // hops towards the fox
        if (e.up) dx = e.dir * v * 1.5 * dt;
        else if ((e.t -= dt) <= 0) { e.dir = m.x < e.x ? -1 : 1; if (Math.abs(e.x - e.x0) > 200) e.dir = e.x > e.x0 ? -1 : 1; e.vy = king ? -640 : -560; e.up = true; e.t = this.env.byLevel(1.6, 1.2, 0.8) * rand(0.8, 1.2); }
        else if (king) dx = (m.x < e.x ? -1 : 1) * 25 * dt;
      } else dx = e.dir * v * dt;
      // Walkers turn round at a ledge
      if (!e.up && dx && !this.solid(Math.floor((e.x + Math.sign(dx) * w / 2) / T), Math.floor((e.y + 4) / T))) { e.dir *= -1; dx = 0; }
      e.vy += 1500 * dt;
      const hit = this.slide(e, dx, e.vy * dt, w, h);
      if (hit.wall) e.dir *= -1;
      if (hit.floor) { e.vy = 0; e.up = false; } else if (hit.head) e.vy = 0;
      if (Math.abs(e.x - m.x) > w / 2 + 10 || m.y < e.y - h || m.y - HH > e.y) return;
      if (this.star > 0 && !king) { this.squash(e); return; }
      if (m.vy > 40 && m.y < e.y - h * 0.35 && e.k !== 's') {
        m.vy = -480; m.jumping = false; m.ground = false;
        if (!king) this.squash(e);
        else if (!(e.hurt > 0)) { e.hurt = 0.8; e.t = 0.6; Sound.boom(); this.add(100, e.x, e.y - 110); if (--e.hp <= 0) { e.flat = 0.01; this.fx.burst(e.x, e.y - 40, C.green, 60); this.add(1000, e.x, e.y - 90); Sound.win(); } }
      } else if (!(e.hurt > 0)) this.hurt();
    }
    squash(e) { e.flat = 0.35; this.add(100, e.x, e.y - 40); this.fx.burst(e.x, e.y - 14, '#fff', 8); Sound.tone(260, 0.12, { to: 90 }); }
    hurt() {
      if (this.safe > 0 || this.star > 0 || this.dead) return;
      if (this.big) { this.big = false; this.safe = 1.8; Sound.bad(); return; }
      this.die();
    }
    die() { if (this.dead) return; this.lives--; this.show(); this.me.vy = -560; this.dead = 1.3; if (this.lives > 0) Sound.bad(); }

    draw(ctx) {
      const cam = Math.round(this.cam * 2) / 2, L = this.look, m = this.me, W = this.w;
      ctx.fillStyle = L.sky; ctx.fillRect(0, 0, W, 600);
      if (this.at === 2) { Draw.circle(ctx, W - 130, 110, 44, '#fff4dc'); Draw.circle(ctx, W - 112, 100, 38, L.sky); }
      for (let i = Math.floor(cam * 0.35 / 260) - 1, n = i + W / 260 + 4; i < n; i++) Draw.circle(ctx, i * 260 - cam * 0.35 + 100, 560 + (i % 3) * 25, 150 + (i % 2) * 40, L.hill);
      ctx.save(); ctx.translate(-cam, 0);
      for (let c = Math.max(0, Math.floor(cam / T)); c <= Math.min(this.cols - 1, Math.floor((cam + W) / T)); c++) for (let r = 0; r < ROWS; r++) {
        const ch = this.map[r][c], x = c * T, y = r * T;
        if (ch === '.') continue;
        if (ch === '#') ground(ctx, x, y, L, this.tile(c, r - 1) !== '#');
        else if ('=?!*u'.includes(ch)) block(ctx, ch, x, y, L, this.time);
        else if (ch === 'o') coin(ctx, x + 20, y + 20, this.time + c * 0.2);
        else if (ch === '-') { Draw.box(ctx, x, y, T + 0.5, 14, 0, '#c98b55'); ctx.fillStyle = '#8a5a30'; ctx.fillRect(x, y + 10, T + 0.5, 4); }
        else if (ch === 'P') { const left = this.tile(c - 1, r) !== 'P', top = this.tile(c, r - 1) !== 'P'; ctx.fillStyle = '#2a9d5c'; ctx.fillRect(x + (left && !top ? 4 : 0), y, T - (top ? 0 : 4) + (left && !top ? 0.5 : 0), T + 0.5); ctx.fillStyle = '#6fe09a'; if (left) ctx.fillRect(x + 10, y, 7, T + 0.5); if (top) { ctx.fillStyle = '#1f7a46'; ctx.fillRect(x, y + 15, T, 4); } }
        else if (ch === 'x') { ctx.fillStyle = '#c7cce0'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 13.3, y + T); ctx.lineTo(x + i * 13.3 + 6.7, y + 14); ctx.lineTo(x + i * 13.3 + 13.3, y + T); ctx.fill(); } }
        else if (ch === 'j') { ctx.strokeStyle = '#c7cce0'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i < 5; i++) ctx.lineTo(x + (i % 2 ? 30 : 10), y + T - i * 5); ctx.stroke(); Draw.box(ctx, x + 3, y + 10, 34, 9, 4, C.red); }
      }
      if (this.flag) flag(ctx, this.flag.x, this.flag.y, this.checked ? C.green : '#aab1d6', 1, 80);
      flag(ctx, this.goal.x, this.goal.y, C.red, this.won ? 1 - this.won / 2 : 0, 220);
      for (const i of this.items) if (i.k === '*') Draw.star(ctx, i.x, i.y - 15, 17, C.yellow); else berry(ctx, i.x, i.y);
      for (const e of this.enemies) {
        const s = Math.sin(this.time * 10);
        if (e.flat !== undefined && e.k !== 'e') continue;
        if (e.k === 'e') walker(ctx, e.x, e.y, e.dir, s, e.flat !== undefined); else if (e.k === 's') spiky(ctx, e.x, e.y); else if (e.k === 'h') hopper(ctx, e.x, e.y, e.up); else boss(ctx, e.x, e.y, m.x < e.x ? -1 : 1, s, e.hurt > 0);
      }
      if (this.dead || !(this.safe > 0) || this.time % 0.2 > 0.08) fox(ctx, m.x, m.y, m.face, m.ground ? Math.sin(m.step * 1.2) : 1, this.big ? 1.25 : 0.95, this.star > 0 && (this.star > 1.5 || this.star % 0.3 > 0.15) ? ['#ffd23f', '#ff7ac6', '#3ddc84', '#4d9dff'][Math.floor(this.time * 10) % 4] : null);
      this.fx.draw(ctx);
      if (this.pop) { const x = clamp(this.pop.x, cam + 130, cam + W - 130), y = this.pop.y - (0.7 - this.pop.t) * 30; Draw.text(ctx, this.pop.n, x + 2, y + 2, 26, C.ink); Draw.text(ctx, this.pop.n, x, y, 26, '#fff'); }
      ctx.restore();
      Draw.box(ctx, 12, 12, 104, 42, 21, 'rgba(15,17,32,.6)'); coin(ctx, 36, 33, 0); Draw.text(ctx, this.coins, 56, 35, 26, '#fff', 'left');
      if (this.banner > 0) { ctx.globalAlpha = Math.min(1, this.banner * 2); Draw.box(ctx, W / 2 - 210, 90, 420, 74, 22, C.ink); Draw.text(ctx, this.look.name, W / 2, 129, 34, C.cream); ctx.globalAlpha = 1; }
    }
  }

  Arcade.register({
    id: 'fox', music: 'playful', name: 'Fox Run', color: '#ffa05c', action: true, record: 'high',
    goal: 'Run and jump to the flag. Six levels, and King Croc at the end!',
    keys: () => [['← →', 'run'], ['Space', 'jump (hold to go higher)'], ['Stomp', 'jump on enemies, but not spiky ones'], ['? blocks', 'bump them from below']],
    touch: () => [['Arrows', 'run'], ['Jump', 'or tap the game; hold to go higher'], ['Stomp', 'jump on enemies, not spiky ones'], ['? blocks', 'bump them from below']],
    pads: [[['left', '', 'half'], ['right', '', 'half']], [['space', 'Jump', 'tall']]],
    view: env => (env.tall ? [0, 0, 600, 600] : null),
    saves: { at: g => g.at + '.' + (g.checked ? 1 : 0), get: g => keep(g, 'at score coins lives big checked'), set(g, d) { Object.assign(g, d); g.load(); if (d.checked) { g.checked = d.checked; g.spawn(d.checked); } }, label: d => 'Level ' + (d.at + 1) },
    notes: ['6 lives, slow enemies, and berry power from the start.', '4 lives.', '3 lives, and quick enemies.'],
    create: env => new Game(env),
    parts: { LEVELS, PIECES },
    icon(ctx) {
      const look = LEVELS[0]; ctx.fillStyle = look.sky; ctx.fillRect(0, 0, 320, 200); Draw.circle(ctx, 250, 190, 90, look.hill); Draw.circle(ctx, 60, 200, 80, look.hill);
      for (let i = 0; i < 8; i++) ground(ctx, i * T, 146, look, true);
      block(ctx, '?', 190, 34, look, 0); block(ctx, '=', 230, 34, look, 0); coin(ctx, 40, 60, 0); coin(ctx, 72, 44, 0);
      walker(ctx, 250, 147, -1, 0.5); fox(ctx, 128, 126, 1, 1, 1.9);
    },
  });
})();
