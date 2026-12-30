// Saves and reopens every game that can be saved, and walks through the save screens.
// Needs Playwright. Usage: node test/saves.js [screenshot-folder]
'use strict';
const assert = require('assert'), path = require('path');
const { chromium, devices } = require('playwright');

(async () => {
  const browser = await chromium.launch(), errors = [], url = 'file://' + path.resolve(__dirname, '../site/index.html'), shots = process.argv[2];
  const open = async options => { const c = await browser.newContext(options), p = await c.newPage(); p.on('pageerror', e => errors.push(e.stack)); await p.goto(url); return p; };
  const text = p => p.textContent('.panel');

  // Every game: play at random, save, reload the page, reopen. Nothing may change on the way.
  async function trip() {
    const page = await open({ viewport: { width: 1280, height: 800 } }), out = [];
    const games = await page.evaluate(() => Arcade.games.filter(g => g.saves).map(g => [g.id, !!g.two]));
    for (const [id, two] of games) for (const players of two ? [1, 2] : [1]) {
      const before = await page.evaluate(([id, players, two]) => {
        Arcade.open(id); if (two) Arcade.choosePlayers(players); Arcade.chooseLevel(1); Arcade.start(); Arcade.skip(2);
        const g = Arcade.game(), info = Arcade.games.find(q => q.id === id);
        if (id === 'trail') { g.pack(); g.leave(); g.happen = () => {}; }
        for (let i = 0, n = { mines: 1, merge: 20 }[id] || 150; i < n && Arcade.state() === 'play'; i++) {
          if (g.lives !== undefined) g.lives = 3; if (g.men) g.men.forEach(m => { m.lives = 3; });
          const b = g.buttons && g.buttons.filter(q => q.on)[0]; if (id !== 'trail' || g.mode !== 'travel') { if (b && g.press) g.press(b); }
          if (g.spots && g.spots.length) g.pointer('down', g.spots[0].x, g.spots[0].y); else if (g.pointer && !b) g.pointer('down', rand(0, 960), rand(0, 600));
          if (g.key && !b) { const d = pick(['left', 'right', 'up', 'down']); g.key(d, d, false); } Arcade.skip(0.2);
        }
        if (Arcade.state() !== 'play') return 'ended';
        // Games with levels: jump ahead, as if a few had been finished
        if (info.saves.at) { const k = g.stage !== undefined ? 'stage' : g.wave !== undefined ? 'wave' : 'at'; g[k] = 2; if (g.next && k === 'wave') { g.wave = 1; g.next(); } else g.load(); Arcade.skip(0.05); }
        for (let i = 0; i < 40 && !info.saves.get(g); i++) Arcade.skip(0.1);
        Arcade.pause();
        return null;
      }, [id, players, two]);
      if (before) { out.push(id + ' ' + before); continue; }
      await page.click('text=Save game'); await page.fill('input', 'Mia'); await page.click('.type button');
      assert.match(await text(page), /Saved for Mia/, id);
      const data = await page.evaluate(id => Saves.find(id, 'Mia').d, id);
      await page.reload(); await page.evaluate(id => Arcade.open(id), id);
      await page.click('text=1 saved game'); await page.click('.save .open');
      const now = await page.evaluate(id => { const i = Arcade.games.find(g => g.id === id), d = i.saves.get(Arcade.game()); return [d, Arcade.game().env.players, Arcade.game().env.level, Arcade.slot()]; }, id);
      // Mine Finder's clock may already have moved a little
      if (id === 'mines') { assert(now[0].time >= data.time && now[0].time < data.time + 1); now[0].time = data.time; }
      assert.deepStrictEqual(now, [data, players, 1, 'Mia'], id);
      await page.evaluate(id => { Arcade.skip(8); Arcade.showMenu(); Saves.remove(id, 'Mia'); }, id); out.push(id + (two ? players : ''));
    }
    console.log('reopened:', out.join(' ')); assert(!out.some(o => / ended/.test(o)), out.join());
  }

  // Several kids, replacing, deleting, and what happens at the end of a game
  async function screens() {
    const page = await open(devices['iPhone 13']), get = fn => page.evaluate(fn), slots = id => page.evaluate(id => Saves.list(id).map(s => s.n + ' ' + s.what).join(', '), id);
    const shot = async name => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
    const reach = at => page.evaluate(at => { Arcade.open('fox'); Arcade.start(); Arcade.skip(2); const g = Arcade.game(); g.at = at; g.load(); Arcade.skip(0.05); Arcade.pause(); }, at);
    const save = async name => { await page.click('text=Save game'); await page.fill('input', name); await page.click('.type button'); };
    await reach(2); await shot('save-pause'); await save('Mia'); await shot('saved'); await reach(4); await save('Leo');
    assert.strictEqual(await slots('fox'), 'Leo Level 5, Mia Level 3');
    await reach(0); await save('mia'); assert.match(await text(page), /Mia has a saved game/); await shot('replace'); await page.click('text=Cancel');
    assert.match(await text(page), /Paused/); assert.strictEqual(await slots('fox'), 'Leo Level 5, Mia Level 3', 'nothing replaced without asking');
    await page.click('text=Pick another game'); await get(() => Arcade.open('fox')); await page.click('text=2 saved games'); await shot('slots');
    await page.click('.save .open >> nth=1'); assert.strictEqual(await get(() => Arcade.game().at), 2);
    // The next level is saved by itself; a new game leaves the save alone
    await get(() => { Arcade.skip(2); const g = Arcade.game(); g.at = 3; g.load(); Arcade.skip(0.05); }); assert.match(await slots('fox'), /^Mia Level 4/);
    await get(() => { Arcade.pause(); }); await page.click('text=Start over'); await get(() => Arcade.skip(3)); assert.match(await slots('fox'), /^Mia Level 4/); assert.strictEqual(await get(() => Arcade.slot()), null);
    // Home on an unsaved game stops at the pause screen first
    await page.click('#home'); assert.match(await text(page), /Save game/); await page.click('#home'); assert.strictEqual(await get(() => Arcade.state()), 'menu');
    // Losing goes back to the saved level; winning clears the slot
    await get(() => { Arcade.open('fox'); Arcade.resume(Saves.find('fox', 'Mia')); Arcade.skip(2); Arcade.finish({ score: 0 }); }); await shot('lost'); await page.click('text=Back to Level 4');
    assert.deepStrictEqual(await get(() => [Arcade.game().at, Arcade.slot()]), [3, 'Mia']);
    await get(() => { Arcade.skip(2); Arcade.finish({ score: 0, win: true }); }); assert.strictEqual(await slots('fox'), 'Leo Level 5');
    // Deleting asks once more
    await get(() => Arcade.open('fox')); await page.click('text=1 saved game'); await page.click('.del'); assert.strictEqual(await slots('fox'), 'Leo Level 5'); await page.click('.del'); assert.strictEqual(await slots('fox'), '');
    assert.strictEqual(await get(() => Arcade.state()), 'ready');
    // A full list, a broken save, and storage that refuses
    await get(() => { for (let i = 0; i < 8; i++) Saves.put('fox', { n: 'Kid ' + i, lv: 0, p: 1, d: { at: 99 }, what: 'Level 9', t: 1 }); });
    await reach(1); await save('Zoe'); assert.match(await text(page), /All 8 places/); await page.click('text=Cancel');
    await get(() => Arcade.open('fox')); await page.click('text=8 saved games'); await shot('full'); await page.click('.save .open >> nth=0'); assert.match(await text(page), /could not be opened/);
    await get(() => { localStorage.removeItem('classic-games-saves'); Storage.prototype.setItem = () => { throw new Error('full'); }; }); await reach(1); await save('Zoe'); assert.match(await text(page), /would not save/);
    // Saved upright, opened sideways
    const turn = await open(devices['iPhone 13']);
    for (const id of ['mines', 'island', 'trail', 'birds', 'mystery']) {
      await turn.setViewportSize({ width: 390, height: 664 });
      const a = await turn.evaluate(id => { Arcade.open(id); Arcade.chooseLevel(2); Arcade.start(); Arcade.skip(1); const g = Arcade.game(); if (id === 'mines') { g.act(g.cells[40]); Arcade.skip(4); } Arcade.pause(); window.D = Arcade.games.find(q => q.id === id).saves.get(g); Saves.put(id, { n: 'A', lv: 2, p: 1, d: D, what: '', t: 1 }); return id === 'mines' ? [g.cells.filter(c => c.mine).length, g.cells.filter(c => c.n === 1).length, g.cells.filter(c => c.open).length] : 0; }, id);
      await turn.setViewportSize({ width: 750, height: 342 });
      const b = await turn.evaluate(id => { Arcade.resume(Saves.find(id, 'A')); const g = Arcade.game(); Arcade.skip(0.1); if (g.env.tall) return 'still tall'; if (id !== 'mines') return 0; for (const q of g.cells) if (q.n !== g.around(q).filter(o => o.mine).length) return 'wrong numbers'; return [g.cells.filter(c => c.mine).length, g.cells.filter(c => c.n === 1).length, g.cells.filter(c => c.open).length]; }, id);
      assert.deepStrictEqual(b, a, id);
    }
    console.log('screens ok');
  }

  // Keyboard only
  async function keys() {
    const page = await open({ viewport: { width: 1280, height: 800 } }), press = async (...k) => { for (const q of k) await page.keyboard.press(q); };
    await page.evaluate(() => { Scores.know('Leo'); Scores.know('Mia'); Arcade.open('merge'); Arcade.start(); Arcade.skip(0.2); }); await press('ArrowLeft', 'ArrowDown'); await page.evaluate(() => Arcade.skip(0.5)); await press('p');
    await page.click('text=Save game'); await press('ArrowRight', 'Enter'); assert.match(await text(page), /Saved for Leo/); await press('Enter'); assert.strictEqual(await page.evaluate(() => Arcade.state()), 'play');
    await press('p'); await page.click('text=Pick another'); await page.evaluate(() => Arcade.open('merge')); await page.click('.panel .second'); await shot2(page, 'slots-mac'); await press('Enter');
    assert.strictEqual(await page.evaluate(() => Arcade.slot()), 'Leo'); console.log('keys ok');
  }
  const shot2 = async (p, n) => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png') }); };

  await Promise.all([trip(), screens(), keys()]);
  assert.deepStrictEqual(errors, []);
  await browser.close(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
