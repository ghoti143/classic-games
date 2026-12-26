'use strict';
(() => {
  // Left half of the maze; the right half is its mirror image.
  // # wall   . dot   o power dot   - ghost door   G ghost house
  const HALF = [
    '############',
    '#.....#.....',
    '#o###.#.###.',
    '#...........',
    '#.###.###.##',
    '#.....#.....',
    '#####.#.###-',
    '     ...#GGG',
    '#####.#.####',
    '#.....#.....',
    '#.###.###.##',
    '#...........',
    '###.#.#####.',
    '#o....#.....',
    '#.#####.####',
    '#...........',
    '############',
  ];
  const MAP = HALF.map(h => h + [...h.slice(0, -1)].reverse().join(''));
  const COLS = 23, ROWS = 17, S = 34, X = (960 - COLS * S) / 2, Y = 11;
  const START = { c: 11, r: 11 }, EXIT = { c: 11, r: 5 }, HOME = { c: 11, r: 7 }, TREAT = { c: 11, r: 9 };
  const GHOSTS = [
    { color: C.red, corner: [21, 1], wait: 0 }, { color: C.pink, corner: [1, 1], wait: 2 },
    { color: C.teal, corner: [21, 15], wait: 6 }, { color: C.orange, corner: [1, 15], wait: 10 },
  ];
  const at = (c, r) => (MAP[r] ? MAP[r][(c + COLS) % COLS] : '#');
  const solid = ch => ch === '#' || ch === '-' || ch === 'G';
  const px = c => X + (c + 0.5) * S, py = r => Y + (r + 0.5) * S;

  // Steps to the ghost house from every square, so eyes always find the way home.
  const homeward = (() => {
    const d = MAP.map(row => [...row].map(() => Infinity)), q = [HOME];
    d[HOME.r][HOME.c] = 0;
    while (q.length) {
      const p = q.shift();
      for (const [dx, dy] of Object.values(DIRS)) {
        const c = (p.c + dx + COLS) % COLS, r = p.r + dy;
        if (at(c, r) !== '#' && d[r][c] === Infinity) { d[r][c] = d[p.r][p.c] + 1; q.push({ c, r }); }
      }
    }
    return d;
  })();

  function muncher(ctx, x, y, r, dir, mouth) {
    const a = { right: 0, down: 1, left: 2, up: 3 }[dir] * Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a + mouth, a - mouth + Math.PI * 2); ctx.closePath();
    ctx.fillStyle = C.yellow; ctx.fill();
  }
  function ghost(ctx, x, y, r, color, dir, mood) {
    if (mood !== 'eyes') {
      ctx.beginPath(); ctx.arc(x, y - r * 0.1, r, Math.PI, 0);
      ctx.lineTo(x + r, y + r * 0.95);
      for (let i = 1; i <= 6; i++) ctx.lineTo(x + r - i * r / 3, y + r * (i % 2 ? 0.65 : 0.95));
      ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    }
    const [dx, dy] = DIRS[dir];
    for (const s of [-1, 1]) {
      if (mood === 'scared') { Draw.circle(ctx, x + s * r * 0.38, y - r * 0.15, r * 0.17, C.cream); continue; }
      Draw.circle(ctx, x + s * r * 0.4, y - r * 0.2, r * 0.3, '#fff');
      Draw.circle(ctx, x + s * r * 0.4 + dx * r * 0.13, y - r * 0.2 + dy * r * 0.13, r * 0.16, '#1b2b8f');
    }
    if (mood === 'scared') { ctx.fillStyle = C.cream; for (let i = -2; i <= 1; i++) ctx.fillRect(x + i * r * 0.3, y + r * (i % 2 ? 0.3 : 0.42), r * 0.3, r * 0.12); }
  }
  function cherry(ctx, x, y) {
    ctx.strokeStyle = C.green; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.lineTo(x + 4, y - 12); ctx.lineTo(x + 7, y + 5); ctx.stroke();
    Draw.circle(ctx, x - 6, y + 6, 7, C.red); Draw.circle(ctx, x + 7, y + 7, 7, C.red);
  }

  class Game {
    constructor(env) {
      this.env = env;
      this.score = 0; this.lives = env.byLevel(5, 3, 3); this.stage = 0; this.fx = new Particles();
      this.bg = Draw.layer(960, 600, ctx => {
        Draw.bg(ctx, C.deep);
        ctx.lineCap = 'round';
        // Walls as thick rounded lines between neighbouring wall squares, twice for an outline.
        for (const [w, color] of [[S * 0.6, '#5b7cff'], [S * 0.6 - 6, '#1c2559']]) {
          ctx.strokeStyle = color; ctx.lineWidth = w;
          for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
            if (at(c, r) !== '#') continue;
            ctx.beginPath(); ctx.moveTo(px(c), py(r)); ctx.lineTo(px(c), py(r));
            if (c + 1 < COLS && at(c + 1, r) === '#') ctx.lineTo(px(c + 1), py(r));
            ctx.moveTo(px(c), py(r));
            if (r + 1 < ROWS && at(c, r + 1) === '#') ctx.lineTo(px(c), py(r + 1));
            ctx.stroke();
          }
        }
        ctx.fillStyle = C.pink; ctx.fillRect(px(11) - S * 0.6, py(6) - 3, S * 1.2, 6);
      });
      this.load();
    }
    load() {
      this.dots = MAP.map(row => [...row].map(ch => (ch === '.' || ch === 'o' ? ch : '')));
      this.dots[START.r][START.c] = '';
      this.left = this.dots.reduce((n, row) => n + row.filter(Boolean).length, 0);
      this.eaten = 0; this.treat = 0;
      this.place();
    }
    place() {
      this.me = { c: START.c, r: START.r, dir: 'left', want: 'left', f: 0, moving: false };
      this.ghosts = GHOSTS.map((g, i) => ({
        i, color: g.color, dir: i ? 'up' : 'left', f: 0, mood: 'normal', inside: i > 0,
        c: i ? 9 + (i - 1) * 2 : EXIT.c, r: i ? HOME.r : EXIT.r, wait: g.wait * this.env.byLevel(1.6, 1, 0.5),
      }));
      this.fright = 0; this.combo = 0; this.clock = 0; this.hold = 1; this.show();
    }
    show() { this.env.hud({ Score: this.score, Lives: this.lives, Stage: this.stage + 1 }); }
    key(k, dir) { if (dir) this.me.want = dir; }
    pos(p) { const [dx, dy] = DIRS[p.dir]; return { x: px(p.c + dx * p.f), y: py(p.r + dy * p.f) }; }
    open(p, dir) { const [dx, dy] = DIRS[dir]; return !solid(at(p.c + dx, p.r + dy)); }
    step(p) { const [dx, dy] = DIRS[p.dir]; p.c = (p.c + dx + COLS) % COLS; p.r += dy; }

    update(dt) {
      this.fx.update(dt);
      if (this.hold > 0) { this.hold -= dt; return; }
      const e = this.env, boost = 1 + Math.min(this.stage, 6) * 0.05;
      this.clock += dt; if (this.fright > 0) this.fright -= dt; if (this.treat > 0) this.treat -= dt;
      this.moveMe(dt * 7 * boost);
      if (!this.left) {
        this.stage++; this.score += 500; Sound.win(); this.load(); return;
      }
      const slow = e.byLevel(4.3, 5.9, 6.8) * boost;
      for (const g of this.ghosts) {
        if (g.wait > 0) { g.wait -= dt; continue; }
        this.moveGhost(g, dt * (g.mood === 'eyes' ? 14 : g.mood === 'scared' ? slow * 0.6 : slow));
      }
      const m = this.pos(this.me);
      for (const g of this.ghosts) {
        if (g.mood === 'eyes') continue;
        const p = this.pos(g);
        if (Math.hypot(p.x - m.x, p.y - m.y) > S * 0.62) continue;
        if (g.mood === 'scared') {
          this.combo++; const pts = 100 * Math.pow(2, this.combo);
          this.score += pts; this.pop = { x: p.x, y: p.y, text: pts, t: 0.8 };
          g.mood = 'eyes'; Sound.good(); this.show();
        } else {
          this.lives--; this.fx.burst(m.x, m.y, C.yellow, 36); this.show();
          if (this.lives <= 0) { e.over({ score: this.score }); return; }
          Sound.bad(); this.place(); return;
        }
      }
      if (this.pop && (this.pop.t -= dt) <= 0) this.pop = null;
    }

    moveMe(d) {
      const p = this.me;
      if (p.want === OPPOSITE[p.dir] && p.f > 0) { this.step(p); p.dir = p.want; p.f = 1 - p.f; }
      p.moving = true;
      while (d > 0) {
        if (p.f === 0) {
          if (this.open(p, p.want)) p.dir = p.want;
          if (!this.open(p, p.dir)) { p.moving = false; return; }
        }
        const go = Math.min(d, 1 - p.f);
        p.f += go; d -= go;
        if (p.f >= 1 - 1e-9) { this.step(p); p.f = 0; this.eat(p); }
      }
    }
    eat(p) {
      if (this.treat > 0 && p.c === TREAT.c && p.r === TREAT.r) {
        this.treat = 0; this.score += 200; this.pop = { x: px(p.c), y: py(p.r), text: 200, t: 0.8 }; Sound.good(); this.show();
      }
      const dot = this.dots[p.r][p.c];
      if (!dot) return;
      this.dots[p.r][p.c] = ''; this.left--; this.eaten++;
      this.score += dot === 'o' ? 50 : 10;
      Sound.tone(this.eaten % 2 ? 260 : 330, 0.05, { vol: 0.03 });
      if (this.eaten === 40 || this.eaten === 100) this.treat = 10;
      if (dot === 'o') {
        this.fright = this.env.byLevel(9, 7, 5); this.combo = 0; Sound.good();
        for (const g of this.ghosts) if (g.mood === 'normal') {
          if (g.f > 0 && !g.inside) { this.step(g); g.dir = OPPOSITE[g.dir]; g.f = 1 - g.f; }
          g.mood = 'scared';
        }
      }
      this.show();
    }

    target(g) {
      if (g.inside) return EXIT;
      // Ghosts take turns between chasing and wandering off to their corners.
      const rest = this.env.byLevel(9, 6, 4);
      if (this.clock % (rest + 18) < rest) return { c: GHOSTS[g.i].corner[0], r: GHOSTS[g.i].corner[1] };
      const m = this.me, [dx, dy] = DIRS[m.dir];
      if (g.i === 1) return { c: m.c + dx * 4, r: m.r + dy * 4 };
      if (g.i === 2) { const red = this.ghosts[0]; return { c: 2 * (m.c + dx * 2) - red.c, r: 2 * (m.r + dy * 2) - red.r }; }
      if (g.i === 3 && Math.hypot(m.c - g.c, m.r - g.r) < 6) return { c: 1, r: 15 };
      return m;
    }
    moveGhost(g, d) {
      while (d > 0) {
        if (g.f === 0) this.steer(g);
        const go = Math.min(d, 1 - g.f);
        g.f += go; d -= go;
        if (g.f >= 1 - 1e-9) { this.step(g); g.f = 0; }
      }
    }
    steer(g) {
      if (g.mood === 'scared' && this.fright <= 0) g.mood = 'normal';
      if (g.mood === 'eyes' && g.c === HOME.c && g.r === HOME.r) { g.mood = 'normal'; g.inside = true; }
      if (g.inside && g.c === EXIT.c && g.r === EXIT.r) g.inside = false;
      const free = g.inside || g.mood === 'eyes';
      let ways = Object.keys(DIRS).filter(k => {
        const ch = at(g.c + DIRS[k][0], g.r + DIRS[k][1]);
        return free ? ch !== '#' : !solid(ch);
      });
      if (ways.length > 1 && !free) ways = ways.filter(k => k !== OPPOSITE[g.dir]);
      if (g.mood === 'scared' && !g.inside) { g.dir = pick(ways); return; }
      const goal = this.target(g);
      const cost = k => {
        const c = g.c + DIRS[k][0], r = g.r + DIRS[k][1];
        return g.mood === 'eyes' ? homeward[r][(c + COLS) % COLS] : Math.hypot(c - goal.c, r - goal.r);
      };
      g.dir = ways.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    }

    draw(ctx) {
      ctx.drawImage(this.bg, 0, 0, 960, 600);
      const pulse = 7 + Math.sin(this.clock * 7) * 2;
      this.dots.forEach((row, r) => row.forEach((dot, c) => {
        if (dot === '.') { ctx.fillStyle = '#ffe3b0'; ctx.fillRect(px(c) - 2.5, py(r) - 2.5, 5, 5); }
        else if (dot) Draw.circle(ctx, px(c), py(r), pulse, '#ffe3b0');
      }));
      if (this.treat > 0) cherry(ctx, px(TREAT.c), py(TREAT.r));
      ctx.save();
      ctx.beginPath(); ctx.rect(X, 0, COLS * S, 600); ctx.clip();
      // Anything crossing the side tunnel is drawn at both ends.
      const both = (p, fn) => { const q = this.pos(p); fn(q.x, q.y); if (p.c === 0) fn(q.x + COLS * S, q.y); if (p.c === COLS - 1) fn(q.x - COLS * S, q.y); };
      both(this.me, (x, y) => muncher(ctx, x, y, S * 0.42, this.me.dir, this.me.moving ? 0.1 + Math.abs(Math.sin(this.clock * 14)) * 0.6 : 0.35));
      for (const g of this.ghosts) {
        const color = g.mood !== 'scared' ? g.color : this.fright < 2 && this.fright % 0.4 < 0.2 ? '#8f9bff' : '#2c43d6';
        both(g, (x, y) => ghost(ctx, x, y, S * 0.41, color, g.dir, g.mood));
      }
      ctx.restore();
      if (this.pop) Draw.text(ctx, this.pop.text, this.pop.x, this.pop.y - (0.8 - this.pop.t) * 25, 20, C.cream);
      this.fx.draw(ctx);
    }
  }

  Arcade.register({
    id: 'maze', music: 'playful', name: 'Maze Muncher', color: C.yellow, action: true, record: 'high',
    goal: 'Eat every dot and stay away from the ghosts. Big dots let you eat them back!',
    keys: () => [['Arrow keys', 'move'], ['Side doors', 'pop out on the other side']],
    touch: () => [['Swipe', 'move (the arrows work too)'], ['Side doors', 'pop out on the other side']],
    pads: 'cross', swipe: 'many',
    view: env => env.tall || env.touch ? [82, 0, 796, 600] : null,
    saves: { at: g => g.stage, get: g => keep(g, 'stage score lives'), set(g, d) { Object.assign(g, d); g.load(); }, label: d => 'Stage ' + (d.stage + 1) },
    notes: ['Slow ghosts and 5 lives.', '3 lives.', 'Ghosts are nearly as fast as you.'],
    create: env => new Game(env),
    map: { MAP, START, solid },
    icon(ctx) {
      ctx.fillStyle = C.deep; ctx.fillRect(0, 0, 320, 200);
      for (const y of [14, 186]) { Draw.box(ctx, -20, y - 16, 360, 32, 16, '#5b7cff'); Draw.box(ctx, -20, y - 12, 360, 24, 12, '#1c2559'); }
      muncher(ctx, 92, 100, 42, 'right', 0.6);
      [156, 190].forEach(x => Draw.circle(ctx, x, 100, 7, '#ffe3b0'));
      ghost(ctx, 256, 100, 38, C.red, 'left', 'normal');
    },
  });
})();
