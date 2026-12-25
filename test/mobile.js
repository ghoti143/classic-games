// Checks layout and touch controls on phone and tablet sizes. Needs Playwright.
// Usage: node test/mobile.js [screenshot-folder]
'use strict';
const assert = require('assert'), path = require('path');
const { chromium } = require('playwright');
const SIZES = { phone: [390, 664], small: [320, 480], sideways: [750, 342], ipad: [820, 1106], 'ipad-sideways': [1180, 746] };

(async () => {
  const shots = process.argv[2], errors = [];
  const browser = await chromium.launch();
  async function open(name) {
    const [width, height] = SIZES[name];
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await context.newPage(), cdp = await context.newCDPSession(page);
    page.on('pageerror', e => errors.push(name + ': ' + e.stack));
    await page.goto('file://' + path.resolve(__dirname, '../site/index.html'));
    // Browsers deliver moves once per frame, so wait until each one has really arrived.
    await page.evaluate(() => { window.moves = 0; addEventListener('pointermove', () => { window.moves++; }); });
    const touch = async (type, ...points) => {
      const timestamp = points[0] && points[0].when ? points.shift().when : undefined;
      const before = type === 'Move' && await page.evaluate(() => window.moves);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, timestamp, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
      if (type === 'Move') await page.waitForFunction(n => window.moves > n, before, { polling: 20 });
    };
    /// Board coordinates -> screen coordinates
    const at = (x, y) => page.evaluate(([x, y]) => {
      const r = document.getElementById('screen').getBoundingClientRect(), v = Arcade.view();
      return [r.left + (x - v[0]) * r.width / v[2], r.top + (y - v[1]) * r.height / v[3]];
    }, [x, y]);
    const start = (id, players) => page.evaluate(([id, players]) => {
      Arcade.open(id); if (players) Arcade.choosePlayers(players); Arcade.chooseLevel(0); Arcade.start(); Arcade.skip(2);
    }, [id, players]);
    const shot = n => shots && page.screenshot({ path: path.join(shots, name + '-' + n + '.png') });
    return { page, touch, at, start, shot };
  }

  async function layout(name) {
    const { page, start, shot } = await open(name), problems = [];
    await shot('menu');
    for (const id of await page.evaluate(() => Arcade.games.map(g => g.id))) {
      await page.evaluate(id => Arcade.open(id), id);
      await shot(id + '-ready');
      problems.push(...await page.evaluate(id => {
        const go = document.querySelector('.go').getBoundingClientRect();
        return go.bottom > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth ? [id + ': Play button off screen by ' + Math.round(go.bottom - innerHeight)] : [];
      }, id));
      await start(id);
      await shot(id);
      problems.push(...await page.evaluate(id => {
        const out = [], box = e => e.getBoundingClientRect(), c = box(document.getElementById('screen'));
        const inside = r => r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
        if (!inside(c)) out.push(id + ': board off screen');
        const buttons = [...document.querySelectorAll('.pad button')].filter(b => b.offsetParent);
        for (const b of buttons) {
          const r = box(b);
          if (!inside(r)) out.push(id + ': button off screen ' + b.dataset.k);
          if (Math.min(r.width, r.height) < 44) out.push(id + ': button too small ' + b.dataset.k + ' ' + r.width + 'x' + r.height);
          if (r.left < c.right - 1 && r.right > c.left + 1 && r.top < c.bottom - 1 && r.bottom > c.top + 1) out.push(id + ': button covers board ' + b.dataset.k);
        }
        buttons.forEach((a, i) => buttons.slice(i + 1).forEach(b => {
          const p = box(a), q = box(b);
          if (p.left < q.right - 1 && p.right > q.left + 1 && p.top < q.bottom - 1 && p.bottom > q.top + 1) out.push(id + ': buttons overlap ' + a.dataset.k + ' ' + b.dataset.k);
        }));
        // The board must fill the space it has in one direction
        const st = box(document.getElementById('stage'));
        if (c.width < st.width * 0.85 && c.height < st.height * 0.85) out.push(id + ': board too small');
        if (st.width * st.height < innerWidth * innerHeight * 0.4) out.push(id + ': too little room for the board');
        const hud = [...document.getElementById('hud').children].map(box), music = box(document.getElementById('music'));
        if (music.bottom > c.top + 1 || hud.some(r => r.bottom > c.top + 1)) out.push(id + ': top bar covers the board');
        if (hud.some(r => !inside(r) || r.top < music.bottom && r.bottom > music.top && r.left < music.right)) out.push(id + ': scores do not fit');
        return out;
      }, id));
    }
    // Naming a score, the result, and the high score page
    const fits = async (what, sel) => {
      await shot(what);
      problems.push(...await page.evaluate(([what, sel]) => [...document.querySelectorAll(sel)].filter(e => {
        const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1;
      }).map(e => what + ' does not fit: ' + (e.textContent || e.tagName)), [what, sel]));
    };
    await page.evaluate(() => {
      Scores.saved.names = ['Mia', 'Alexander', 'Theo', 'Grandma', 'JH'];
      for (const g of Arcade.games) Scores.saved.scores[g.id + ':0'] = ['Alexander', 'Mia', 'Theo', '', 'JH'].map((n, i) => ({ n, s: g.record === 'low' ? 5 + i : 12340 - i * 100 }));
      Arcade.open('snake'); Arcade.chooseLevel(0); Arcade.start(); Arcade.skip(2);
      Arcade.finish({ score: 12300, text: 'You bumped into yourself.' });
    });
    await fits('name', '.panel button, .panel input');
    await page.locator('.names button').nth(0).tap();
    await fits('result', '.panel button, .panel td');
    await page.locator('#home').tap(); await page.locator('#showScores').tap();
    await shot('scores');
    if (await page.evaluate(() => document.getElementById('scores').scrollWidth > innerWidth)) problems.push('high score page too wide');
    await page.locator('#scoresBack').tap(); await fits('menu again', '#menu header *');
    console.log(name.padEnd(14), problems.length ? problems : 'layout ok');
    return problems;
  }

  async function controls(name) {
    const { page, touch, at, start } = await open(name);
    // Stop the frame loop, so game time only passes in Arcade.skip()
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
    await page.waitForTimeout(100);
    const get = fn => page.evaluate(fn);
    const pad = async k => { const b = await page.locator('.pad button[data-k="' + k + '"]').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const swipe = async (dx, dy) => { const [x, y] = await at(480, 300); await touch('Start', [x, y]); if (dx || dy) await touch('Move', [x + dx, y + dy]); await touch('End'); };

    // Menu, then Play, all by tapping
    await page.locator('.card').nth(1).tap(); await page.locator('.go').tap();
    assert.strictEqual(await get(() => Arcade.state()), 'count');

    await start('blocks');
    const x0 = await get(() => Arcade.game().p.x), turnBefore = await get(() => JSON.stringify(Arcade.game().p.m) + Arcade.game().p.k);
    await touch('Start', await pad('left')); assert.strictEqual(await get(() => Arcade.game().p.x), x0 - 1);
    await touch('Move', await pad('right')); assert.strictEqual(await get(() => Arcade.game().p.x), x0);   // slid across
    await get(() => Arcade.skip(1)); await touch('End');
    const far = await get(() => Arcade.game().p.x); assert(far > x0 + 1, 'holding repeats');
    await get(() => Arcade.skip(0.3)); assert.strictEqual(await get(() => Arcade.game().p.x), far, 'stops on release');
    await touch('Start', await pad('up')); await touch('End');
    if (!turnBefore.endsWith('O')) assert.notStrictEqual(await get(() => JSON.stringify(Arcade.game().p.m) + Arcade.game().p.k), turnBefore);

    // Two thumbs: move and fire together; the pause clears both
    await start('aliens');
    await get(() => { Arcade.game().walls = []; });
    const shipX = await get(() => Arcade.game().x), left = await pad('left'), fire = await pad('space');
    await touch('Start', left, fire); await get(() => Arcade.skip(0.3));
    assert(await get(() => Arcade.game().x) < shipX - 50); assert(await get(() => Arcade.game().shots.length) > 0);
    await get(() => { Arcade.pause(); Arcade.start(); Arcade.skip(2); }); await touch('End');
    const still = await get(() => Arcade.game().x); await get(() => Arcade.skip(0.5)); assert.strictEqual(await get(() => Arcade.game().x), still);

    await start('snake'); await swipe(0, 60); await get(() => Arcade.skip(0.3)); assert.strictEqual(await get(() => Arcade.game().dir), 'down');
    await start('maze'); await swipe(60, 0); await get(() => Arcade.skip(1.3)); assert.strictEqual(await get(() => Arcade.game().me.dir), 'right');
    await start('hop'); await get(() => { Arcade.game().things = []; });
    await swipe(0, 0); await get(() => Arcade.skip(0.2)); assert.strictEqual(await get(() => Arcade.game().f.r), 10, 'tap hops');
    const fx = await get(() => Arcade.game().f.x); await swipe(80, 0); assert.strictEqual(await get(() => Arcade.game().f.x), fx + 48, 'a long swipe is one hop');

    // Gestures on the board
    const c = await at(...await get(() => { const v = Arcade.view(); return [v[0] + v[2] / 2, v[1] + v[3] / 2]; }));
    const tapAt = async () => { await touch('Start', c); await touch('End'); };
    await start('blocks'); await get(() => { Arcade.game().spawn('T'); });
    const unit = await get(() => 28 * document.getElementById('screen').getBoundingClientRect().width / Arcade.view()[2]);
    const px = () => get(() => Arcade.game().p.x), from = await px();
    await touch('Start', c); await touch('Move', [c[0] - unit * 1.2, c[1]]); await touch('Move', [c[0] - unit * 2.2, c[1]]);
    assert.strictEqual(await px(), from - 2, 'slide moves a square per square'); await page.waitForTimeout(350); await touch('End');
    const t0 = await get(() => JSON.stringify(Arcade.game().p.m)); await tapAt(); assert.notStrictEqual(await get(() => JSON.stringify(Arcade.game().p.m)), t0, 'tap turns');
    await touch('Start', c); await page.waitForTimeout(600); await touch('End'); assert.strictEqual(await get(() => Arcade.game().hold), 'T', 'hold saves');
    const filled = () => get(() => Arcade.game().grid.flat().filter(Boolean).length); assert.strictEqual(await filled(), 0);
    // Finger positions with the times (ms) they happened, however slowly the test itself runs
    const drag = async (...steps) => {
      const t0 = Date.now() / 1000;
      for (const [i, [ms, dx, dy]] of steps.entries()) await touch(i ? 'Move' : 'Start', { when: t0 + ms / 1000 }, [c[0] + dx, c[1] + dy]);
      await touch('End', { when: t0 + (steps[steps.length - 1][0] + 8) / 1000 });
    };
    await drag([0, 0, 0], [300, 0, 30], [600, 0, 60]); assert.strictEqual(await filled(), 0, 'a slow slide does not drop');
    await drag([0, 0, 0], [300, 30, 0], [600, 30, 5], [640, 30, 50], [680, 30, 100]); assert.strictEqual(await filled(), 4, 'a slide ending in a flick drops');

    // Barrel Climb: walk with one thumb, jump with the other, climb a ladder
    await start('climb'); await get(() => { Arcade.game().next = 99; });
    const walk = await pad('right'), jump = await pad('space');
    await touch('Start', walk, jump); await get(() => Arcade.skip(0.1));
    assert.strictEqual(await get(() => Arcade.game().p.mode), 'jump'); assert(await get(() => Arcade.game().p.x) > 70, 'walks while jumping');
    await get(() => Arcade.skip(1)); await touch('End');
    await get(() => { Arcade.game().p.x = 255; }); await touch('Start', await pad('up')); await get(() => Arcade.skip(2)); await touch('End');
    assert.strictEqual(await get(() => Arcade.game().p.f), 1, 'climbs');
    await tapAt(); assert.strictEqual(await get(() => Arcade.game().p.mode), 'jump', 'tap jumps');

    await start('flap'); await tapAt(); assert(await get(() => Arcade.game().v) < -300, 'tap flaps');
    await start('merge'); await get(() => { const G = Arcade.game(); G.g.fill(0); G.g[0] = G.g[1] = 2; });
    await swipe(80, 0); assert.strictEqual(await get(() => Arcade.game().g[4]), 4, 'swipe joins');
    await start('checkers'); await get(() => { const G = Arcade.game(); G.tapping = G.can[0]; });
    for (const end of ['from', 'to']) {
      const spot = await at(...await page.evaluate(e => { const i = Arcade.game().tapping[e]; return [8 + (i % 8 + 0.5) * 73, 8 + (Math.floor(i / 8) + 0.5) * 73]; }, end));
      await touch('Start', spot); await touch('End');
    }
    await get(() => Arcade.skip(0.3)); assert.strictEqual(await get(() => Arcade.game().turn), 2, 'two taps make a move');

    await start('aliens'); await get(() => { Arcade.game().walls = []; }); const ax = await get(() => Arcade.game().x);
    await touch('Start', c); await touch('Move', [c[0] + 50, c[1]]); await get(() => Arcade.skip(0.1));
    assert(await get(() => Arcade.game().x) > ax + 30); assert(await get(() => Arcade.game().shots.length) > 0); await touch('End');
    assert.strictEqual(await get(() => Arcade.game().auto), false);

    await start('rocks'); await get(() => { Arcade.game().rocks.forEach(r => { r.x = r.y = 5; r.vx = r.vy = 0; }); });
    await touch('Start', c); await touch('Move', [c[0] + 60, c[1]]); await get(() => Arcade.skip(0.6)); await touch('End');
    assert(Math.abs(await get(() => Arcade.game().s.a)) < 0.05, 'points where the finger went');
    const v0 = await get(() => Arcade.game().s.vx); await tapAt(); assert(await get(() => Arcade.game().shots.length) >= 1); assert(await get(() => Arcade.game().s.vx) < v0 + 5);
    await tapAt(); assert(await get(() => Arcade.game().s.vx) > 100, 'double-tap zooms');

    await start('bricks'); const goal = await at(400, 500);
    await touch('Start', goal); await get(() => Arcade.skip(0.05));
    assert(Math.abs(await get(() => Arcade.game().px) - 400) < 3); assert(await get(() => !Arcade.game().balls[0].stuck)); await touch('End');

    await start('paddle', 2);
    const tall = await get(() => Arcade.view()[3] === 960), blue = tall ? await at(150, 900) : await at(100, 150), orange = tall ? await at(450, 60) : await at(860, 450);
    await touch('Start', blue, orange); await get(() => Arcade.skip(0.6));
    assert(await get(() => Math.abs(Arcade.game().left - 150) < 2 && Math.abs(Arcade.game().right - 450) < 2), 'two fingers, two paddles'); await touch('End');

    await start('mines');
    const sq = await get(() => { const g = Arcade.game(); return [g.x + g.s * 1.5, g.y + g.s * 1.5]; }), q = () => get(() => { const c = Arcade.game().cell(1, 1); return [!!c.open, !!c.flag]; });
    await touch('Start', await at(...sq)); await get(() => Arcade.skip(0.5)); await touch('End'); assert.deepStrictEqual(await q(), [false, true]);
    await touch('Start', await at(...sq)); await get(() => Arcade.skip(0.5)); await touch('End'); assert.deepStrictEqual(await q(), [false, false]);
    await touch('Start', await at(...sq)); await touch('End'); assert.deepStrictEqual(await q(), [true, false]);

    await start('memory'); const card = await get(() => { const g = Arcade.game(), c = g.cards[5]; return [c.x + g.w / 2, c.y + g.h / 2]; });
    await touch('Start', await at(...card)); await touch('End'); assert(await get(() => Arcade.game().cards[5].up));
    await start('four', 2); await touch('Start', await at(235, 300)); await touch('End'); await get(() => Arcade.skip(2)); assert.strictEqual(await get(() => Arcade.game().b[35]), 1);
    await start('copycat'); await get(() => { Arcade.skip(3); Arcade.game().seq = [1]; }); await touch('Start', await at(660, 300)); await touch('End'); assert.strictEqual(await get(() => Arcade.game().score), 1);

    // Leaving and coming back must not leave the music off
    await get(() => { Arcade.setAway(true); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForFunction(() => Music.name === 'menu' || Arcade.state() === 'paused', null, { polling: 20 });

    // Turning the phone on the start screen rebuilds the board; mid-game it only refits
    await get(() => Arcade.open('snake')); const shape = await get(() => Arcade.view().join());
    const [w, h] = SIZES[name]; await page.setViewportSize({ width: h, height: w }); await page.waitForTimeout(100);
    assert.notStrictEqual(await get(() => Arcade.view().join()), shape);
    console.log(name.padEnd(14), 'controls ok');
  }

  // Random touch-and-key play with the upright boards
  async function soak() {
    const { page } = await open('phone');
    console.log(await page.evaluate(() => Arcade.games.map(g => {
      let overs = 0;
      for (const n of g.two ? [1, 2] : [1]) for (const lv of [0, 2]) {
        Arcade.open(g.id); if (g.two) Arcade.choosePlayers(n); Arcade.chooseLevel(lv); Arcade.start();
        for (let i = 0; i < 300; i++) {
          const G = Arcade.game(), k = pick(['left', 'right', 'up', 'down', 'space']), v = Arcade.view();
          if (Arcade.state() === 'play') {
            if (G.key) G.key(k, DIRS[k] ? k : null, false);
            if (G.pointer) G.pointer(pick(['down', 'up', 'move']), rand(0, v[2]), rand(0, v[3]), false, 1, true);
          }
          Arcade.skip(0.2);
          if (Arcade.state() === 'over') { overs++; Arcade.start(); }
        }
      }
      return g.id + ' ' + overs;
    }).join(', ')));
  }

  // Wording follows the device
  async function wording() {
    const UA = {
      iPhone: ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1', true, /Share/, /hold/],
      Android: ['Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36', true, /browser menu/, /hold/],
      Mac: ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/16.6 Safari/605.1.15', false, /arrow keys/, /Two-finger click/],
      Windows: ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36', false, /arrow keys/, /Right-click/],
    };
    UA.iPad = [UA.Mac[0], true, /Share/, /hold/];
    for (const [name, [userAgent, hasTouch, tip, mines]] of Object.entries(UA)) {
      const page = await (await browser.newContext({ userAgent, hasTouch, isMobile: hasTouch })).newPage();
      if (name === 'iPad') await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }));
      await page.goto('file://' + path.resolve(__dirname, '../site/index.html'));
      assert.match(await page.textContent('#tip'), tip, name);
      await page.evaluate(() => Arcade.open('mines'));
      assert.match(await page.textContent('.panel table'), mines, name);
    }
    console.log('wording ok');
  }

  const results = await Promise.allSettled([...Object.keys(SIZES).map(layout), controls('phone'), controls('sideways'), soak(), wording()]);
  const failed = results.filter(r => r.status === 'rejected').map(r => r.reason.stack);
  console.log(failed.join('\n'), errors.join('\n'));
  assert(!failed.length && !errors.length && results.slice(0, 5).every(r => !r.value.length));
  await browser.close();
  console.log('ok');
})().catch(e => { console.error(e.message); process.exit(1); });
