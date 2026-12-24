'use strict';
(() => {
  const PW = 16, R = 10, GOAL = 7, LX = 36, RX = 960 - 36 - PW;

  class Game {
    constructor(env) {
      this.env = env;
      this.ph = env.players === 2 ? env.byLevel(130, 105, 80) : env.byLevel(140, 110, 90);
      this.left = 300; this.right = 300; this.score = [0, 0];
      this.fx = new Particles(); this.mouse = null; this.finger = [null, null]; this.aim = 0;
      this.serve(Math.random() < 0.5 ? -1 : 1);
      this.show();
    }
    show() {
      const [a, b] = this.score;
      this.env.hud(this.env.players === 2 ? { Left: a, Right: b } : { You: a, Computer: b });
    }
    serve(side) {
      this.speed = this.env.byLevel(330, 430, 540);
      const a = rand(-0.5, 0.5);
      this.ball = { x: 480, y: rand(200, 400), vx: Math.cos(a) * side, vy: Math.sin(a) };
      this.wait = 0.8;
    }
    // Upright screens show the table turned a quarter: the left player is at the bottom.
    pointer(type, x, y, second, id, touch) {
      if (type === 'up' || type === 'cancel') return;
      if (this.env.tall) [x, y] = [960 - y, x];
      if (this.env.players === 1) this.mouse = y;
      else if (touch) this.finger[x < 480 ? 0 : 1] = y;
    }
    update(dt) {
      const e = this.env, h = this.ph / 2, V = 520 * dt;
      this.fx.update(dt);
      const axis = (u, d) => (d ? 1 : 0) - (u ? 1 : 0);
      if (e.players === 2) {
        const [a, b] = this.finger, l = axis(e.raw('w'), e.raw('s')), r = axis(e.raw('up'), e.raw('down'));
        if (l) this.finger[0] = null;
        if (r) this.finger[1] = null;
        this.left += l ? l * V : a === null ? 0 : clamp(a - this.left, -V * 2.5, V * 2.5);
        this.right += r ? r * V : b === null ? 0 : clamp(b - this.right, -V * 2.5, V * 2.5);
      } else {
        const m = axis(e.held('up') || e.tall && e.held('left'), e.held('down') || e.tall && e.held('right'));
        if (m) { this.left += m * V; this.mouse = null; }
        else if (this.mouse !== null) this.left += clamp(this.mouse - this.left, -V * 2, V * 2);
        // The computer only chases once the ball is coming, and never aims perfectly.
        const b = this.ball, chasing = b.vx > 0 && b.x > e.byLevel(480, 300, 120);
        const goal = chasing ? b.y + this.aim : 300, max = e.byLevel(190, 290, 430) * dt;
        this.right += clamp(goal - this.right, -max, max);
      }
      this.left = clamp(this.left, h, 600 - h); this.right = clamp(this.right, h, 600 - h);
      if ((this.wait -= dt) > 0) return;

      const b = this.ball, steps = Math.ceil(this.speed * dt / 6);
      for (let i = 0; i < steps; i++) {
        b.x += b.vx * this.speed * dt / steps; b.y += b.vy * this.speed * dt / steps;
        if (b.y < R && b.vy < 0 || b.y > 600 - R && b.vy > 0) { b.vy *= -1; Sound.tick(); }
        if (b.vx < 0 && b.x - R < LX + PW && b.x > LX) this.bounce(this.left, 1, LX + PW + R);
        if (b.vx > 0 && b.x + R > RX && b.x < RX + PW) this.bounce(this.right, -1, RX - R);
      }
      if (b.x < -20 || b.x > 980) {
        const who = b.x < 0 ? 1 : 0;
        this.score[who]++; this.show();
        this.fx.burst(clamp(b.x, 10, 950), b.y, who ? C.orange : C.blue, 26);
        if (this.score[who] === GOAL) {
          if (e.players === 2) e.over({ win: true, title: who ? 'Right wins!' : 'Left wins!', text: this.score.join(' to ') });
          else e.over({ win: !who, title: who ? 'The computer wins' : 'You win!', text: this.score.join(' to ') });
          return;
        }
        Sound.bad();
        this.serve(who ? -1 : 1);
      }
    }
    bounce(paddle, side, x) {
      const b = this.ball, off = (b.y - paddle) / (this.ph / 2 + R);
      if (Math.abs(off) > 1) return;
      const a = off * 0.95;
      b.vx = Math.cos(a) * side; b.vy = Math.sin(a); b.x = x;
      this.speed = Math.min(this.speed * 1.045, 950);
      const miss = this.env.byLevel(85, 62, 50);
      this.aim = rand(-miss, miss);
      this.fx.burst(b.x, b.y, C.cream, 6); Sound.blip();
    }
    draw(ctx) {
      const tall = this.env.tall;
      Draw.bg(ctx, '#1b2440');
      ctx.save();
      if (tall) ctx.transform(0, -1, 1, 0, 0, 960);
      ctx.fillStyle = '#2c3862';
      for (let y = 8; y < 600; y += 40) ctx.fillRect(476, y, 8, 24);
      if (!tall) this.score.forEach((n, i) => Draw.text(ctx, n, 370 + i * 220, 80, 90, '#3d4c80'));
      Draw.box(ctx, LX, this.left - this.ph / 2, PW, this.ph, 8, C.blue);
      Draw.box(ctx, RX, this.right - this.ph / 2, PW, this.ph, 8, C.orange);
      Draw.circle(ctx, this.ball.x, this.ball.y, R, C.cream);
      this.fx.draw(ctx);
      ctx.restore();
      if (tall) this.score.forEach((n, i) => Draw.text(ctx, n, 540, 590 - i * 220, 90, '#3d4c80'));
    }
  }

  Arcade.register({
    id: 'paddle', music: 'action', name: 'Paddle Duel', color: C.blue, action: true, two: true, record: 'wins',
    goal: 'Hit the ball past the other paddle. First to 7 wins!',
    keys: n => n === 2 ? [['W and S', 'left player'], ['↑ and ↓', 'right player']] : [['↑ and ↓', 'move'], ['Mouse', 'works too']],
    touch: (n, tall) => [['Slide', n === 2 ? 'each player slides a finger on their own side' : 'slide your finger to move'], ['You are', n === 2 ? (tall ? 'blue at the bottom, orange at the top' : 'blue on the left, orange on the right') : 'the blue paddle']],
    view: env => env.tall ? [0, 0, 600, 960] : null,
    notes: ['Big paddles, slow ball.', 'A fair fight.', 'Small paddles, fast ball.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = '#1b2440'; ctx.fillRect(0, 0, 320, 200);
      ctx.fillStyle = '#3d4c80'; for (let y = 6; y < 200; y += 32) ctx.fillRect(156, y, 8, 18);
      Draw.box(ctx, 28, 80, 16, 80, 8, C.blue); Draw.box(ctx, 276, 36, 16, 80, 8, C.orange);
      [[110, 128, 0.15], [140, 116, 0.3], [170, 104, 0.5]].forEach(([x, y, a]) => { ctx.globalAlpha = a; Draw.circle(ctx, x, y, 12, C.cream); });
      ctx.globalAlpha = 1; Draw.circle(ctx, 200, 92, 13, C.cream);
    },
  });
})();
