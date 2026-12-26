'use strict';
(() => {
  const PX = 3.4;
  const KINDS = [
    { color: C.pink, pts: 30, art: [['...##...', '..####..', '.######.', '##.##.##', '########', '..#..#..', '.#.##.#.', '#.#..#.#'], ['...##...', '..####..', '.######.', '##.##.##', '########', '.#.##.#.', '#......#', '.#....#.']] },
    { color: C.teal, pts: 20, art: [['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'], ['..#.....#..', '#..#...#..#', '#.#######.#', '###.###.###', '###########', '.#########.', '..#.....#..', '.#.......#.']] },
    { color: C.green, pts: 10, art: [['....####....', '.##########.', '############', '###..##..###', '############', '...##..##...', '..##.##.##..', '##........##'], ['....####....', '.##########.', '############', '###..##..###', '############', '..###..###..', '.##..##..##.', '..##....##..']] },
  ];
  const SHIP = ['......#......', '.....###.....', '.....###.....', '.###########.', '#############', '#############', '#############'];
  const UFO = ['.....######.....', '...##########...', '..############..', '.##.##.##.##.##.', '################', '..###..##..###..', '...#........#...'];
  const SX = 40;
  let W = 960, SHIP_Y = 550;   // the constructor picks the shape

  class Game {
    constructor(env) {
      this.env = env;
      [W, SHIP_Y] = env.tall ? [640, 710] : [960, 550];
      this.score = 0; this.wave = 0; this.lives = env.byLevel(5, 3, 3);
      this.x = W / 2; this.fx = new Particles(); this.safe = 0;
      this.stars = Array.from({ length: 60 }, () => [rand(0, W), rand(0, SHIP_Y + 50), rand(1, 2.5)]);
      this.load();
    }
    load() {
      const cols = this.env.tall ? this.env.byLevel(6, 7, 8) : this.env.byLevel(8, 10, 11), rows = this.env.byLevel([0, 1, 2, 2], [0, 1, 1, 2, 2], [0, 1, 1, 2, 2]);
      this.aliens = [];
      const top = 70 + Math.min(this.wave, 4) * 22;
      rows.forEach((k, r) => { for (let c = 0; c < cols; c++) this.aliens.push({ x: 70 + c * 60, y: top + r * 46, k }); });
      this.total = this.aliens.length;
      this.dir = 1; this.shots = []; this.bombs = []; this.ufo = null; this.ufoIn = rand(10, 18);
      this.reload = 0; this.anim = 0; this.bombIn = 1.5;
      this.walls = [];
      for (let s = 0; s < (W < 900 ? 3 : 4); s++) for (let r = 0; r < 6; r++) for (let c = 0; c < 11; c++) {
        if (r + c < 2 || r + 10 - c < 2 || r > 3 && c > 2 && c < 8) continue;
        this.walls.push({ x: (W < 900 ? 72 : 128) + s * 204 + c * 8, y: SHIP_Y - 88 + r * 8 });
      }
      this.show();
    }
    show() { this.env.hud({ Score: this.score, Lives: this.lives, Wave: this.wave + 1 }); }
    fire() {
      if (this.reload > 0 || this.shots.length >= this.env.byLevel(4, 3, 3)) return;
      this.shots.push({ x: this.x, y: SHIP_Y - 6 }); this.reload = 0.32; Sound.shoot();
    }
    key(k, dir) { if (k === 'space' || dir === 'up') this.fire(); }
    gesture(type, g) {
      if (type === 'start') this.auto = true;
      if (type === 'end') this.auto = false;
      if (type === 'slide') this.x = clamp(this.x + g.mx * 1.3, 30, W - 30);
    }
    wallHit(b) {
      const n = this.walls.length;
      if (!this.walls.some(w => b.x > w.x - 3 && b.x < w.x + 11 && b.y > w.y && b.y < w.y + 12)) return false;
      this.walls = this.walls.filter(w => Math.hypot(w.x + 4 - b.x, w.y + 4 - b.y) > 11);
      return this.walls.length < n;
    }
    update(dt) {
      const e = this.env;
      this.fx.update(dt); this.reload -= dt; this.safe -= dt;
      this.x = clamp(this.x + ((e.held('right') ? 1 : 0) - (e.held('left') ? 1 : 0)) * 400 * dt, 30, W - 30);
      if (e.raw('space') || e.held('up') || this.auto) this.fire();

      // Fewer aliens left means they march faster, as in the arcade.
      const left = this.aliens.length / this.total;
      const v = e.byLevel(18, 28, 40) * (1 + (1 - left) * 3.5) + this.wave * 4;
      this.anim += dt * (1 + (1 - left) * 4);
      let edge = false;
      for (const a of this.aliens) { a.x += this.dir * v * dt; if (a.x < 28 && this.dir < 0 || a.x > W - 28 && this.dir > 0) edge = true; }
      if (edge) { this.dir *= -1; for (const a of this.aliens) a.y += e.byLevel(12, 16, 18); }

      for (const s of this.shots) {
        s.y -= (W < 900 ? 760 : 620) * dt;
        if (this.wallHit(s)) { s.y = -99; continue; }
        const i = this.aliens.findIndex(a => Math.abs(a.x - s.x) < 22 && Math.abs(a.y - s.y) < 16);
        if (i >= 0) {
          const a = this.aliens[i], kind = KINDS[a.k];
          this.aliens.splice(i, 1); s.y = -99;
          this.score += kind.pts; this.fx.burst(a.x, a.y, kind.color, 12); Sound.boom(); this.show();
        } else if (this.ufo && Math.abs(this.ufo.x - s.x) < 34 && s.y < 48 && s.y > 0) {
          this.score += 100; this.fx.burst(this.ufo.x, 34, C.red, 26); this.ufo = null; s.y = -99; Sound.win(); this.show();
        }
      }
      this.shots = this.shots.filter(s => s.y > -10);

      if ((this.bombIn -= dt) <= 0 && this.aliens.length && this.bombs.length < 6) {
        const from = pick(this.aliens), col = this.aliens.filter(a => Math.abs(a.x - from.x) < 5);
        const low = col.reduce((a, b) => (b.y > a.y ? b : a));
        this.bombs.push({ x: low.x, y: low.y + 14 });
        this.bombIn = rand(0.5, 1.5) * e.byLevel(1.7, 1, 0.65);
      }
      for (const b of this.bombs) {
        b.y += e.byLevel(170, 230, 290) * dt;
        if (this.wallHit(b)) b.y = 9999;
        else if (this.safe <= 0 && Math.abs(b.x - this.x) < 22 && b.y > SHIP_Y && b.y < SHIP_Y + 28) { b.y = 9999; if (this.die()) return; }
      }
      this.bombs = this.bombs.filter(b => b.y < SHIP_Y + 60);

      if (this.ufo) { this.ufo.x += this.ufo.v * dt; if (this.ufo.x < -60 || this.ufo.x > W + 60) this.ufo = null; }
      else if ((this.ufoIn -= dt) <= 0) {
        const s = pick([-1, 1]);
        this.ufo = { x: s > 0 ? -50 : W + 50, v: s * 130 }; this.ufoIn = rand(14, 24);
      }

      for (const a of this.aliens) if (a.y > SHIP_Y - 110) this.walls = this.walls.filter(w => Math.abs(w.x + 4 - a.x) > 24 || Math.abs(w.y + 4 - a.y) > 18);
      if (this.aliens.some(a => a.y > SHIP_Y - 14)) { e.over({ score: this.score, text: 'The aliens landed!' }); return; }
      if (!this.aliens.length) { this.wave++; this.score += 100; Sound.win(); this.load(); }
    }
    die() {
      this.lives--; this.fx.burst(this.x, SHIP_Y + 12, C.orange, 34); this.show();
      if (this.lives <= 0) { this.env.over({ score: this.score }); return true; }
      Sound.bad(); this.safe = 2.2; this.bombs.forEach(b => { b.y = 9999; });
      return false;
    }
    draw(ctx) {
      Draw.bg(ctx, C.deep);
      ctx.fillStyle = '#59618c'; for (const [x, y, s] of this.stars) ctx.fillRect(x, y, s, s);
      const f = Math.floor(this.anim * 2) % 2;
      for (const a of this.aliens) {
        const k = KINDS[a.k], art = k.art[f];
        Draw.sprite(ctx, art, a.x - art[0].length * PX / 2, a.y - 4 * PX, PX, k.color);
      }
      ctx.fillStyle = C.yellow; for (const w of this.walls) ctx.fillRect(w.x, w.y, 8.3, 8.3);
      if (this.ufo) Draw.sprite(ctx, UFO, this.ufo.x - 8 * 4, 20, 4, C.red);
      if (this.safe <= 0 || this.safe % 0.25 > 0.12) Draw.sprite(ctx, SHIP, this.x - SX / 2, SHIP_Y, SX / 13, C.blue);
      ctx.fillStyle = C.cream; for (const s of this.shots) ctx.fillRect(s.x - 2, s.y - 8, 4, 16);
      ctx.fillStyle = C.red; for (const b of this.bombs) { ctx.fillRect(b.x - 2, b.y - 8, 4, 16); ctx.fillRect(b.x - 5, b.y - 2, 10, 4); }
      this.fx.draw(ctx);
    }
  }

  Arcade.register({
    id: 'aliens', music: 'space', name: 'Alien Attack', color: C.pink, action: true, record: 'high',
    goal: 'Zap all the aliens before they land. Hide behind the walls!',
    keys: () => [['← →', 'move'], ['Space', 'shoot (hold it down)']],
    touch: () => [['Slide', 'move and shoot at the same time'], ['Buttons', 'work too']],
    pads: [[['left', '', 'half'], ['right', '', 'half']], [['space', 'Fire', 'tall']]],
    view: env => env.tall ? [0, 0, 640, 760] : null,
    saves: { at: g => g.wave, get: g => keep(g, 'wave score lives'), set(g, d) { Object.assign(g, d); g.load(); }, label: d => 'Wave ' + (d.wave + 1) },
    notes: ['Sleepy aliens and 5 lives.', '3 lives.', 'Fast aliens, lots of bombs.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = C.deep; ctx.fillRect(0, 0, 320, 200);
      [[1, 28, 18], [2, 124, 18], [1, 230, 18], [2, 24, 78], [0, 137, 78], [2, 226, 78]].forEach(([k, x, y]) => Draw.sprite(ctx, KINDS[k].art[0], x, y, 6, KINDS[k].color));
      ctx.fillStyle = C.cream; ctx.fillRect(157, 134, 5, 18);
      Draw.sprite(ctx, SHIP, 129, 160, 4.8, C.blue);
    },
  });
})();
