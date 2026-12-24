'use strict';
(() => {
  const PADS = [
    { dir: 'up', a: -Math.PI / 2, on: '#ffe681', off: '#a8841d', freq: 392 }, { dir: 'right', a: 0, on: '#8fc4ff', off: '#25548f', freq: 523 },
    { dir: 'down', a: Math.PI / 2, on: '#8dffb9', off: '#1f7d49', freq: 330 }, { dir: 'left', a: Math.PI, on: '#ff9c9c', off: '#9c2f2f', freq: 262 },
  ];
  function wheel(ctx, x, y, R, lit) {
    PADS.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(x, y, R, p.a - Math.PI / 4 + 0.05, p.a + Math.PI / 4 - 0.05);
      ctx.arc(x, y, R * 0.36, p.a + Math.PI / 4 - 0.13, p.a - Math.PI / 4 + 0.13, true);
      ctx.closePath(); ctx.fillStyle = lit === i ? p.on : p.off; ctx.fill();
      const ax = x + Math.cos(p.a) * R * 0.7, ay = y + Math.sin(p.a) * R * 0.7, s = R * 0.09;
      ctx.beginPath();
      for (const t of [0, 2.2, -2.2]) ctx.lineTo(ax + Math.cos(p.a + t) * s, ay + Math.sin(p.a + t) * s);
      ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    });
  }

  class Game {
    constructor(env) {
      this.env = env; this.seq = []; this.lit = null; this.glow = 0; this.score = 0;
      this.next();
    }
    get beat() { return Math.max(0.2, this.env.byLevel(0.62, 0.48, 0.34) - this.seq.length * 0.012); }
    show() { this.env.hud({ Score: this.score }); }
    next() { this.seq.push(randInt(4)); this.mode = 'watch'; this.at = 0; this.wait = 0.8; this.show(); }
    light(i, t) { this.lit = i; this.glow = t; Sound.tone(PADS[i].freq, Math.max(t, 0.2), { type: 'triangle', vol: 0.16 }); }
    press(i) {
      if (this.mode !== 'copy') return;
      if (i !== this.seq[this.at]) { this.mode = 'lost'; this.right = this.seq[this.at]; this.wait = 1.4; this.lit = this.right; this.glow = 1.4; Sound.boom(); return; }
      this.light(i, 0.22);
      if (++this.at === this.seq.length) { this.score++; this.next(); this.wait = 1; }
    }
    key(k, dir, repeat) { if (dir && !repeat) this.press(PADS.findIndex(p => p.dir === dir)); }
    pointer(type, x, y) {
      if (type !== 'down') return;
      const dx = x - 480, dy = y - 300, d = Math.hypot(dx, dy);
      if (d > 270 || d < 97) return;
      this.press(PADS.findIndex(p => p.dir === (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')));
    }
    update(dt) {
      if ((this.glow -= dt) <= 0) this.lit = null;
      if (this.mode === 'copy' || (this.wait -= dt) > 0) return;
      if (this.mode === 'lost') { this.env.over({ score: this.score, title: 'Good try!', text: 'The glowing one came next.' }); return; }
      if (this.at < this.seq.length) { this.light(this.seq[this.at++], this.beat * 0.75); this.wait = this.beat; }
      else { this.mode = 'copy'; this.at = 0; }
    }
    draw(ctx) {
      Draw.bg(ctx, '#22202e');
      wheel(ctx, 480, 300, 270, this.lit);
      const [text, color] = { watch: ['Watch', C.dim], copy: ['Your turn', C.cream], lost: ['Oops!', C.red] }[this.mode];
      Draw.text(ctx, text, 480, 302, 34, color);
    }
  }

  Arcade.register({
    // No music: it would drown out the notes to copy.
    id: 'copycat', music: null, name: 'Copy Cat', color: '#c9b8ff', record: 'high', unit: ' in a row',
    goal: 'Watch the lights, then repeat them. One more is added every time!',
    keys: () => [['Arrow keys', 'press a light'], ['Click', 'works too']],
    touch: () => [['Tap', 'press a light']],
    view: env => env.tall || env.touch ? [200, 20, 560, 560] : null,
    notes: ['Slow lights.', 'Quicker lights.', 'Really quick lights.'],
    create: env => new Game(env),
    icon(ctx) { ctx.fillStyle = '#22202e'; ctx.fillRect(0, 0, 320, 200); wheel(ctx, 160, 100, 92, 1); },
  });
})();
