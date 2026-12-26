// Plays every game with random input in a headless browser and checks the rules that are
// easy to break. Needs Playwright. Usage: node test/smoke.js [screenshot-folder]
'use strict';
const assert = require('assert'), os = require('os'), path = require('path');
const { chromium } = require('playwright');

(async () => {
  const shots = process.argv[2];
  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (sharpness = 1) => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: sharpness });
    p.on('pageerror', e => errors.push(e.stack));
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto('file://' + path.resolve(__dirname, '../site/index.html'));
    return p;
  };
  const page = await newPage();
  const shotOf = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
  await shotOf(page, 'menu');

  const ids = await page.evaluate(() => Arcade.games.map(g => g.id));
  assert.strictEqual(ids.length, 23);

  // Random play: 4 simulated minutes per game and level.
  // Each game gets its own page and browser context, one worker per CPU core.
  // Slowest first, and drawn at low resolution, which saves most of the time.
  const slow = ['island', 'maze', 'hop', 'marble', 'checkers', 'meteor', 'climb', 'trail', 'memory', 'commando', 'aliens'];
  const queue = [...slow, ...ids.filter(id => !slow.includes(id))];
  const worker = async () => { while (queue.length) {
    const id = queue.shift(), page = await newPage(shots ? 1 : 0.25), shot = name => shotOf(page, name);
    await page.evaluate(i => Arcade.open(i), id);
    await shot(id + '-start');
    const stats = await page.evaluate(id => {
      const out = [], info = Arcade.games.find(g => g.id === id);
      for (const players of info.two ? [1, 2] : [1]) for (const level of [0, 1, 2]) {
        Arcade.open(id); if (info.two) Arcade.choosePlayers(players); Arcade.chooseLevel(level); Arcade.start();
        let overs = 0;
        const send = (type, key) => dispatchEvent(new KeyboardEvent(type, { key, cancelable: true }));
        const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'c', 'w', 's', 'f'];
        for (let i = 0; i < 1200; i++) {
          const k = pick(keys);
          send('keydown', k); Arcade.skip(0.1);
          if (Arcade.state() === 'play' && Arcade.game().pointer) Arcade.game().pointer(pick(['down', 'move']), rand(0, 960), rand(0, 600), Math.random() < 0.1);
          Arcade.skip(0.1); send('keyup', k);
          if (Arcade.state() === 'over') { overs++; Arcade.start(); }
        }
        out.push(players + 'P ' + ['easy', 'medium', 'hard'][level] + ': ' + overs + ' overs');
      }
      return out;
    }, id);
    console.log(id.padEnd(8), stats.join(', '));
    await shot(id + '-play');
    await page.close();
  } };
  const randomPlay = Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, worker));   // the checks below run meanwhile

  // Focused checks
  const facts = await page.evaluate(() => {
    const f = {}, go = (id, lv) => { Arcade.open(id); if (Arcade.games.find(g => g.id === id).two) Arcade.choosePlayers(1); Arcade.chooseLevel(lv); Arcade.start(); Arcade.skip(2); return Arcade.game(); };

    const { MAP, START, solid } = Arcade.games.find(g => g.id === 'maze').map;
    const seen = new Set(), q = [[START.c, START.r]];
    while (q.length) {
      const [c, r] = q.pop(), k = c + ',' + r;
      if (seen.has(k) || !MAP[r] || solid(MAP[r][c])) continue;
      seen.add(k); for (const [x, y] of Object.values(DIRS)) q.push([(c + x + 23) % 23, r + y]);
    }
    f.mazeUnreachable = MAP.reduce((n, row, r) => n + [...row].filter((ch, c) => (ch === '.' || ch === 'o') && !seen.has(c + ',' + r)).length, 0);

    let g = go('blocks', 0);
    g.grid[19] = Array(10).fill('#fff'); g.grid[19][0] = null; g.grid[18][0] = null;
    g.spawn('I'); g.rotate(); while (g.fits(g.p.m, g.p.x - 1, g.p.y)) g.p.x--; g.key('space'); Arcade.skip(0.5);
    f.blocksLines = g.lines;

    g = go('snake', 1); Arcade.skip(20); f.snakeWall = Arcade.state();
    g = go('snake', 0); g.food = { c: 0, r: 0 }; Arcade.skip(20); f.snakeWrap = Arcade.state();

    g = go('mines', 0); let safe = 0;
    for (let i = 0; i < 200; i++) { const m = go('mines', 2); m.pointer('down', m.x + 5, m.y + 5); if (!m.end && m.cells[0].n === 0 && m.cells.filter(c => c.mine).length === 55) safe++; }
    f.minesFirstClickSafe = safe;

    // Computer must finish its own four and block ours, at the hardest level.
    g = go('four', 2); [35, 36, 37].forEach(i => { g.b[i] = 1; }); g.turn = 2; Arcade.skip(2); f.fourBlocks = g.b[38];
    g = go('four', 2); [35, 36, 37].forEach(i => { g.b[i] = 2; }); g.turn = 2; Arcade.skip(4); f.fourWins = Arcade.state();

    g = go('copycat', 0);
    for (let n = 0; n < 8; n++) { Arcade.skip(12); g.seq.slice().forEach(i => g.press(i)); }
    f.copycat = g.score;

    g = go('memory', 0);
    for (const c of g.cards) { if (!c.up) { g.flip(c); g.flip(g.cards.find(o => o !== c && o.face === c.face)); Arcade.skip(1); } }
    f.memory = Arcade.state() + ' ' + g.tries;

    // Barrel Climb: with no barrels, walk and climb from the start to the kitten
    g = go('climb', 0);
    const { LADDERS } = Arcade.games.find(q => q.id === 'climb').parts;
    const press = (key, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, cancelable: true }));
    for (let i = 0; i < 600 && !g.stop; i++) {
      g.next = 9;
      const goal = LADDERS.find(l => l.f === g.p.f), key = g.p.mode === 'climb' || goal && Math.abs(goal.x - g.p.x) < 9 ? 'ArrowUp' : goal && goal.x < g.p.x ? 'ArrowLeft' : 'ArrowRight';
      press(key, true); Arcade.skip(0.1); press(key, false);
    }
    f.climbWon = !!(g.stop && g.stop.won); Arcade.skip(2); f.climbStage = g.stage;
    // A well-timed jump clears a barrel at every speed, standing still
    f.climbJumps = [0, 1, 2].map(lv => {
      g = go('climb', lv); g.next = 99; g.p.x = 300; g.barrels = [{ x: 150, y: 610, f: 0, a: 0, vy: 0, mode: 'roll' }];
      let ok = 0;
      const speed = [105, 140, 170][lv];
      for (let lead = 10; lead < 90; lead += 4) {
        g.place(); g.next = 99; g.p.x = 300; g.barrels = [{ x: 300 - lead, y: 610, f: 0, a: 0, vy: 0, mode: 'roll' }]; g.lives = 9; g.stop = null;
        g.jump(); Arcade.skip(100 / speed + 0.4); if (!g.stop) ok++;
      }
      return ok >= 4;
    }).join();
    // Hammer smashes
    g = go('climb', 0); g.next = 99; g.hammer = 5; g.barrels = [{ x: 20, y: 610, f: 0, a: 0, vy: 0, mode: 'roll' }]; Arcade.skip(0.5); f.hammer = g.barrels.length + ' ' + g.score;

    const { squash } = Arcade.games.find(q => q.id === 'merge').parts;
    f.merge = [[2, 2, 2, 2], [2, 0, 2, 4], [4, 2, 2, 0], [2, 2, 4, 0]].map(l => squash(l).out.join('') + ':' + squash(l).points).join(' ');

    // Checkers: seven first moves; captures are forced; a double jump is one turn; full games end
    const ck = Arcade.games.find(q => q.id === 'checkers').parts;
    g = go('checkers', 2); f.checkersOpen = ck.moves(g.b, 1).length;
    g.b = Array(64).fill(0); g.b[44] = 1; g.b[35] = 2; g.b[17] = 2; g.b[56] = 1; g.b[5] = 2; g.refresh();
    f.checkersForced = g.can.map(m => m.from + '>' + m.to).join();
    g.tapSquare(44); g.tapSquare(26); Arcade.skip(0.3); f.checkersAgain = g.turn + ' ' + g.can.map(m => m.to).join(); g.tapSquare(8); Arcade.skip(0.3);
    f.checkersAfter = g.turn + ' ' + g.b.filter(v => v === 2).length;
    let slow = 0, ended = 0;
    for (let n = 0; n < 3; n++) {
      g = go('checkers', 2);
      for (let i = 0; i < 400 && Arcade.state() === 'play'; i++) {
        if (g.mine) { const m = pick(g.can); g.tapSquare(m.from); g.tapSquare(m.to); }
        const t = performance.now(); Arcade.skip(0.5); slow = Math.max(slow, performance.now() - t);
      }
      if (Arcade.state() === 'over') ended++;
    }
    f.checkersEnded = ended; f.checkersQuick = slow < 700 || slow;

    // Flappy Bee: a simple pilot can get through on every level
    f.flap = [0, 1, 2].map(lv => {
      g = go('flap', lv); g.flap();
      for (let i = 0; i < 1500 && Arcade.state() === 'play' && !g.dead; i++) {
        const p = g.posts.find(q => q.x + 74 > g.x - 20), aim = p && p.x < g.x + 230 ? p.y : g.last;
        if (g.y > aim + g.gap * 0.22) g.flap();
        Arcade.skip(1 / 60);
      }
      return g.score >= 8 || g.score;
    }).join();

    // Fox Run: a simple runner that cannot be hurt gets from the start to the flag on every level
    const fox = Arcade.games.find(q => q.id === 'fox').parts, foxPress = (key, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, cancelable: true }));
    f.foxPieces = Object.entries(fox.PIECES).filter(([, p]) => p.some(r => r.length !== 16)).map(([n]) => n).join();
    f.foxStuck = fox.LEVELS.map((L, i) => {
      g = go('fox', 1); g.at = i; g.load(); g.hurt = () => {}; g.enemies = g.enemies.filter(e => e.k !== 'b');
      const lives = g.lives; foxPress('ArrowRight', true); let was = 0, still = 0;
      for (let n = 0; n < 9000 && !g.won && Arcade.state() === 'play'; n++) {
        const m = g.me, c = Math.floor((m.x + 30) / 40), r = Math.floor(m.y / 40), hole = m.ground && ![r, r + 1, r + 2, r + 3, r + 4].some(q => g.solid(c, q) || g.tile(c, q) === '-');
        still = Math.abs(m.x - was) < 0.5 ? still + 1 : 0; was = m.x;
        if (m.ground && (hole || still > 3)) { foxPress(' ', false); foxPress(' ', true); }
        Arcade.skip(1 / 60);
      }
      foxPress(' ', false); foxPress('ArrowRight', false);
      return g.won ? (g.lives < lives ? L.name + ' lost ' + (lives - g.lives) : '') : L.name + ' stuck at ' + Math.round(g.me.x / 40) + ' lives ' + g.lives;
    }).filter(Boolean).join('; ');
    // Stomping: a walker goes flat; the boss takes 4 hits on Medium, and guards the flag
    g = go('fox', 1); g.enemies = [{ k: 'e', x: 300, y: 520, x0: 300, dir: -1, vy: 0, hp: 1, t: 1 }]; Object.assign(g.me, { x: 300, y: 440, vy: 100 }); Arcade.skip(0.7); f.foxStomp = g.enemies.length + ' ' + g.lives;
    g.lives = 1; g.me.y = 700; Arcade.skip(2); f.foxOver = Arcade.state();
    g = go('fox', 1); g.at = 5; g.load(); const king = g.enemies.find(e => e.k === 'b'); let hits = 0;
    g.me.x = g.goal.x + 5; Arcade.skip(0.1); f.foxGuard = !g.won;
    while (g.enemies.includes(king) && hits < 9) { king.up = false; king.t = 9; king.hurt = 0; Object.assign(g.me, { x: king.x, y: king.y - 90, vy: 200 }); g.safe = 9; Arcade.skip(0.15); hits++; }
    f.foxBoss = hits;

    // Island Builders: the board is right, and computers can finish whole games by the rules
    g = go('island', 1);
    f.island = [g.hexes.length, g.verts.length, g.edges.length, g.edges.filter(e => e.coast).length, g.ports.length].join();
    f.islandGames = [0, 1, 2].map(lv => {
      let done = 0, rounds = [];
      for (let n = 0; n < 4; n++) {
        g = go('island', lv); g.humans = 0; g.refresh();
        for (let i = 0; i < 4000 && Arcade.state() === 'play'; i++) {
          Arcade.skip(0.5);
          if (g.p.some(q => q.hand.some(v => v < 0 || v % 1)) || [0, 1, 2].some(p => g.count(p, 'road') > 15 || g.count(p, 'house') > 5 || g.count(p, 'city') > 4)) return 'broken';
          if (g.build.some((b, v) => b && g.verts[v].adj.some(a => g.build[a]))) return 'too close';
        }
        if (Arcade.state() === 'over') done++; rounds.push(g.round);
      }
      return done === 4 ? 'ok' : done + ' of 4, rounds ' + rounds;
    }).join(); window.islandRounds = g.round;
    // Longest road: five in a row counts, an enemy house in the middle cuts it
    g = go('island', 1); g.build.fill(null); g.roads.fill(-1);
    const hx = g.hexes[9].verts, edge = (a, b) => g.edges.findIndex(e => e.a === a && e.b === b || e.a === b && e.b === a);
    for (let i = 0; i < 5; i++) g.roads[edge(hx[i], hx[i + 1])] = 0;
    g.measure(); f.islandRoad = g.p[0].road + ' ' + g.longest; g.build[hx[2]] = { p: 1, city: false }; g.measure(); f.islandRoad += ' ' + g.p[0].road + ' ' + g.longest;
    // A person's turn through the real buttons: setup, roll, build a road, swap with the harbor, end
    g = go('island', 0);
    const tapBtn = l => { const b = g.buttons.find(q => q.label === l); g.pointer('down', b.x, b.y); }, tapSpot = () => g.pointer('down', g.spots[0].x, g.spots[0].y);
    for (let i = 0; i < 400 && g.order.length; i++) { if (g.spots.length) tapSpot(); Arcade.skip(0.2); }
    for (let i = 0; i < 50 && g.phase !== 'roll'; i++) Arcade.skip(0.2);
    g.p[0].hand = [6, 1, 0, 0, 0]; g.land = function (n) { this.phase = 'main'; this.actor = this.turn; this.refresh(); };
    tapBtn('Roll'); Arcade.skip(1); tapBtn('road'); const roadsWere = g.count(0, 'road'); tapSpot();
    f.islandTurn = g.count(0, 'road') - roadsWere + ' ' + g.p[0].hand.join('');
    const rate = g.rate(0, 0); tapBtn('trade'); tapBtn('wood'); tapBtn('ore'); tapBtn('Harbor'); f.islandSwap = g.p[0].hand[4] + ' ' + (g.p[0].hand[0] === 5 - rate);
    tapBtn('End turn'); f.islandNext = g.turn;

    go('aliens', 0); dispatchEvent(new Event('blur')); f.blur = Arcade.state();
    return f;
  });
  await randomPlay;
  assert.deepStrictEqual(errors, []);
  console.log(facts);
  assert.deepStrictEqual(facts, { mazeUnreachable: 0, blocksLines: 1, snakeWall: 'over', snakeWrap: 'play', minesFirstClickSafe: 200, fourBlocks: 1 + 1, fourWins: 'over', copycat: 8, memory: 'over 6', blur: 'paused',
    climbWon: true, climbStage: 1, climbJumps: 'true,true,true', hammer: '0 200', merge: '4400:8 4400:4 4400:4 4400:4',
    checkersOpen: 7, checkersForced: '44>26', checkersAgain: '1 8', checkersAfter: '2 1', checkersEnded: 3, checkersQuick: true, flap: 'true,true,true',
    foxPieces: '', foxStuck: '', foxStomp: '0 4', foxOver: 'over', foxGuard: true, foxBoss: 4,
    island: '19,54,72,30,9', islandGames: 'ok,ok,ok', islandRoad: '5 0 3 null', islandTurn: '1 50000', islandSwap: '1 true', islandNext: 1 });
  assert.deepStrictEqual(errors, []);

  // Music: right tune in the right place, its own switch, and quiet whenever play stops.
  const tab = await newPage(), playing = () => tab.evaluate(() => Music.name);
  const soon = name => tab.waitForFunction(n => Music.name === n, name, { timeout: 3000 });
  await tab.click('#menuSound'); await soon('menu');   // effects off, music unaffected
  for (const id of ids) {
    const tune = await tab.evaluate(i => { Arcade.open(i); Arcade.start(); return Arcade.games.find(g => g.id === i).music; }, id);
    await soon(tune);
  }
  await tab.evaluate(() => { Arcade.open('snake'); Arcade.start(); }); await soon('playful');
  await tab.evaluate(() => Arcade.pause()); assert.strictEqual(await playing(), null);
  await tab.keyboard.press('Space'); await soon('playful');
  await tab.evaluate(() => Arcade.setAway(true)); assert.strictEqual(await playing(), null);
  await tab.evaluate(() => { Arcade.setAway(false); Arcade.showMenu(); }); await soon('menu');
  await tab.evaluate(() => Arcade.setAway(true)); await tab.waitForTimeout(250); assert.strictEqual(await playing(), null);
  await tab.evaluate(() => Arcade.setAway(false)); await soon('menu');
  await tab.click('#menuMusic'); assert.strictEqual(await playing(), null);
  await tab.reload(); await tab.keyboard.press('ArrowRight'); await tab.waitForTimeout(250);
  assert.deepStrictEqual(await tab.evaluate(() => [Music.on, Sound.muted, Music.name]), [false, true, null]);

  // High scores and names
  const kid = await newPage(), at = fn => kid.evaluate(fn), text = sel => kid.textContent(sel);
  await at(() => { localStorage.setItem('classic-games', JSON.stringify({ muted: true, level: { snake: 1 }, best: { 'snake:1': 30, 'paddle:0': 2 } })); });
  await kid.reload();
  const play = (id, lv, result) => kid.evaluate(([id, lv, result]) => {
    Arcade.open(id); if (Arcade.games.find(g => g.id === id).two) Arcade.choosePlayers(1); Arcade.chooseLevel(lv); Arcade.start(); Arcade.skip(2); Arcade.finish(result);
  }, [id, lv, result]);
  const list = (id, lv) => kid.evaluate(([id, lv]) => Scores.list(Arcade.games.find(g => g.id === id), lv).map(e => (e.n || '?') + e.s).join(' '), [id, lv]);
  assert.strictEqual(await list('snake', 1), '?30', 'old best is kept');
  await play('snake', 1, { score: 50 });
  assert.match(await text('.panel'), /New best! Who played/);
  assert.strictEqual(await list('snake', 1), '?50 ?30', 'saved before anyone types');
  await kid.waitForTimeout(950);
  await kid.keyboard.press('Space'); await kid.keyboard.press('Enter');
  assert.match(await text('.panel'), /Who played/, 'mashing Space does not skip the name');
  await kid.keyboard.type(' Mia p');
  await kid.keyboard.press('Enter');
  assert.strictEqual(await list('snake', 1), 'Mia p50 ?30'); assert.match(await text('.board .mine'), /Mia p50/);
  await play('snake', 1, { score: 40 }); await kid.fill('input', '<b>Al</b>exander'); await kid.click('.type button');
  assert.strictEqual(await list('snake', 1), 'Mia p50 <b>Al</b>e40 ?30');
  await play('snake', 1, { score: 40 }); await kid.fill('input', 'mia P'); await kid.click('.type button');
  assert.strictEqual(await list('snake', 1), 'Mia p50 <b>Al</b>e40 Mia p40 ?30', 'same kid, ties go below');
  await play('snake', 1, { score: 60 }); await kid.waitForTimeout(950); await kid.keyboard.press('ArrowRight'); await kid.waitForTimeout(520); await kid.keyboard.press('Space');
  assert.strictEqual(await list('snake', 1), '<b>Al</b>e60 Mia p50 <b>Al</b>e40 Mia p40 ?30');
  assert.strictEqual(await at(() => Arcade.state()), 'over', 'choosing a name does not restart the game');
  await play('snake', 1, { score: 30 }); assert(!/Who played/.test(await text('.panel'))); assert.strictEqual(await kid.locator('.board tr').count(), 5);
  await play('snake', 1, { score: 0 }); assert(!/Who played/.test(await text('.panel')));
  await play('memory', 0, { win: true, score: 9 }); await kid.locator('.names button').nth(0).click();
  await play('memory', 0, { win: true, score: 7 }); await kid.locator('.names button').nth(1).click();
  assert.strictEqual(await list('memory', 0), 'Mia p7 <b>Al</b>e9', 'fewest first');
  await play('mines', 0, { win: false, score: 3 }); assert.strictEqual(await list('mines', 0), '');
  await play('paddle', 0, { win: true }); await kid.click('.names button >> nth=0'); await play('paddle', 0, { win: true }); await kid.click('.names button >> nth=0');
  await play('paddle', 0, { win: false }); assert.match(await text('#hud'), /Wins4/);
  assert.strictEqual(await list('paddle', 0), '?2 Mia p2');
  await kid.reload(); assert.strictEqual(await list('paddle', 0), '?2 Mia p2', 'still there after a reload');
  await kid.click('#showScores'); assert.match(await text('#boards'), /Mia p/); await kid.keyboard.press('ArrowRight'); assert.match(await text('#boards'), /60/);
  if (shots) await kid.screenshot({ path: path.join(shots, 'scores.png') });
  await kid.keyboard.press('Escape'); assert.strictEqual(await at(() => Arcade.state()), 'menu');

  // Every bar has eight steps, and the busiest bar text fits the smallest window.
  assert(await tab.evaluate(() => Object.values(TUNES).every(t => Music.compile(t).length === 128)));
  await tab.setViewportSize({ width: 1040, height: 632 });
  const fit = await tab.evaluate(() => {
    Arcade.open('bricks'); const g = Arcade.game(); g.score = 88888; g.show();
    const small = document.createElement('div'); small.textContent = 'Best 88888'; document.getElementById('hud').append(small);
    const box = [...document.getElementById('hud').children].map(e => e.getBoundingClientRect());
    return [box[0].left - document.getElementById('music').getBoundingClientRect().right, 1040 - 180 - box[box.length - 1].right];
  });
  console.log('room beside the scores:', fit);
  assert(fit.every(v => v >= 0));
  assert.deepStrictEqual(errors, []);
  await browser.close();
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
