// Menu, start / pause / game-over screens, saved scores and the frame loop.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('screen'), ctx = canvas.getContext('2d'), overlay = $('overlay');
  const LEVELS = ['Easy', 'Medium', 'Hard'];
  const STEP = 1 / 60;

  // ---- Saved data, kept by the browser on this computer
  let saved = { muted: false, music: undefined, level: {}, players: {}, best: {} };
  try {
    const text = localStorage.getItem('classic-games');
    if (text) saved = Object.assign(saved, JSON.parse(text));
  } catch (e) { /* unreadable save: start fresh */ }
  // Anyone who had already turned the sound off should not be surprised by music.
  if (saved.music === undefined) saved.music = !saved.muted;
  function save() {
    const text = JSON.stringify(saved);
    try { localStorage.setItem('classic-games', text); } catch (e) { /* not fatal */ }
  }

  // ---- State: menu, ready, count, play, paused, over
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
    state = 'menu'; game = null; release();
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
    hud = {}; release();
    tall = innerHeight > innerWidth;
    view = (info.view && info.view(env)) || [0, 0, 960, 600];
    buildPads();
    game = info.create(env);
    showHud(); resize();
  }

  function ready() {
    state = 'ready';
    build();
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
      lv && el('p', 'note', info.notes[level]), goButton('Play', start));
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
    state = 'paused'; release(); render(); playMusic();
    panel(el('h2', '', 'Paused'), goButton('Keep playing', begin),
      el('button', 'second', 'Start over', () => { build(); begin(); }),
      el('button', 'second', 'Pick another game', showMenu));
  }

  /// result: { score?, win?, title?, text? }
  function finish(result) {
    if (state !== 'play') return;
    state = 'over'; overAt = performance.now(); release(); playMusic();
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
        const n = getComputedStyle($('cards')).gridTemplateColumns.split(' ').length;
        const c = cursor % n + DIRS[dir][0], r = Math.floor(cursor / n) + DIRS[dir][1];
        if (c >= 0 && c < n && r >= 0 && r * n < 12) { highlight(r * n + c); Sound.tick(); }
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
    const pads = (touch && info.pads) || null, cross = pads === 'cross';
    $('field').className = pads ? (cross ? 'pads solo' : 'pads') : '';
    $('padL').className = cross ? 'pad cross' : 'pad';
    $('padL').textContent = $('padR').textContent = '';
    if (!pads) return;
    $('padL').append(...(cross ? CROSS : pads[0]).map(padButton));
    if (!cross) $('padR').append(...pads[1].map(padButton));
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
