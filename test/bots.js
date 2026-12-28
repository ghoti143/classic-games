// Simple bots play the longer games, to prove they can be finished. Needs Playwright.
// Usage: node test/bots.js
'use strict';
const assert = require('assert'), path = require('path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch(), errors = [];
  async function run(name, fn) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', e => errors.push(name + ': ' + e.stack));
    await page.goto('file://' + path.resolve(__dirname, '../site/index.html'));
    await page.evaluate(() => {
      window.go = (id, level, players) => { Arcade.open(id); if (players) Arcade.choosePlayers(players); Arcade.chooseLevel(level); Arcade.start(); Arcade.skip(2); return Arcade.game(); };
      window.hold = (key, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key, cancelable: true }));
    });
    const result = await page.evaluate(fn);
    console.log(name.padEnd(9), JSON.stringify(result));
    await page.close();
    return result;
  }

  const [birds, trail, marble, commando, swarm, meteor] = await Promise.all([
    // Bird Haven through its real buttons, pressed at random: one player on each level, then two.
    // No card may be lost or doubled, and nothing may go below zero.
    run('birds', () => [[0, 1], [1, 1], [2, 1], [1, 2]].map(([level, players]) => {
      const g = go('birds', level, players), { BIRDS } = Arcade.games.find(q => q.id === 'birds').parts; g.draw = () => {}; let bad = '';
      for (let i = 0; i < 9000 && Arcade.state() === 'play'; i++) {
        const z = g.zones.filter(q => q.on), good = z.filter(q => /^Play/.test(q.label || '')); if (z.length) { const q = good.length ? pick(good) : pick(z); g.pointer('down', q.x + q.w / 2, q.y + q.h / 2); }
        Arcade.skip(z.length ? 0.03 : 0.2);
        const all = [...g.deck, ...g.gone, ...g.tray.filter(c => c !== null), ...g.p[0].hand, ...g.p[1].hand, ...g.birds(0).map(b => b.id), ...g.birds(1).map(b => b.id)];
        if (all.length !== 48 || new Set(all).size !== 48) bad = 'cards'; if (g.p.some(q => q.food.some(f => !(f >= 0)) || q.rows.some(r => r.length > 5 || r.some(b => b.eggs < 0 || b.eggs > BIRDS[b.id].eggs)))) bad = 'food or eggs';
      }
      return bad || Arcade.state() + ' ' + g.won.length;
    })),
    // Buys the suggested supplies, presses the yellow button, hunts when food is low
    run('trail', () => [0, 1, 2].map(level => {
      let alive = 0, over = 0, bad = '';
      for (let n = 0; n < 8; n++) {
        const g = go('trail', level); g.pack(); let hunted = 0;
        for (let i = 0; i < 6000 && Arcade.state() === 'play'; i++) {
          if (g.mode === 'travel' && g.bag.food < 110 && g.bag.bullets > 5 && g.day > hunted + 4) { hunted = g.day; g.camp(); g.hunt(); }
          else if (g.mode === 'hunt') { const a = g.herd.find(q => !q.down && q.k !== 'rabbit' && q.x > 50 && q.x < 900); if (a && g.meat < 200) g.pointer('down', a.x + (i % 2) * 70, a.y - a.h / 2); Arcade.skip(0.35); }
          else if (g.mode === 'raft') { const r = g.rocks.find(q => q.x > 100 && q.x < 480 && Math.abs(q.y - g.ry) < 75); if (r) g.steer = r.y > g.ry ? r.y - 100 : r.y + 100; Arcade.skip(0.1); }
          else if (g.buttons.length && g.mode !== 'travel') { g.press(g.buttons.find(b => b.main && b.on) || g.buttons.find(b => b.on)); Arcade.skip(0.05); }
          else Arcade.skip(0.3);
          if (g.money < 0 || Object.values(g.bag).some(v => v < 0 || v % 1) || g.people.some(p => p.hp !== p.hp)) bad = g.mode + JSON.stringify(g.bag);
        }
        over += Arcade.state() === 'over'; alive += g.alive.length;
      }
      return { over, alive, bad };
    })),
    // Rolls to the flag by the shortest way
    run('marble', () => Arcade.games.find(g => g.id === 'marble').parts.TRACKS.map((t, i) => {
      const g = go('marble', 1); g.at = i; g.left = 0; g.load(); g.slimes = [];
      const T = g.track, start = g.left, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], goal = t.goal.map(Math.floor).join(), dist = new Map([[goal, 0]]), open = [goal];
      while (open.length) {
        const k = open.shift(), c = T.cells.get(k);
        for (const [dx, dy] of SIDES) {
          const nk = (c.x + dx) + ',' + (c.y + dy), n = T.cells.get(nk); if (!n || dist.has(nk)) continue;
          const ex = c.x + 0.5 + dx / 2, ey = c.y + 0.5 + dy / 2, from = T.height(n, ex, ey), to = T.height(c, ex, ey);
          if (to <= from + 0.3 && from - to < 3.5) { dist.set(nk, dist.get(k) + 1); open.push(nk); }
        }
      }
      let steps = 0;
      for (; steps < 60 * 90 && g.done === null && Arcade.state() === 'play'; steps++) {
        const m = g.m, c = T.cell(m.x, m.y);
        if (c) {
          let to = c; for (const [dx, dy] of SIDES) { const k = (c.x + dx) + ',' + (c.y + dy); if (dist.has(k) && dist.get(k) < dist.get(to.x + ',' + to.y)) to = T.cells.get(k); }
          const vx = (to.x + 0.5 - m.x) * 3.2 - m.vx, vy = (to.y + 0.5 - m.y) * 3.2 - m.vy;
          hold('ArrowRight', vx - vy > 0.5); hold('ArrowLeft', vx - vy < -0.5); hold('ArrowDown', vx + vy > 0.5); hold('ArrowUp', vx + vy < -0.5);
        }
        Arcade.skip(1 / 60);
      }
      return g.done !== null && steps / 60 < start ? 'ok' : t.name + ' stuck at ' + g.m.x + ',' + g.m.y;
    })),
    // Runs right, shooting and jumping, with lives to spare
    run('commando', () => {
      const { STAGES, PIECES } = Arcade.games.find(g => g.id === 'commando').parts;
      const wrong = Object.entries(PIECES).filter(([, p]) => p.some(r => r.length !== 16)).map(([n]) => n); if (wrong.length) return wrong;
      return STAGES.map((s, i) => {
        const g = go('commando', 1, 1); g.at = i; g.load(); const m = g.men[0]; m.lives = 99;
        const jump = () => { hold(' ', false); hold(' ', true); }; hold('ArrowRight', true); hold('f', true); let was = 0, still = 0;
        for (let n = 0; n < 60 * 240 && !g.won && Arcade.state() === 'play'; n++) {
          if (g.boss) {
            const [x, y] = g.core(); hold('ArrowUp', y < m.y - 120 && Math.abs(x - m.x) < 260); hold('ArrowLeft', m.x > x - 60); hold('ArrowRight', m.x < x - 330); if (n % 50 === 0) jump();
          } else {
            const c = Math.floor((m.x + 28) / 40), r = Math.floor(m.y / 40), hole = m.ground && ![0, 1, 2, 3, 4, 5, 6, 7].some(q => g.solid(c, r + q) || g.tile(c, r + q) === '-');
            still = Math.abs(m.x - was) < 0.5 ? still + 1 : 0; was = m.x; if (m.ground && (hole || still > 4)) jump();
          }
          Arcade.skip(1 / 60);
        }
        for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'f', ' ']) hold(k, false);
        return g.won ? 'ok' : s.name + ' stuck at ' + Math.round(m.x / 40);
      });
    }),
    // Nobody at the controls: the game must end. With a decent shot, waves must pass.
    run('swarm', () => { let g = go('swarm', 1); for (let i = 0; i < 400 && Arcade.state() === 'play'; i++) Arcade.skip(0.5); const idle = Arcade.state(); g = go('swarm', 0); hold(' ', true); for (let i = 0; i < 1500 && g.wave < 5; i++) { g.lives = 9; const t = g.foes.find(f => f.x > 0 && f.x < 960 && !f.dead) || g.big; if (t) g.x = t.x; Arcade.skip(0.1); } hold(' ', false); return [idle, g.wave]; }),
    run('meteor', () => { let g = go('meteor', 1); for (let i = 0; i < 800 && Arcade.state() === 'play'; i++) Arcade.skip(0.5); const idle = Arcade.state(); g = go('meteor', 0); for (let i = 0; i < 1000 && g.wave < 4; i++) { const t = g.bombs.filter(b => b.y > 120).sort((a, b) => b.y - a.y)[0]; if (t && i % 3 === 0) g.pointer('down', t.x + t.vx * 0.55, t.y + t.vy * 0.55); Arcade.skip(0.2); } return [idle, g.wave]; }),
  ]);
  await browser.close();
  assert.deepStrictEqual(errors, []);
  assert.deepStrictEqual(birds, Array(4).fill('over 4'));
  assert(trail.every(r => r.over === 8 && !r.bad), 'every trip ends, and no supplies go below zero');
  assert(trail[0].alive > 28 && trail[2].alive > 4, 'Easy is kind and Hard is possible');
  assert(marble.every(r => r === 'ok')); assert(commando.every(r => r === 'ok'));
  assert.deepStrictEqual(swarm, ['over', 5]); assert.deepStrictEqual(meteor, ['over', 4]);
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
