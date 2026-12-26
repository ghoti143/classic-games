// Menu, start / pause / game-over screens, saved scores and the frame loop.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('screen'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const LEVELS = ['Easy', 'Medium', 'Hard'];
  const STEP = 1 / 60;

  const saved = Scores.load(), save = () => Scores.save();

  // ---- State: menu, scores, ready, count, play, paused, over
  let state = 'menu', info = null, game = null, level = 1, players = 1;
  let away = false;   // another app or the time tracker is in front
  let hud = {}, countdown = 0, overAt = 0, cursor = 0, acc = 0, last = 0;
  const held = new Set();
  // Touch is on from the start on phones and tablets, or after the first tap elsewhere.
  let touch = matchMedia('(pointer: coarse)').matches, tall = false;
  // What the device is called only changes the wording; whether fingers work is tested, not guessed.
  const device = (() => {
    const ua = navigator.userAgent;
    if (/iPhone|iPod/.test(ua)) return 'iPhone';
    if (/iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return 'iPad';   // iPads say they are Macs
    if (/Android/.test(ua)) return 'Android';
    if (/CrOS/.test(ua)) return 'Chromebook';
    return /Macintosh/.test(ua) ? 'Mac' : 'computer';
  })();
  const TIPS = {
    iPhone: ['To play full screen, tap Share, then Add to Home Screen.', 'No sound? Turn off silent mode.'],
    iPad: ['To play full screen, tap Share, then Add to Home Screen.', 'No sound? Turn off silent mode.'],
    Android: ['To play full screen, open the browser menu and tap Add to Home screen.', 'No sound? Turn up the media volume.'],
    other: ['Pick a game with the mouse, or use the arrow keys and Enter.'],
  };
  function showTip() {
    const full = navigator.standalone || matchMedia('(display-mode: standalone)').matches, tips = TIPS[device] || TIPS.other;
    $('tip').textContent = (full && tips.length > 1 ? tips.slice(1) : tips).join(' ');
  }
  let view = [0, 0, 960, 600];   // the part of the board on screen: x, y, width, height

  // What a game can use from the outside world.
  const env = {
    get level() { return level; },
    get players() { return players; },
    get tall() { return tall; },
    get touch() { return touch; },
    byLevel(easy, medium, hard) { return [easy, medium, hard][level]; },
    held(dir) { return held.has(dir) || held.has({ left: 'a', right: 'd', up: 'w', down: 's' }[dir]); },
    raw(k) { return held.has(k); },
    hud(values) { hud = values; showHud(); },
    over: finish,
  };

  const amount = (g, n) => n + (g.record === 'wins' ? (n === 1 ? ' win' : ' wins') : g.unit || '');
  function bestText() {
    if (players === 2) return null;
    const b = Scores.best(info, level);
    if (info.record === 'wins') return ['Wins', b];
    return b === undefined ? null : ['Best', amount(info, b)];
  }
  let hudShown = '';
  function showHud() {
    const items = Object.entries(hud), best = bestText();
    if (best) items.push(best);
    const key = JSON.stringify(items);
    if (key === hudShown) return;
    hudShown = key;
    $('hud').textContent = '';
    for (const [name, value] of items) {
      const div = document.createElement('div'), small = document.createElement('small');
      small.textContent = name;
      div.append(small, String(value));
      $('hud').append(div);
    }
  }

  // ---- Screens
  function el(tag, cls, text, onclick) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (onclick) e.onclick = onclick;
    return e;
  }
  function panel(...parts) {
    const p = el('div', 'panel');
    p.append(...parts.filter(Boolean));
    if (document.activeElement) document.activeElement.blur();
    overlay.textContent = '';
    overlay.append(p);
    overlay.hidden = false;
  }
  function goButton(text, action) {
    const b = el('button', 'go', text, action);
    b.style.background = info.color;
    return b;
  }

  // ---- Saved games. Games that can be saved have `saves`: get(game) gives plain data to store
  // (or null when it can't right now), set(game, data) puts it back, label(data) says how far it is.
  // Games with `at` are saved at the start of each level (whenever at(game) changes); others at any moment.
  let slot = null, snap = null, snapAt, snapIn = 0;   // whose saved game this is; the latest data
  const plural = n => n + (n === 1 ? ' saved game' : ' saved games');
  function takeSnap() {
    if (!info.saves || !game) return;
    if (info.saves.at) { const at = info.saves.at(game); if (at === snapAt) return; snapAt = at; }
    const d = info.saves.get(game);
    if (d) { snap = d; if (slot) store(slot); }
  }
  function store(name) { return Saves.put(info.id, { n: name, lv: level, p: players, d: snap, what: info.saves.label(snap), t: Date.now() }); }
  function resume(s) {
    level = s.lv; players = s.p;
    build();
    try { info.saves.set(game, JSON.parse(JSON.stringify(s.d))); render(); } catch (e) { build(); showSaves('Sorry, ' + s.n + '’s game could not be opened.'); return; }
    slot = s.n; snap = s.d; snapAt = info.saves.at && info.saves.at(game);
    begin();
  }
  let picking = null;   // the list of saved games on screen: { list, at, rows }
  function showSaves(note) {
    const list = Saves.list(info.id);
    if (!list.length) { ready(); return; }
    state = 'saves';
    const box = el('div', 'saves'), rows = list.map(s => {
      const row = el('div', 'save'), go = el('button', 'open', undefined, () => resume(s)), del = el('button', 'del', 'Delete', () => {
        if (del.textContent === 'Delete') { del.textContent = 'Sure?'; del.classList.add('sure'); return; }
        Saves.remove(info.id, s.n); showSaves();
      });
      const day = new Date(s.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      go.append(el('b', '', s.n), el('span', '', [s.what, LEVELS[s.lv], s.p === 2 && '2 players', day].filter(Boolean).join(', ')));
      row.append(go, del); box.append(row);
      return row;
    });
    picking = { list, rows, at: 0 };
    panel(el('h2', '', 'Saved games'), el('p', '', note || 'Who is playing ' + info.name + '?'), box, el('button', 'second', 'Back', ready));
    markSave();
  }
  function markSave() { picking.rows.forEach((r, i) => r.classList.toggle('sel', i === picking.at)); }

  function askSave(note) {
    state = 'saving';
    const names = saved.names.slice(0, 8), had = Saves.list(info.id);
    const done = name => {
      naming = null;
      if (!name) { showPause(); return; }
      const old = had.find(s => s.n === name);
      if (!old && had.length >= Saves.MAX) { askSave('All ' + Saves.MAX + ' places are taken. Pick a name that has one, or delete an old game first.'); return; }
      if (old) { askReplace(old); return; }
      saveAs(name);
    };
    askWho(names, done, el('h2', '', 'Save game'), el('p', '', note || 'Whose game is this?'));
  }
  function askReplace(old) {
    state = 'replace';
    panel(el('h2', '', old.n + ' has a saved game'), el('p', '', 'It is at: ' + old.what + ', ' + LEVELS[old.lv] + '. This one is at: ' + info.saves.label(snap) + ', ' + LEVELS[level] + '.'),
      goButton('Use another name', () => askSave()), el('button', 'second', 'Replace it', () => saveAs(old.n)), el('button', 'second', 'Cancel', showPause));
  }
  function saveAs(name) {
    if (!store(name)) { showPause('This browser would not save the game. Private windows and full storage can cause that.'); return; }
    slot = name; Scores.know(name); Sound.good(); showPause();
  }

  function showMenu() {
    if (state === 'play' || state === 'count') takeSnap();
    slot = snap = picking = null;
    state = 'menu'; game = null; naming = null; release();
    $('scores').hidden = true;
    $('play').hidden = true; $('menu').hidden = false; $('menu').scrollTop = 0;
    highlight(cursor);
  }

  function open(id) {
    info = Arcade.games.find(g => g.id === id);
    cursor = Arcade.games.indexOf(info);
    level = saved.level[id] === undefined ? 0 : saved.level[id];
    players = info.two ? saved.players[id] || 1 : 1;
    $('menu').hidden = true; $('play').hidden = false;
    ready();
  }

  function build() {
    hud = {}; release(); slot = snap = picking = null; snapAt = undefined; snapIn = 0;
    tall = innerHeight > innerWidth;
    view = (info.view && info.view(env)) || [0, 0, 960, 600];
    buildPads();
    game = info.create(env); takeSnap();
    showHud(); resize();
  }

  function ready() {
    state = 'ready';
    build();
    const waiting = info.saves ? Saves.list(info.id).length : 0;
    const keys = el('table');
    for (const [k, what] of (touch ? info.touch : info.keys)(players, tall, device)) {
      const tr = el('tr');
      tr.append(el('td', '', k), el('td', '', what));
      keys.append(tr);
    }
    const two = info.two && el('div', 'row');
    if (two) [1, 2].forEach(n => two.append(
      el('button', n === players ? 'sel' : '', n === 1 ? '1 player' : '2 players', () => choosePlayers(n))));
    const lv = !(players === 2 && info.levelsOnlySolo) && el('div', 'row');
    if (lv) LEVELS.forEach((name, i) => lv.append(el('button', i === level ? 'sel' : '', name, () => chooseLevel(i))));
    panel(el('h2', '', info.name), el('p', '', info.goal), keys, two, lv,
      lv && el('p', 'note', info.notes[level] + topLine()), goButton(waiting ? 'New game' : 'Play', start),
      waiting > 0 && el('button', 'second', plural(waiting), () => showSaves()));
  }
  function topLine() {
    const top = players === 1 && Scores.list(info, level)[0];
    return top ? ' Top: ' + (top.n ? top.n + ', ' : '') + amount(info, top.s) + '.' : '';
  }
  function chooseLevel(i) { level = saved.level[info.id] = clamp(i, 0, 2); save(); ready(); }
  function choosePlayers(n) { players = saved.players[info.id] = n; save(); ready(); }

  function start() {
    if (state !== 'ready') build();
    begin();
  }
  function begin() {
    overlay.hidden = true; release(); acc = 0;
    if (document.activeElement) document.activeElement.blur();
    state = info.action ? 'count' : 'play';
    countdown = 1.8;
  }
  function pause() {
    if (state !== 'play' && state !== 'count') return;
    takeSnap(); showPause();
  }
  function showPause(note) {
    state = 'paused'; release(); render(); playMusic();
    const can = info.saves && snap, where = can && info.saves.at ? 'you will start again from ' + info.saves.label(snap) + '.' : 'you can carry on from right here.';
    panel(el('h2', '', 'Paused'), typeof note === 'string' && el('p', '', note), can && slot && el('p', '', 'Saved for ' + slot + ': ' + where), goButton('Keep playing', begin),
      can && !slot && el('button', 'second', 'Save game', () => askSave()),
      el('button', 'second', 'Start over', () => { build(); begin(); }),
      el('button', 'second', 'Pick another game', showMenu));
  }

  /// A table of the top scores; `mine` is the entry to light up.
  function board(g, lv, mine) {
    const t = el('table', 'board');
    Scores.list(g, lv).forEach((e, i) => {
      const tr = el('tr', e === mine ? 'mine' : '');
      tr.append(el('td', '', i + 1), el('td', '', e.n || '???'), el('td', '', e.s));
      t.append(tr);
    });
    return t;
  }

  /// result: { score?, win?, title?, text? }
  let who = null, retry = null;   // whose saved game just ended, and the save to go back to
  let naming = null;   // while asking who played: { choose(name), names, at, input }
  function finish(result) {
    if (state !== 'play') return;
    // A finished game gives its place back; losing in a game with levels keeps the last level reached.
    let again = null; who = slot;
    if (slot && info.saves.at && !result.win) again = Saves.find(info.id, slot);
    else if (slot) Saves.remove(info.id, slot);
    retry = again; slot = snap = null;
    state = 'over'; overAt = performance.now(); release(); playMusic();
    const entry = players === 1 ? Scores.add(info, level, result) : null;
    const place = entry && info.record !== 'wins' ? Scores.list(info, level).indexOf(entry) : -1;
    if (result.win || place === 0) Sound.win(); else Sound.bad();
    showHud(); render();
    const head = [el('h2', '', result.title || (result.win ? 'You win!' : 'Game over')), result.text && el('p', '', result.text),
      result.score !== undefined && players === 1 && (info.record !== 'low' || result.win) &&
        el('p', 'big', result.score + (info.unit || ' points'))];
    if (entry) askName(head, entry, place); else showResult(head, null);
  }

  function askName(head, entry, place) {
    const done = name => { naming = null; showResult(head, name ? Scores.sign(info, level, entry, name) : entry); };
    const names = [who, ...saved.names.filter(n => n !== who)].filter(Boolean).slice(0, 6), what = place < 0 ? 'Who won?' : place === 0 ? 'New best! Who played?' : 'Number ' + (place + 1) + ' on the list! Who played?';
    askWho(names, done, ...head, el('p', 'big', what));
  }
  /// Asks for a name, with buttons for the ones already known. done('') means skipped.
  function askWho(names, done, ...head) {
    const row = el('div', 'names');
    names.forEach(n => row.append(el('button', '', n, () => done(n))));
    const input = el('input');
    input.type = 'text'; input.maxLength = Scores.NAME_LENGTH; input.placeholder = names.length ? 'New name' : 'Name or initials';
    input.setAttribute('aria-label', 'Name or initials');
    for (const k of ['autocomplete', 'autocorrect']) input.setAttribute(k, 'off');
    input.setAttribute('autocapitalize', 'words'); input.spellcheck = false; input.enterKeyHint = 'done';
    const submit = () => { const n = Scores.clean(input.value); if (n) done(n); else input.focus(); };
    const type = el('div', 'type');
    type.append(input, el('button', '', 'Save', submit));
    naming = { done, submit, names, at: 0, input, row };
    panel(...head, names.length && row, type, el('button', 'second', state === 'saving' ? 'Cancel' : 'Skip', () => done('')));
    markName();
    // With a keyboard and no names to pick from yet, get ready for typing.
    if (!names.length && !touch) setTimeout(() => { if (naming && naming.input === input) input.focus(); }, 700);
  }
  function markName() { [...naming.row.children].forEach((b, i) => b.classList.toggle('sel', i === naming.at)); }

  function showResult(head, entry) {
    const any = players === 1 && Scores.list(info, level).length;
    panel(...head, any && el('p', 'boardname', LEVELS[level] + (info.record === 'wins' ? ' wins' : ' top 5')), any && board(info, level, entry),
      retry ? goButton('Back to ' + retry.what, playAgain) : goButton('Play again', start), retry && el('button', 'second', 'New game', () => { retry = null; start(); }),
      el('button', 'second', 'Change level', ready),
      el('button', 'second', 'Pick another game', showMenu));
    overlay.firstChild.classList.add('result');
  }

  function playAgain() { const s = retry; retry = null; if (s) resume(s); else start(); }

  let scoreLevel = 0;
  function showScores() {
    state = 'scores';
    $('menu').hidden = true; $('scores').hidden = false;
    $('scoreLevels').textContent = $('boards').textContent = '';
    LEVELS.forEach((name, i) => $('scoreLevels').append(el('button', i === scoreLevel ? 'sel' : '', name, () => { scoreLevel = i; showScores(); })));
    for (const g of Arcade.games) {
      const card = el('div', 'boardcard'), name = el('h2', '', g.name), list = Scores.list(g, scoreLevel);
      name.style.background = g.color;
      const unit = { wins: 'wins', low: (g.unit || '').trim() + ', fewest first' }[g.record] || (g.unit || 'points').trim();
      card.append(name, list.length ? board(g, scoreLevel) : el('p', '', 'No scores yet'));
      if (list.length) card.append(el('p', '', unit));
      $('boards').append(card);
    }
  }

  function setMuted(m) {
    saved.muted = Sound.muted = m;
    for (const id of ['sound', 'menuSound']) $(id).textContent = m ? 'Sound off' : 'Sound on';
    if (!m) Sound.wake();
  }
  function setMusic(on) {
    saved.music = Music.on = on;
    for (const id of ['music', 'menuMusic']) $(id).textContent = on ? 'Music on' : 'Music off';
    if (on) Sound.wake();
    playMusic();
  }
  function playMusic() {
    const playing = state === 'play' || state === 'count';
    Music.sync(away || state === 'paused' || state === 'over' ? null : playing ? info.music : 'menu');
  }
  function setAway(yes) {
    away = yes;
    if (yes) pause();
    playMusic();
  }

  // ---- Frame loop
  function resize() {
    if (!game) return;
    const area = $('stage').getBoundingClientRect();
    const small = innerWidth < 1000 || innerHeight < 520, gapX = small ? 8 : 24, gapY = small ? 4 : 14;
    const scale = Math.max(0.1, Math.min((area.width - gapX) / view[2], (area.height - gapY) / view[3]));
    const w = Math.floor(view[2] * scale), h = Math.floor(view[3] * scale);
    // Cap the pixel count: a full Retina canvas is a lot of work for an old Intel GPU.
    const ratio = Math.min(window.devicePixelRatio || 1, 2, 1920 / Math.max(w, h));
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.style.left = Math.floor((area.width - w) / 2) + 'px';
    canvas.style.top = Math.floor((area.height - gapY - h) / 2) + 'px';
    render();
  }
  function render() {
    if (!game) return;
    const s = canvas.width / view[2];
    ctx.setTransform(s, 0, 0, s, -view[0] * s, -view[1] * s);
    ctx.globalAlpha = 1;
    game.draw(ctx);
    if (state === 'count') {
      const n = Math.ceil(countdown / 0.6), x = view[0] + view[2] / 2, y = view[1] + view[3] / 2;
      Draw.circle(ctx, x, y, 62, 'rgba(15,17,32,.8)');
      Draw.text(ctx, String(n), x, y + 3, 72, C.cream);
    }
  }
  function advance(dt) {
    if (state === 'count') {
      const before = Math.ceil(countdown / 0.6);
      countdown -= dt;
      if (countdown <= 0) { state = 'play'; Sound.blip(); }
      else if (Math.ceil(countdown / 0.6) !== before) Sound.tick();
    } else if (state === 'play') {
      game.update(dt);
      if (state === 'play' && info.saves && (info.saves.at || (snapIn += dt) > 3)) { snapIn = 0; takeSnap(); }
    }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (state !== 'play' && state !== 'count') return;
    acc += dt;
    while (acc >= STEP) { acc -= STEP; advance(STEP); }
    render();
  }

  // ---- Input
  const NAMES = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'space', Enter: 'enter', Escape: 'esc' };
  const WASD = { a: 'left', d: 'right', w: 'up', s: 'down' };

  function nameKey(k, dir, yes) {
    const n = naming.names.length;
    if (k === 'esc') naming.done('');
    else if (yes) { if (n) naming.done(naming.names[naming.at]); else naming.input.focus(); }
    else if (dir && n) { naming.at = (naming.at + (dir === 'left' || dir === 'up' ? n - 1 : 1)) % n; markName(); }
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
      if (e.key === 'Enter' && !e.isComposing && !e.repeat && naming) { e.preventDefault(); naming.submit(); }
      else if (e.key === 'Escape' && naming) naming.done('');
      return;
    }
    const k = NAMES[e.key] || e.key.toLowerCase(), dir = WASD[k] || (DIRS[k] ? k : null);
    // Let a button reached with Tab be pressed normally.
    if ((k === 'enter' || k === 'space') && document.activeElement && document.activeElement.tagName === 'BUTTON') { Sound.wake(); return; }
    if (naming && (state !== 'over' || performance.now() - overAt >= 900) && !e.repeat && /^[\p{L}\p{N}]$/u.test(e.key)) {
      naming.input.focus();   // just start typing; this key goes into the box
      return;
    }
    e.preventDefault();
    Sound.wake();
    const yes = k === 'enter' || k === 'space';
    if (state === 'menu') {
      if (dir) {
        const n = getComputedStyle($('cards')).gridTemplateColumns.split(' ').length;
        const c = cursor % n + DIRS[dir][0], r = Math.floor(cursor / n) + DIRS[dir][1];
        if (c >= 0 && c < n && r >= 0 && r * n + c < Arcade.games.length) { highlight(r * n + c); Sound.tick(); }
      } else if (yes && !e.repeat) open(Arcade.games[cursor].id);
    } else if (state === 'scores') {
      if (k === 'esc') showMenu();
      else if (dir === 'left' || dir === 'right') { scoreLevel = clamp(scoreLevel + DIRS[dir][0], 0, 2); showScores(); }
    } else if (state === 'ready') {
      if (dir === 'left' || dir === 'right') {
        if (!(players === 2 && info.levelsOnlySolo)) chooseLevel(level + DIRS[dir][0]);
      } else if (dir && info.two) choosePlayers(3 - players);
      else if (e.repeat) return;
      else if (yes) start();
      else if (k === 'esc') showMenu();
    } else if (state === 'saves') {
      if (e.repeat) return;
      if (k === 'esc') ready();
      else if (yes) resume(picking.list[picking.at]);
      else if (dir) { const n = picking.list.length; picking.at = (picking.at + (dir === 'left' || dir === 'up' ? n - 1 : 1)) % n; markSave(); }
    } else if (state === 'replace') {
      if (!e.repeat && (yes || k === 'esc')) askSave();
    } else if (state === 'saving') {
      if (!e.repeat) nameKey(k, dir, yes);
    } else if (state === 'paused') {
      if (e.repeat) return;
      if (yes || k === 'esc' || k === 'p') begin();
    } else if (state === 'over') {
      // Short wait, so a kid still mashing keys gets to see the score.
      if (e.repeat || performance.now() - overAt < 900) return;
      if (naming) {
        nameKey(k, dir, yes);
        overAt = performance.now() - 400;   // a short wait before the next key counts
      } else if (yes) playAgain(); else if (k === 'esc') showMenu();
    } else if (k === 'esc' || k === 'p') {
      if (!e.repeat) pause();
    } else {
      held.add(k);
      if (state === 'play' && game.key) game.key(k, dir, e.repeat);
    }
  });
  addEventListener('keyup', e => held.delete(NAMES[e.key] || e.key.toLowerCase()));

  /// Mouse and fingers on the board. Games get (type, x, y, second button?, finger id, is touch).
  function pointer(type, e) {
    if (state !== 'play' || !game.pointer) return;
    const r = canvas.getBoundingClientRect(), s = view[2] / r.width;
    game.pointer(type, view[0] + (e.clientX - r.left) * s, view[1] + (e.clientY - r.top) * s,
      e.button === 2 || e.ctrlKey, e.pointerId, e.pointerType !== 'mouse');
  }

  // Swiping anywhere on the board works as arrow keys in the games that ask for it.
  let swipe = null;
  function swipeMove(e) {
    if (!swipe || swipe.id !== e.pointerId || state !== 'play') return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22 || swipe.done && info.swipe === 'once') return;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    swipe.x = e.clientX; swipe.y = e.clientY; swipe.done = true;
    game.key(dir, dir, false);
  }

  // Touch gestures for games with a gesture(type, g) method. Types: start, slide, tap, double,
  // hold, flick, end. g.mx/my: how far since the last event; g.dx/dy: since the start (board units).
  let touching = null, lastTap = null;
  function gesture(type, e) {
    if (type === 'down') {
      if (touching || state !== 'play' || !game.gesture) return;
      touching = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false, path: [] };
      touching.timer = setTimeout(() => {
        if (touching && !touching.moved && state === 'play') { touching.held = true; game.gesture('hold', {}); }
      }, 450);
      game.gesture('start', {});
      return;
    }
    const f = touching;
    if (!f || f.id !== e.pointerId) return;
    const s = view[2] / canvas.getBoundingClientRect().width, dx = e.clientX - f.x0, dy = e.clientY - f.y0;
    f.path = f.path.filter(p => e.timeStamp - p.t < 150);
    if (type === 'move') f.path.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
    if (type === 'move') {
      if (!f.moved && Math.hypot(dx, dy) < 10) return;
      f.moved = true;
      const g = { mx: (e.clientX - f.x) * s, my: (e.clientY - f.y) * s, dx: dx * s, dy: dy * s };
      f.x = e.clientX; f.y = e.clientY;
      if (state === 'play' && !f.held) game.gesture('slide', g);
      return;
    }
    const now = performance.now();
    endTouch();
    if (state !== 'play') return;
    if (type === 'up' && !f.held) {
      if (f.moved) {
        // A flick is judged by the last moment before lifting, so it can end a slower slide.
        const from = f.path[0] || { t: e.timeStamp, x: e.clientX, y: e.clientY };
        const fx = e.clientX - from.x, fy = e.clientY - from.y, far = Math.max(Math.abs(fx), Math.abs(fy));
        if (far > 25 && far / (e.timeStamp - from.t) > 0.5) {
          game.gesture('flick', { dir: Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? 'right' : 'left') : fy > 0 ? 'down' : 'up' });
        }
      } else {
        const again = lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40;
        lastTap = again ? null : { t: now, x: e.clientX, y: e.clientY };
        game.gesture(again ? 'double' : 'tap', {});
      }
    }
    if (state === 'play') game.gesture('end', {});
  }
  function endTouch() {
    if (touching) clearTimeout(touching.timer);
    touching = null;
  }

  // On-screen buttons. A thumb may slide from one to the next without lifting.
  const fingers = new Map();   // finger id -> button under it
  function press(id, button) {
    const old = fingers.get(id);
    if (old === button) return;
    if (old) {
      fingers.delete(id);
      if (![...fingers.values()].includes(old)) { old.classList.remove('down'); held.delete(old.dataset.k); }
    }
    if (!button) return;
    fingers.set(id, button);
    button.classList.add('down');
    held.add(button.dataset.k);
    if (state === 'play') game.key(button.dataset.k, DIRS[button.dataset.k] ? button.dataset.k : null, false);
  }
  function release() {
    for (const b of fingers.values()) b.classList.remove('down');
    fingers.clear(); held.clear(); swipe = null;
    if (touching && game && game.gesture) game.gesture('end', {});
    endTouch();
  }
  const padAt = e => { const at = document.elementFromPoint(e.clientX, e.clientY); return at && at.closest('.pad button'); };
  function padButton([k, label, cls]) {
    const b = el('button', cls || '');
    b.dataset.k = k; b.tabIndex = -1;
    if (label) b.textContent = label;
    else {
      const turn = { up: 0, right: 90, down: 180, left: 270 }[k];
      b.innerHTML = '<svg viewBox="0 0 24 24"><path transform="rotate(' + turn + ' 12 12)" d="M12 4 L22 19 H2 Z"/></svg>';
      b.setAttribute('aria-label', k);
    }
    return b;
  }
  const CROSS = [['up', '', 'up'], ['left', '', 'left'], ['down', '', 'down-key'], ['right', '', 'right']];
  function buildPads() {
    // info.pads: 'cross' for just the four arrows, or [left buttons, right buttons]
    const pads = (touch && info.pads) || null, solo = pads === 'cross', cross = solo || !!pads && pads[0] === 'cross';
    $('field').className = pads ? 'pads' + (solo ? ' solo' : cross ? ' mixed' : '') : '';
    $('padL').className = cross ? 'pad cross' : 'pad';
    $('padL').textContent = $('padR').textContent = '';
    if (!pads) return;
    $('padL').append(...(cross ? CROSS : pads[0]).map(padButton));
    if (!solo) $('padR').append(...pads[1].map(padButton));
  }
  function setTouch() {
    if (touch) return;
    touch = true;
    document.body.classList.add('touch');
    if (state === 'ready') ready(); else if (state !== 'menu') { buildPads(); resize(); }
  }

  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') setTouch();
    if (away) setAway(false);
    const button = padAt(e);
    if (button) press(e.pointerId, button);
    else if ($('stage').contains(e.target)) {
      if (info.swipe && e.pointerType !== 'mouse') swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (e.pointerType !== 'mouse') gesture('down', e);
      pointer('down', e);
    }
  });
  addEventListener('pointermove', e => {
    if (fingers.has(e.pointerId)) { press(e.pointerId, padAt(e) || fingers.get(e.pointerId)); return; }
    swipeMove(e);
    gesture('move', e);
    pointer('move', e);
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => {
    if (fingers.has(e.pointerId)) { press(e.pointerId, null); return; }
    if (swipe && swipe.id === e.pointerId) {
      if (type === 'pointerup' && !swipe.done && info.tap && state === 'play') game.key(info.tap, info.tap, false);
      swipe = null;
    }
    gesture(type === 'pointerup' ? 'up' : 'cancel', e);
    pointer(type === 'pointerup' ? 'up' : 'cancel', e);
  });
  // iPhones only allow sound once a finger lifts, so try on every kind of press.
  for (const type of ['mousedown', 'pointerup', 'touchend', 'click']) addEventListener(type, () => Sound.wake());
  document.addEventListener('gesturestart', e => e.preventDefault());   // no pinch zoom on iPads
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', () => {
    // Turning the phone before starting picks the board for the new shape; mid-game it just refits.
    if (state === 'ready' && tall !== innerHeight > innerWidth) ready(); else resize();
  });
  // Covers the time tracker's lock screen too: nobody loses a life while it is up.
  addEventListener('blur', () => setAway(true));
  addEventListener('focus', () => setAway(false));
  document.addEventListener('visibilitychange', () => { setAway(document.hidden); });

  $('scoresBack').onclick = showMenu;
  // Leaving a game that could be saved stops at the pause screen first, so nothing is lost by a stray tap.
  $('home').onclick = () => { if ((state === 'play' || state === 'count') && info.saves && !slot) pause(); else showMenu(); };
  $('showScores').onclick = showScores;
  $('pause').onclick = () => (state === 'paused' ? begin() : pause());
  addEventListener('pagehide', () => { if (state === 'play' || state === 'count') takeSnap(); });
  $('sound').onclick = $('menuSound').onclick = e => { setMuted(!Sound.muted); save(); e.currentTarget.blur(); };
  $('music').onclick = $('menuMusic').onclick = e => { setMusic(!Music.on); save(); e.currentTarget.blur(); };

  function highlight(i) {
    cursor = i;
    [...$('cards').children].forEach((c, j) => c.classList.toggle('on', j === i));
  }
  Arcade.games.forEach((g, i) => {
    const card = el('button', 'card', undefined, () => open(g.id));
    card.style.background = g.color;
    card.tabIndex = -1;
    const cv = el('canvas');
    cv.width = 640; cv.height = 400;
    const c = cv.getContext('2d');
    c.scale(2, 2);
    g.icon(c);
    card.append(cv, el('span', '', g.name));
    card.onmouseenter = () => highlight(i);
    $('cards').append(card);
  });

  Object.assign(Arcade, {
    open, start, pause, finish, saves: () => Saves, slot: () => slot, resume, setAway, showMenu, chooseLevel, choosePlayers,
    state: () => state, game: () => game, view: () => view, hud: () => hud,
    /// For tests: run the game forward without waiting for real time.
    skip(seconds) { for (let t = 0; t < seconds; t += STEP) advance(STEP); render(); },
  });
  document.body.classList.toggle('touch', touch);
  showTip();
  setMuted(saved.muted);
  showMenu();
  setMusic(saved.music);
  setInterval(playMusic, 100);
  requestAnimationFrame(frame);
})();
