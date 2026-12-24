// Menu, start / pause / game-over screens, saved scores and the frame loop.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('screen'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const LEVELS = ['Easy', 'Medium', 'Hard'];
  const STEP = 1 / 60;

  // ---- Saved data. The Mac app keeps it; in a plain browser it falls back to localStorage.
  const bridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.save;
  let saved = { muted: false, music: undefined, level: {}, players: {}, best: {} };
  try {
    const text = bridge ? window.savedData : localStorage.getItem('classic-games');
    if (text) saved = Object.assign(saved, JSON.parse(text));
  } catch (e) { /* unreadable save: start fresh */ }
  // Anyone who had already turned the sound off should not be surprised by music.
  if (saved.music === undefined) saved.music = !saved.muted;
  function save() {
    const text = JSON.stringify(saved);
    try { bridge ? bridge.postMessage(text) : localStorage.setItem('classic-games', text); } catch (e) { /* not fatal */ }
  }

  // ---- State: menu, ready, count, play, paused, over
  let state = 'menu', info = null, game = null, level = 1, players = 1;
  let away = false;   // another app or the time tracker is in front
  let hud = {}, countdown = 0, overAt = 0, cursor = 0, acc = 0, last = 0;
  const held = new Set();

  // What a game can use from the outside world.
  const env = {
    get level() { return level; },
    get players() { return players; },
    byLevel(easy, medium, hard) { return [easy, medium, hard][level]; },
    held(dir) { return held.has(dir) || held.has({ left: 'a', right: 'd', up: 'w', down: 's' }[dir]); },
    raw(k) { return held.has(k); },
    hud(values) { hud = values; showHud(); },
    over: finish,
  };

  const bestKey = () => info.id + ':' + level;
  function bestText() {
    const b = saved.best[bestKey()];
    if (players === 2) return null;
    if (info.record === 'wins') return ['Wins', b || 0];
    if (b === undefined) return null;
    return ['Best', b + (info.unit || '')];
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
    overlay.textContent = '';
    overlay.append(p);
    overlay.hidden = false;
  }
  function goButton(text, action) {
    const b = el('button', 'go', text, action);
    b.style.background = info.color;
    return b;
  }

  function showMenu() {
    state = 'menu'; game = null; held.clear();
    $('play').hidden = true; $('menu').hidden = false;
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
    hud = {}; held.clear();
    game = info.create(env);
    showHud(); resize();
  }

  function ready() {
    state = 'ready';
    build();
    const keys = el('table');
    for (const [k, what] of info.keys(players)) {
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
      lv && el('p', 'note', info.notes[level]), goButton('Play', start));
  }
  function chooseLevel(i) { level = saved.level[info.id] = clamp(i, 0, 2); save(); ready(); }
  function choosePlayers(n) { players = saved.players[info.id] = n; save(); ready(); }

  function start() {
    if (state !== 'ready') build();
    begin();
  }
  function begin() {
    overlay.hidden = true; held.clear(); acc = 0;
    if (document.activeElement) document.activeElement.blur();
    state = info.action ? 'count' : 'play';
    countdown = 1.8;
  }
  function pause() {
    if (state !== 'play' && state !== 'count') return;
    state = 'paused'; held.clear(); render(); playMusic();
    panel(el('h2', '', 'Paused'), goButton('Keep playing', begin),
      el('button', 'second', 'Start over', () => { build(); begin(); }),
      el('button', 'second', 'Pick another game', showMenu));
  }

  /// result: { score?, win?, title?, text? }
  function finish(result) {
    if (state !== 'play') return;
    state = 'over'; overAt = performance.now(); held.clear(); playMusic();
    const old = saved.best[bestKey()];
    let note = '', record = false;
    if (players === 1) {
      if (info.record === 'wins') {
        if (result.win) saved.best[bestKey()] = (old || 0) + 1;
      } else if (info.record === 'low') {
        record = result.win && (old === undefined || result.score < old);
      } else {
        record = result.score > 0 && (old === undefined || result.score > old);
      }
      if (record) { saved.best[bestKey()] = result.score; note = old === undefined ? 'First score on the board!' : 'New best!'; }
      save();
    }
    if (result.win || record) Sound.win(); else Sound.bad();
    showHud(); render();
    panel(el('h2', '', result.title || (result.win ? 'You win!' : 'Game over')),
      result.text && el('p', '', result.text),
      result.score !== undefined && players === 1 && (info.record !== 'low' || result.win) &&
        el('p', 'big', result.score + (info.unit || ' points')),
      note && el('p', 'big', note),
      goButton('Play again', start),
      el('button', 'second', 'Change level', ready),
      el('button', 'second', 'Pick another game', showMenu));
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
    if (state === 'menu') return;
    const area = $('stage').getBoundingClientRect();
    const scale = Math.min((area.width - 24) / Arcade.W, (area.height - 14) / Arcade.H);
    const w = Math.floor(Arcade.W * scale), h = Math.floor(Arcade.H * scale);
    // Cap the pixel count: a full Retina canvas is a lot of work for an old Intel GPU.
    const ratio = Math.min(window.devicePixelRatio || 1, 2, 1920 / w);
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.style.left = Math.floor((area.width - w) / 2) + 'px';
    canvas.style.top = Math.floor((area.height - 14 - h) / 2) + 'px';
    render();
  }
  function render() {
    if (!game) return;
    const s = canvas.width / Arcade.W;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.globalAlpha = 1;
    game.draw(ctx);
    if (state === 'count') {
      const n = Math.ceil(countdown / 0.6);
      Draw.circle(ctx, 480, 300, 62, 'rgba(15,17,32,.8)');
      Draw.text(ctx, String(n), 480, 303, 72, C.cream);
    }
  }
  function advance(dt) {
    if (state === 'count') {
      const before = Math.ceil(countdown / 0.6);
      countdown -= dt;
      if (countdown <= 0) { state = 'play'; Sound.blip(); }
      else if (Math.ceil(countdown / 0.6) !== before) Sound.tick();
    } else if (state === 'play') game.update(dt);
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

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return;
    const k = NAMES[e.key] || e.key.toLowerCase(), dir = WASD[k] || (DIRS[k] ? k : null);
    // Let a button reached with Tab be pressed normally.
    if ((k === 'enter' || k === 'space') && document.activeElement && document.activeElement.tagName === 'BUTTON') { Sound.wake(); return; }
    e.preventDefault();
    Sound.wake();
    const yes = k === 'enter' || k === 'space';
    if (state === 'menu') {
      if (dir) {
        const c = cursor % 4 + DIRS[dir][0], r = Math.floor(cursor / 4) + DIRS[dir][1];
        if (c >= 0 && c < 4 && r >= 0 && r < 3) { highlight(r * 4 + c); Sound.tick(); }
      } else if (yes && !e.repeat) open(Arcade.games[cursor].id);
    } else if (state === 'ready') {
      if (dir === 'left' || dir === 'right') {
        if (!(players === 2 && info.levelsOnlySolo)) chooseLevel(level + DIRS[dir][0]);
      } else if (dir && info.two) choosePlayers(3 - players);
      else if (e.repeat) return;
      else if (yes) start();
      else if (k === 'esc') showMenu();
    } else if (state === 'paused') {
      if (e.repeat) return;
      if (yes || k === 'esc' || k === 'p') begin();
    } else if (state === 'over') {
      // Short wait, so a kid still mashing keys gets to see the score.
      if (e.repeat || performance.now() - overAt < 900) return;
      if (yes) start(); else if (k === 'esc') showMenu();
    } else if (k === 'esc' || k === 'p') {
      if (!e.repeat) pause();
    } else {
      held.add(k);
      if (state === 'play' && game.key) game.key(k, dir, e.repeat);
    }
  });
  addEventListener('keyup', e => held.delete(NAMES[e.key] || e.key.toLowerCase()));

  function pointer(type) {
    return e => {
      if (state !== 'play' || !game.pointer) return;
      const r = canvas.getBoundingClientRect(), s = Arcade.W / r.width;
      game.pointer(type, (e.clientX - r.left) * s, (e.clientY - r.top) * s, e.button === 2 || e.ctrlKey);
    };
  }
  addEventListener('mousedown', () => Sound.wake());
  canvas.addEventListener('mousedown', pointer('down'));
  addEventListener('mousemove', pointer('move'));
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', resize);
  // Covers the time tracker's lock screen too: nobody loses a life while it is up.
  addEventListener('blur', () => setAway(true));
  addEventListener('focus', () => setAway(false));
  document.addEventListener('visibilitychange', () => { if (document.hidden) setAway(true); });

  $('home').onclick = showMenu;
  $('pause').onclick = () => (state === 'paused' ? begin() : pause());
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
    open, start, pause, setAway, showMenu, chooseLevel, choosePlayers,
    state: () => state, game: () => game, hud: () => hud,
    /// For tests: run the game forward without waiting for real time.
    skip(seconds) { for (let t = 0; t < seconds; t += STEP) advance(STEP); render(); },
  });
  setMuted(saved.muted);
  showMenu();
  setMusic(saved.music);
  setInterval(playMusic, 100);
  requestAnimationFrame(frame);
})();
