'use strict';
(() => {
  // Cards: 0-5 who, 6-11 with what, 12-20 where. One of each is the answer; the rest are dealt out.
  const WHO = ['Chef Pepper', 'Captain Storm', 'Doctor Moss', 'Baron Gold', 'Lady Rose', 'Miss Raven'], WHAT = ['Poison', 'Frying pan', 'Fire poker', 'Trophy', 'Garden shears', 'Bow'], WHERE = ['Kitchen', 'Music room', 'Greenhouse', 'Art gallery', 'Theater', 'Library', 'Cellar', 'Game room', 'Observatory'];
  const NAMES = [...WHO, ...WHAT, ...WHERE], COLORS = ['#ff6b5e', '#4d9dff', '#45c07a', '#ffcf3f', '#ff8fc7', '#a583f0'], FLOOR = ['#d99a6c', '#b98ad0', '#7fbf7a', '#d8b04f', '#c9606a', '#8a9ad8', '#8f8078', '#4fa89a', '#5f78b8'];
  const kind = c => (c < 6 ? 0 : c < 12 ? 1 : 2), KINDS = [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11], [12, 13, 14, 15, 16, 17, 18, 19, 20]], SEATS = 4, ENVELOPE = 4, ALL = 21;
  // The manor is 19 squares wide: three rows of three rooms with two-wide halls between. Doors are hall squares.
  const SIDE = 19, DOORS = [[[5, 3], [2, 5]], [[6, 2], [10, 5]], [[13, 3], [15, 5]], [[5, 9], [3, 6]], [[8, 6], [12, 10], [9, 12], [6, 8]], [[13, 8], [16, 12]], [[2, 13], [5, 16]], [[9, 13], [6, 15], [12, 16]], [[13, 15], [16, 13]]];
  const PASSAGE = { 0: 8, 8: 0, 2: 6, 6: 2 }, START = [[5, 0], [13, 0], [0, 12], [18, 12], [5, 18], [13, 18]], roomXY = r => [(r % 3) * 7, Math.floor(r / 3) * 7];
  const hall = (x, y) => x >= 0 && y >= 0 && x < SIDE && y < SIDE && (x % 7 > 4 || y % 7 > 4);

  /// The shortest walk from a place to a room, as a list of places. A place is a room number or a hall square [x, y].
  function route(from, room) {
    const id = p => p[0] + ',' + p[1], open = typeof from === 'number' ? DOORS[from].map(d => [d, null]) : [[from, null]], seen = new Set(open.map(o => id(o[0]))), goal = new Set(DOORS[room].map(id));
    for (const node of open) {
      const [p] = node;
      if (goal.has(id(p))) { const path = [room]; for (let n = node; n; n = n[1]) path.unshift(n[0]); if (typeof from !== 'number') path.shift(); return path; }
      for (const [dx, dy] of Object.values(DIRS)) { const q = [p[0] + dx, p[1] + dy]; if (hall(...q) && !seen.has(id(q))) { seen.add(id(q)); open.push([q, node]); } }
    }
  }

  /// What one seat can work out from its own cards and what everybody heard. Returns has[owner][card]: true, false or
  /// undefined; owner 4 is the envelope. It never looks at anything that seat could not know.
  function deduce(g, me, deep) {
    const has = Array.from({ length: SEATS + 1 }, () => Array(ALL).fill(undefined)), some = []; let changed = true;
    const set = (o, c, v) => { if (has[o][c] === undefined) { has[o][c] = v; changed = true; } };
    for (let c = 0; c < ALL; c++) set(me, c, g.hands[me].includes(c));
    for (const e of g.log) { if (deep) e.pass.forEach(s => e.ask.forEach(c => set(s, c, false))); if (e.shown !== null) { if (e.by === me) set(e.shown, e.card, true); else if (e.shown !== me && deep) some.push([e.shown, e.ask]); } }
    while (changed) {
      changed = false;
      for (let c = 0; c < ALL; c++) { const o = has.findIndex(h => h[c] === true); if (o >= 0) has.forEach((h, i) => { if (i !== o) set(i, c, false); }); else { const left = has.map((h, i) => (h[c] === undefined ? i : -1)).filter(i => i >= 0); if (left.length === 1) set(left[0], c, true); } }
      for (const k of KINDS) { const yes = k.find(c => has[ENVELOPE][c]); if (yes !== undefined) k.forEach(c => { if (c !== yes) set(ENVELOPE, c, false); }); else { const left = k.filter(c => has[ENVELOPE][c] === undefined); if (left.length === 1) set(ENVELOPE, left[0], true); } }
      if (!deep) continue;
      for (let s = 0; s < SEATS; s++) { const n = g.hands[s].length, yes = has[s].filter(v => v).length, maybe = has[s].filter(v => v === undefined).length; if (maybe && (yes === n || yes + maybe === n)) for (let c = 0; c < ALL; c++) set(s, c, yes !== n); }
      for (const [s, ask] of some) { const left = ask.filter(c => has[s][c] !== false); if (left.length === 1) set(s, left[0], true); }
    }
    return has;
  }
  const solved = has => { const a = KINDS.map(k => k.find(c => has[ENVELOPE][c])); return a.every(c => c !== undefined) ? a : null; };

  // ---- Pictures
  const oval = (ctx, x, y, a, b, color, turn) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, turn || 0, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); };
  const poly = (ctx, color, ...p) => { ctx.fillStyle = color; ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.fill(); };
  const line = (ctx, color, w, ...p) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.stroke(); };
  function face(ctx, i, x, y, s) {   // about 60 wide and 70 tall at s = 1
    const c = COLORS[i], skin = ['#f2c49b', '#c98d62', '#8f5f3f', '#f4cfae', '#f7d3b8', '#e3b48c'][i], ink = '#24202c'; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (i === 4) { oval(ctx, 0, 2, 24, 27, '#b5532c'); } if (i === 5) { Draw.box(ctx, -21, -20, 42, 46, 16, '#1f1b2a'); }
    Draw.box(ctx, -25, 20, 50, 20, 12, c); poly(ctx, '#fff', [-8, 20], [8, 20], [0, 31]); oval(ctx, 0, 0, 17, 20, skin); for (const d of [-6.5, 6.5]) { Draw.circle(ctx, d, -1, 2.6, ink); }
    if (i === 0) { ctx.fillStyle = '#fff'; Draw.box(ctx, -15, -25, 30, 13, 4, '#fff'); for (const d of [-11, 0, 11]) Draw.circle(ctx, d, -29, 9, '#fff'); line(ctx, '#5b3a22', 5, [-8, 8], [0, 6], [8, 8]); }
    else if (i === 1) { Draw.box(ctx, -19, -27, 38, 14, 6, '#24407a'); Draw.box(ctx, -21, -16, 42, 6, 3, ink); Draw.circle(ctx, 0, -20, 4, C.yellow); oval(ctx, 0, 12, 13, 10, '#e8e4dc'); oval(ctx, 0, 8, 5, 2, '#a8584a'); }
    else if (i === 2) { ctx.strokeStyle = '#e8ecf8'; ctx.lineWidth = 2.6; for (const d of [-7, 7]) { ctx.beginPath(); ctx.arc(d, -1, 6.5, 0, Math.PI * 2); ctx.stroke(); } oval(ctx, 0, -17, 17, 8, '#2a211c'); line(ctx, '#5b2f25', 2.5, [-5, 11], [0, 13], [5, 11]); }
    else if (i === 3) { Draw.box(ctx, -14, -43, 28, 26, 3, ink); Draw.box(ctx, -22, -20, 44, 6, 3, ink); ctx.fillStyle = c; ctx.fillRect(-14, -26, 28, 5); ctx.strokeStyle = C.yellow; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(6.5, -1, 7, 0, Math.PI * 2); ctx.stroke(); line(ctx, '#8a5a30', 4, [-10, 7], [-3, 9], [0, 7], [3, 9], [10, 7]); }
    else if (i === 4) { oval(ctx, 0, -18, 30, 7, c); oval(ctx, 0, -24, 17, 10, c); Draw.circle(ctx, 13, -21, 6, '#fff'); Draw.circle(ctx, 13, -21, 2.6, C.yellow); oval(ctx, 0, 11, 5, 2.8, '#d8344f'); }
    else { ctx.fillStyle = '#1f1b2a'; ctx.beginPath(); ctx.arc(0, -4, 18.5, Math.PI, 0); ctx.fill(); poly(ctx, '#1f1b2a', [-18, -6], [2, -9], [-14, 2]); oval(ctx, 0, 11, 4.5, 2.4, '#7a2f5f'); Draw.circle(ctx, 0, 25, 4, c); }
    ctx.restore();
  }
  function weapon(ctx, i, x, y, s) {   // about 60 across
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (i === 0) { Draw.box(ctx, -7, -30, 14, 16, 3, '#b8d8c8'); Draw.box(ctx, -8, -34, 16, 8, 3, '#8a5a30'); oval(ctx, 0, 8, 21, 22, '#6fce7f'); oval(ctx, 0, 14, 17, 13, '#3f9a55'); Draw.circle(ctx, 0, 6, 8, '#fff'); for (const d of [-3, 3]) Draw.circle(ctx, d, 5, 2, C.ink); ctx.fillStyle = '#fff'; ctx.fillRect(-4, 11, 8, 5); }
    else if (i === 1) { line(ctx, '#3a3e4c', 8, [8, 8], [29, 29]); Draw.circle(ctx, -7, -7, 22, '#4a5064'); Draw.circle(ctx, -7, -7, 17, '#2f3444'); }
    else if (i === 2) { line(ctx, '#7a8094', 6, [-26, 26], [18, -18]); line(ctx, '#7a8094', 6, [18, -18], [27, -27]); line(ctx, '#7a8094', 6, [12, -12], [24, -8], [26, -16]); line(ctx, C.yellow, 9, [-27, 27], [-20, 20]); }
    else if (i === 3) { for (const d of [-1, 1]) { ctx.strokeStyle = '#e0a520'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(d * 17, -13, 9, 0, Math.PI * 2); ctx.stroke(); } poly(ctx, C.yellow, [-18, -28], [18, -28], [12, 2], [-12, 2]); ctx.fillStyle = '#e0a520'; ctx.fillRect(-4, 0, 8, 14); Draw.box(ctx, -16, 13, 32, 14, 3, '#7a5230'); Draw.star(ctx, 0, -14, 8, '#fff'); }
    else if (i === 4) { line(ctx, '#c7cce0', 8, [-4, 2], [18, -28]); line(ctx, '#aeb5cc', 8, [4, 2], [-18, -28]); ctx.strokeStyle = '#d8453f'; ctx.lineWidth = 6; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * 12, 18, 8, 12, d * -0.5, 0, Math.PI * 2); ctx.stroke(); } Draw.circle(ctx, 0, 2, 4, C.ink); }
    else { ctx.strokeStyle = '#9a6a3a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-14, 0, 30, -1.15, 1.15); ctx.stroke(); line(ctx, '#e8ecf8', 2, [-2, -27], [-12, 0], [-2, 27]); line(ctx, '#c7cce0', 4, [-24, 0], [24, 0]); poly(ctx, '#d8453f', [22, -7], [33, 0], [22, 7]); }
    ctx.restore();
  }
  function thing(ctx, r, x, y, s) {   // something from each room
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (r === 0) { Draw.box(ctx, -22, -8, 44, 28, 7, '#5b6480'); ctx.fillStyle = '#7a84a4'; ctx.fillRect(-25, -12, 50, 6); Draw.circle(ctx, 0, -16, 4, '#7a84a4'); line(ctx, '#7a84a4', 5, [-28, 0], [-22, 0]); line(ctx, '#7a84a4', 5, [22, 0], [28, 0]); }
    else if (r === 1) { oval(ctx, -13, 16, 9, 7, C.ink, -0.3); oval(ctx, 13, 11, 9, 7, C.ink, -0.3); line(ctx, C.ink, 4, [-5, 15], [-5, -18], [21, -23], [21, 9]); line(ctx, C.ink, 7, [-4, -14], [20, -19]); }
    else if (r === 2) { for (const [a, b] of [[-14, -14], [14, -14], [0, -24]]) { line(ctx, '#2f7d4f', 4, [0, 8], [a, b]); oval(ctx, a, b, 8, 12, '#45b06a', a * 0.04); } poly(ctx, '#c8693f', [-15, 4], [15, 4], [10, 25], [-10, 25]); }
    else if (r === 3) { Draw.box(ctx, -26, -22, 52, 44, 4, '#8a5a30'); ctx.fillStyle = '#a8dcf4'; ctx.fillRect(-20, -16, 40, 32); poly(ctx, '#4f9a5f', [-20, 16], [-6, -4], [4, 7], [12, -2], [20, 16]); Draw.circle(ctx, 11, -9, 5, C.yellow); }
    else if (r === 4) { for (const [d, c, f] of [[-12, C.yellow, 1], [12, '#a8dcf4', -1]]) { oval(ctx, d, f * -3, 14, 17, c); for (const e of [-5, 5]) Draw.circle(ctx, d + e, f * -3 - 4, 2.4, C.ink); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.6; ctx.beginPath(); if (f > 0) ctx.arc(d, 0, 7, 0.3, Math.PI - 0.3); else ctx.arc(d, 14, 7, Math.PI + 0.3, -0.3); ctx.stroke(); } }
    else if (r === 5) [['#d8453f', 40], ['#3f7fd0', 34], ['#45a066', 44], ['#e0a83a', 36]].forEach(([c, h], i) => { ctx.fillStyle = c; ctx.fillRect(-24 + i * 12, 20 - h, 11, h); ctx.fillStyle = '#fff'; ctx.fillRect(-22 + i * 12, 26 - h, 7, 3); });
    else if (r === 6) { oval(ctx, 0, 0, 20, 25, '#a8703f'); ctx.fillStyle = '#5b4030'; ctx.fillRect(-19, -13, 38, 5); ctx.fillRect(-19, 9, 38, 5); Draw.circle(ctx, 0, 1, 4, '#5b4030'); }
    else if (r === 7) { Draw.box(ctx, -25, -20, 30, 30, 6, '#fff'); for (const [a, b] of [[-18, -13], [-10, -5], [-2, 3]]) Draw.circle(ctx, a, b, 3, C.ink); Draw.box(ctx, 0, -2, 26, 26, 6, '#d8453f'); for (const [a, b] of [[7, 5], [19, 17]]) Draw.circle(ctx, a, b, 3, '#fff'); }
    else { line(ctx, '#7a5230', 5, [-12, 26], [0, 4], [12, 26]); ctx.save(); ctx.rotate(-0.6); Draw.box(ctx, -22, -9, 38, 15, 4, C.yellow); Draw.box(ctx, 12, -11, 14, 19, 4, '#e0a520'); ctx.restore(); Draw.star(ctx, 22, -26, 6, '#fff'); }
    ctx.restore();
  }
  function art(ctx, c, x, y, s) { if (c < 6) face(ctx, c, x, y + 2 * s, s * 0.9); else if (c < 12) weapon(ctx, c - 6, x, y, s * 0.95); else thing(ctx, c - 12, x, y, s); }
  function card(ctx, c, r, o) {
    const k = kind(c), w = r.w, h = r.h, size = Math.min(17, w * 0.145, w * 1.5 / NAMES[c].length); Draw.box(ctx, r.x, r.y, w, h, 12, o && o.sel ? C.yellow : '#fff8e8'); Draw.box(ctx, r.x + 6, r.y + 6, w - 12, h - 14 - size * 1.5, 8, k === 0 ? '#dbe3f5' : k === 1 ? '#f0dfc4' : FLOOR[c - 12]);
    art(ctx, c, r.x + w / 2, r.y + (h - size * 1.6) / 2 - 1, Math.min(w / 82, (h - size * 1.5) / 92)); Draw.text(ctx, NAMES[c], r.x + w / 2, r.y + h - size * 0.95, size, C.ink);
  }
  function lines(ctx, text, w, size) { ctx.font = '800 ' + size + 'px ui-rounded, "Arial Rounded MT Bold", "Helvetica Neue", sans-serif'; const out = ['']; for (const word of text.split(' ')) { const next = (out[out.length - 1] + ' ' + word).trim(); if (ctx.measureText(next).width > w && out[out.length - 1]) out.push(word); else out[out.length - 1] = next; } return out; }
  function wrap(ctx, text, x, y, w, size, color, align) { const l = lines(ctx, text, w, size); l.forEach((s, i) => Draw.text(ctx, s, x, y + (i - (l.length - 1) / 2) * size * 1.18, size, color, align)); }

  const KEYS = 'hands answer at log marks out turn dragged round';
  class Game {
    constructor(env) {
      this.env = env; this.tall = env.tall; this.humans = env.players; this.time = 0; this.fx = new Particles(); this.zones = []; this.cur = null;
      this.answer = KINDS.map(k => pick(k)); const deck = shuffle(Array.from({ length: ALL }, (_, i) => i).filter(c => !this.answer.includes(c))); this.hands = Array.from({ length: SEATS }, () => []); deck.forEach((c, i) => this.hands[i % SEATS].push(c));
      this.at = START.map(p => p.slice()); this.log = []; this.marks = [0, 1].map(() => Array(ALL).fill(0)); this.out = []; this.turn = 0; this.dragged = []; this.round = 1; this.dice = [3, 4]; this.begin(true);
    }
    human(s) { return s < this.humans; }
    get solo() { return this.env.players === 1; }
    name(s) { return s < this.env.players ? (this.solo ? 'You' : ['Red', 'Blue'][s]) : WHO[s]; }
    says(s, you, they) { return s === 0 && this.solo ? 'You ' + you : this.name(s) + ' ' + they; }
    hud() { this.env.hud({ Turn: this.name(this.turn).split(' ').pop(), Round: this.round }); }

    // ---- Turns
    begin(first) {   // the start of a turn, which a saved game comes back to
      this.mark = keep(this, KEYS); this.phase = 'roll'; this.wait = 0.8; this.sheet = null; this.said = null; this.pick = [null, null, null]; this.msg = this.human(this.turn) ? '' : WHO[this.turn] + ' is thinking...'; this.viewer = this.solo ? 0 : null; this.intro = first;
      if (this.human(this.turn)) this.hand(this.turn); this.refresh();
    }
    /// Two people on one screen: hides everything until the right one has it
    hand(s, why) { if (this.solo) { this.viewer = 0; return; } if (this.viewer === s) return; this.viewer = null; this.cover = { s, why: why || 'It is your turn.' }; }
    endTurn() { this.dragged[this.turn] = false; do { this.turn = (this.turn + 1) % SEATS; if (!this.turn) this.round++; } while (this.out[this.turn]); this.begin(); }
    roll() { this.phase = 'dice'; this.wait = 0.8; this.dice = [1 + randInt(6), 1 + randInt(6)]; Sound.tone(260, 0.1); this.refresh(); }
    go(room) { const path = route(this.at[this.turn], room), n = this.dice[0] + this.dice[1]; this.walk = path.slice(0, n); this.phase = 'walk'; this.wait = 0.12; this.refresh(); }
    tunnel() { this.at[this.turn] = PASSAGE[this.at[this.turn]]; Sound.tone(300, 0.4, { to: 90 }); this.msg = this.says(this.turn, 'took the secret passage.', 'took the secret passage.'); this.arrive(); }
    arrive() { if (typeof this.at[this.turn] === 'number') { this.phase = 'guess'; this.pick = [null, null, 12 + this.at[this.turn]]; this.wait = 1; } else { this.phase = 'after'; this.wait = 0.8; } this.refresh(); }
    ask(who, what) {
      const by = this.turn, room = this.at[by], ask = [who, what, 12 + room]; if (who !== by) { this.at[who] = room; if (who < SEATS) this.dragged[who] = true; } this.dragged[by] = false; this.sheet = null;
      const e = { by, ask, pass: [], shown: null, card: null }; for (let i = 1; i < SEATS; i++) { const s = (by + i) % SEATS; if (this.hands[s].some(c => ask.includes(c))) { e.shown = s; break; } e.pass.push(s); }
      this.now = e; this.phase = 'ask'; this.wait = this.human(by) ? 1 : 1.9; this.said = null; Sound.blip(); this.refresh();
    }
    answerNow() {   // somebody has to show a card, if they can
      const e = this.now; if (e.shown === null) { this.shown(null); return; } const can = this.hands[e.shown].filter(c => e.ask.includes(c));
      if (this.human(e.shown)) { this.phase = 'show'; this.hand(e.shown, this.name(e.by) + ' asked, and you have to show a card.'); this.refresh(); return; }
      const before = this.log.filter(o => o.by === e.by && o.shown === e.shown).map(o => o.card), again = can.find(c => before.includes(c)); this.shown(again !== undefined && this.env.level > 0 ? again : pick(can));
    }
    shown(c) {
      const e = this.now; e.card = c; this.log.push(e); if (c === null) Sound.win(); else Sound.good();
      this.said = c === null ? 'Nobody could show a card!' : this.says(e.shown, 'showed ' + (this.human(e.by) ? 'a card.' : WHO[e.by] + ' a card.'), e.by === 0 && this.solo ? 'shows you a card.' : 'showed a card.');
      if (this.human(e.by)) { this.phase = 'result'; this.hand(e.by, 'Here is your answer.'); } else { this.phase = 'heard'; this.wait = 2.4; if (!this.solo) this.viewer = null; } this.refresh();
    }
    accuse(a) {
      const right = a.every((c, i) => c === this.answer[i]); this.sheet = null; this.phase = 'verdict'; this.wait = 2.6; this.blame = { by: this.turn, a, right }; Sound.tone(200, 0.9, { to: 420 }); this.refresh();
    }
    verdict() {
      const { by, right } = this.blame; if (right) { this.winner = by; this.finale(); return; }
      this.out[by] = true; Sound.bad(); if ([...Array(this.humans).keys()].every(s => this.out[s])) { this.winner = null; this.finale(); return; } this.msg = this.name(by) + ' was wrong, and is out. Their cards still count.'; this.endTurn();
    }
    finale() { this.phase = 'end'; this.wait = 1; if (this.human(this.winner === null ? 9 : this.winner)) { Sound.win(); this.fx.burst(480, 200, C.yellow, 60); } else Sound.bad(); this.refresh(); }
    finish() {
      if (this.ended) return; this.ended = true; const w = this.winner, [a, b, c] = this.answer.map(q => NAMES[q]), did = 'It was ' + a + ', with the ' + b.toLowerCase() + ', in the ' + c.toLowerCase() + '.';
      this.env.over({ win: w !== null && this.human(w), title: w === null ? 'Wrong!' : this.solo && w === 0 ? 'Case closed!' : this.name(w) + ' solved it!', text: did });
    }

    // ---- The computer detectives
    know(s) { return deduce(this, s, this.env.level === 2); }
    computer() {
      const s = this.turn, L = this.env.level, has = this.know(s), here = this.at[s], open = c => has[ENVELOPE][c] === undefined, mine = c => has[s][c];
      if (this.phase === 'roll') {
        const a = solved(has); if (a && (L > 0 || Math.random() < 0.4)) { this.accuse(a); return; }
        if (typeof here === 'number' && this.dragged[s] && open(12 + here)) { this.arrive(); return; } if (PASSAGE[here] !== undefined && open(12 + PASSAGE[here])) { this.tunnel(); return; } this.roll();
      } else if (this.phase === 'move') {
        const n = this.dice[0] + this.dice[1], done = KINDS[2].some(c => has[ENVELOPE][c]), worth = r => (open(12 + r) ? 3 : done ? (has[ENVELOPE][12 + r] || mine(12 + r) ? 2.4 : 0.6) : mine(12 + r) ? 0.8 : 0.3) / Math.ceil(route(here, r).length / n) + Math.random() * 0.2;
        this.go([0, 1, 2, 3, 4, 5, 6, 7, 8].filter(r => r !== here).map(r => [worth(r), r]).sort((a, b) => b[0] - a[0])[0][1]);
      } else if (this.phase === 'guess') {
        const choose = k => {
          const l = KINDS[k].filter(open); if (L === 0 && Math.random() < 0.35) return pick(KINDS[k]);
          if (!l.length) { const own = KINDS[k].filter(c => mine(c) || has[ENVELOPE][c]); return pick(own); }   // known already: ask in a way that tells nobody else
          if (L < 2) return pick(l); const seen = c => [0, 1, 2, 3].filter(q => q !== s && has[q][c] === false).length; const best = Math.max(...l.map(seen)); return pick(l.filter(c => seen(c) === best));
        }; this.ask(choose(0), choose(1));
      } else if (this.phase === 'after') { const a = solved(has); if (a && L > 0) this.accuse(a); else this.endTurn(); }
    }
    update(dt) {
      this.time += dt; this.fx.update(dt); if (this.intro && this.solo && this.time > 60) this.intro = false; if (this.cover || (this.wait -= dt) > 0) return; const me = this.human(this.turn);
      if (this.phase === 'dice') { this.phase = 'move'; this.wait = 0.7; Sound.blip(); this.refresh(); }
      else if (this.phase === 'walk') { if (this.walk.length) { this.at[this.turn] = this.walk.shift(); this.wait = 0.13; Sound.tone(200, 0.03, { vol: 0.02 }); } else this.arrive(); }
      else if (this.phase === 'ask') this.answerNow(); else if (this.phase === 'heard') { const a = this.env.level > 0 && solved(this.know(this.turn)); if (a) this.accuse(a); else this.endTurn(); }
      else if (this.phase === 'verdict') this.verdict(); else if (this.phase === 'end') { if (!this.humans) this.finish(); }
      else if (!me && ['roll', 'move', 'guess', 'after'].includes(this.phase)) this.computer();
    }

    // ---- What can be pressed: { x, y, w, h, act, label?, card?, on, main? }
    get W() { return this.tall ? 600 : 960; }
    get H() { return this.tall ? 900 : 600; }
    get grid() { return this.tall ? { x: 20, y: 4, s: 29.4 } : { x: 8, y: 14, s: 30 }; }
    spot(p) { const g = this.grid; if (typeof p === 'number') { const [x, y] = roomXY(p); return [g.x + (x + 2.5) * g.s, g.y + (y + 2.5) * g.s]; } return [g.x + (p[0] + 0.5) * g.s, g.y + (p[1] + 0.5) * g.s]; }
    get big() { return this.tall ? { x: 8, y: 30, w: 584, h: 840 } : { x: 60, y: 16, w: 840, h: 568 }; }
    bar(list) {   // buttons beside or under the board
      const T = this.tall, n = list.length; return list.map(([label, act, o], i) => { const two = n > 1, last = n % 2 && i === n - 1, w = T ? (584 - (n - 1) * 8) / n : two && !last ? 174 : 356; return Object.assign({ x: T ? 8 + i * (w + 8) : 594 + (two && !last ? (i % 2) * 182 : 0), y: T ? 622 : 118 + Math.floor(i / 2) * 50, w, h: T ? 50 : 44, label, act, on: true }, o); });
    }
    foot(list) { const B = this.big, w = (B.w - 40 - (list.length - 1) * 12) / list.length; return list.map(([label, act, o], i) => Object.assign({ x: B.x + 20 + i * (w + 12), y: B.y + B.h - 70, w, h: 56, label, act, on: true }, o)); }
    /// Where the cards of one kind go in the big picker
    shelf(k, all) {
      const B = this.big, T = this.tall, list = KINDS[k], per = T ? (k === 2 ? 5 : 6) : k === 2 ? 9 : 6, gap = 6;
      const w = T ? (k === 2 ? 108 : 88) : all ? (k === 2 ? 84 : 88) : 126, h = T ? (all ? 112 : 124) : all ? 112 : 158, y = B.y + (T ? (all ? [92, 246, 400] : [130, 330, 0]) : all ? [72, 214, 356] : [76, 272, 0])[k];
      return list.map((c, i) => { const row = Math.floor(i / per), n = Math.min(per, list.length - row * per); return { x: B.x + B.w / 2 - (n * (w + gap) - gap) / 2 + (i % per) * (w + gap), y: y + row * (h + gap), w, h, card: c }; });
    }
    refresh() {
      this.zones = []; this.cur = null; this.hud(); const Z = this.zones, s = this.turn, me = this.human(s), here = this.at[s], again = f => () => { f(); Sound.tick(); this.refresh(); };
      if (this.cover) { Z.push(...this.foot([['I’m ready', () => { this.viewer = this.cover.s; this.cover = null; this.wait = Math.max(this.wait, 0.3); this.refresh(); }, { main: true }]])); return; }
      if (this.phase === 'end') { Z.push(...this.foot([['Finish', () => this.finish(), { main: true }]])); return; }
      const close = again(() => { this.sheet = null; });
      if (this.sheet === 'notes') { this.rows(true).forEach(r => { if (!this.fact(r.c)) Z.push(Object.assign(r, { act: again(() => { const m = this.marks[this.viewer]; m[r.c] = (m[r.c] + 1) % 4; }), on: true })); }); Z.push(...this.foot([['Questions so far', again(() => { this.sheet = 'log'; })], ['Close', close, { main: true }]])); return; }
      if (this.sheet === 'log') { Z.push(...this.foot([['Notebook', again(() => { this.sheet = 'notes'; })], ['Close', close, { main: true }]])); return; }
      const notes = () => { if (this.viewer !== null) Z.push(Object.assign(this.book(), { act: again(() => { this.sheet = 'notes'; }), on: true, quiet: true })); };
      if (this.phase === 'show') { const can = this.hands[this.now.shown].filter(c => this.now.ask.includes(c)), B = this.big, w = 150; can.forEach((c, i) => Z.push({ x: B.x + B.w / 2 - (can.length * (w + 14) - 14) / 2 + i * (w + 14), y: B.y + (this.tall ? 420 : 280), w, h: 180, card: c, act: () => this.shown(c), on: true })); return; }
      if (this.phase === 'result') { Z.push(...this.foot([['OK', () => { this.phase = 'after'; this.said = null; this.refresh(); }, { main: true }]])); return; }
      if (!me || ['dice', 'walk', 'ask', 'heard', 'verdict'].includes(this.phase)) { notes(); return; }
      if (this.phase === 'guess' || this.sheet === 'accuse') {
        const all = this.sheet === 'accuse'; (all ? [0, 1, 2] : [0, 1]).forEach(k => this.shelf(k, all).forEach(z => Z.push(Object.assign(z, { act: again(() => { this.pick[k] = z.card; }), on: true }))));
        const ready = this.pick.every(c => c !== null); Z.push(...this.foot(all ? [['Go back', again(() => { this.sheet = null; this.pick = [null, null, null]; })], ['Accuse!', () => this.accuse(this.pick.slice()), { on: ready, main: true }]] : [['Look at notes', again(() => { this.sheet = 'notes'; })], ['Ask everyone', () => this.ask(this.pick[0], this.pick[1]), { on: ready, main: true }]])); return;
      }
      const solve = ['Solve it!', again(() => { this.sheet = 'accuse'; this.pick = [null, null, null]; })];
      if (this.phase === 'roll') { const l = [['Roll the dice', () => this.roll(), { main: true }]]; if (typeof here === 'number' && this.dragged[s]) l.push(['Ask here', () => this.arrive()]); if (PASSAGE[here] !== undefined) l.push(['Secret passage', () => this.tunnel()]); l.push(solve); Z.push(...this.bar(l)); }
      else if (this.phase === 'move') { const g = this.grid; for (let r = 0; r < 9; r++) if (r !== here) { const [x, y] = roomXY(r); Z.push({ x: g.x + x * g.s, y: g.y + y * g.s, w: 5 * g.s, h: 5 * g.s, act: () => this.go(r), on: true, pulse: route(here, r).length <= this.dice[0] + this.dice[1], quiet: true }); } }
      else if (this.phase === 'after') Z.push(...this.bar([['End turn', () => this.endTurn(), { main: true }], solve])); notes();
    }
    /// What the viewer knows for certain about a card: { mine } or { from: seat }
    fact(c) { const v = this.viewer; if (this.hands[v].includes(c)) return { mine: true }; const e = this.log.find(o => o.by === v && o.card === c); return e ? { from: e.shown } : null; }
    book() { return this.tall ? { x: 8, y: 680, w: 584, h: 214 } : { x: 594, y: 222, w: 358, h: 372 }; }
    rows(large) {   // the lines of the notebook
      const T = this.tall, B = large ? this.big : this.book(), out = []; KINDS.forEach((k, i) => k.forEach((c, j) => {
        if (large) { const w = (B.w - 48) / 3, h = T ? 62 : 45; out.push({ c, x: B.x + 16 + i * (w + 8), y: B.y + (T ? 120 : 82) + j * h, w, h: h - 5 }); }
        else if (T) out.push({ c, x: B.x + 4 + i * 194, y: B.y + 3 + j * 23, w: 190, h: 22 }); else out.push(i < 2 ? { c, x: B.x + 6, y: B.y + 8 + (i * 6 + j) * 29.5 + i * 7, w: 170, h: 27 } : { c, x: B.x + 184, y: B.y + 8 + j * 29.5, w: 168, h: 27 });
      })); return out;
    }
    press(z) { if (!z.on) { Sound.tick(); return; } z.act(); }
    pointer(type, x, y) { if (type !== 'down') return; const z = this.zones.filter(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h).pop(); if (z) this.press(z); else if (['ask', 'heard'].includes(this.phase) && !this.sheet) this.wait = Math.min(this.wait, 0.05); }
    key(k, dir, repeat) {
      if (!this.zones.length) return; const mid = z => [z.x + z.w / 2, z.y + z.h / 2];
      if (dir) {
        if (!this.cur) { this.cur = this.zones.find(z => z.main && z.on) || this.zones[0]; return; }
        const [cx, cy] = mid(this.cur), [dx, dy] = DIRS[dir], far = z => { const [x, y] = mid(z), a = (x - cx) * dx + (y - cy) * dy, b = Math.abs((x - cx) * dy) + Math.abs((y - cy) * dx); return a > 4 ? a + b * 2 : Infinity; }, n = this.zones.slice().sort((a, b) => far(a) - far(b))[0]; if (far(n) < Infinity) { this.cur = n; Sound.tick(); }
      } else if ((k === 'space' || k === 'enter') && !repeat) { if (this.cur) { const { x, y } = this.cur; this.press(this.cur); if (this.zones.length && !this.cur) this.cur = this.zones.find(z => z.x === x && z.y === y) || null; } else this.cur = this.zones.find(z => z.main && z.on) || this.zones[0]; }
    }

    // ---- Drawing
    paint(ctx) {   // the empty manor
      const g = this.grid, s = g.s; Draw.box(ctx, g.x - 6, g.y - 6, SIDE * s + 12, SIDE * s + 12, 12, '#5b4030'); for (let x = 0; x < SIDE; x++) for (let y = 0; y < SIDE; y++) if (hall(x, y)) { ctx.fillStyle = (x + y) % 2 ? '#ead9b4' : '#dcc89c'; ctx.fillRect(g.x + x * s, g.y + y * s, s + 0.4, s + 0.4); }
      for (let r = 0; r < 9; r++) { const [x, y] = roomXY(r), X = g.x + x * s, Y = g.y + y * s; ctx.fillStyle = '#3b2a20'; ctx.fillRect(X, Y, 5 * s, 5 * s); ctx.fillStyle = FLOOR[r]; ctx.fillRect(X + 4, Y + 4, 5 * s - 8, 5 * s - 8); ctx.globalAlpha = 0.9; thing(ctx, r, X + 2.5 * s, Y + 2.15 * s, 0.95); ctx.globalAlpha = 1; Draw.text(ctx, WHERE[r], X + 2.5 * s, Y + 0.55 * s, 16.5, C.ink); }
      DOORS.forEach((l, r) => l.forEach(([x, y]) => { const [a, b] = roomXY(r), dx = x < a ? 1 : x > a + 4 ? -1 : 0, dy = y < b ? 1 : y > b + 4 ? -1 : 0, cx = g.x + (x + 0.5 + dx * 0.5) * s, cy = g.y + (y + 0.5 + dy * 0.5) * s; ctx.fillStyle = '#ead9b4'; ctx.fillRect(cx - (dx ? 5 : s * 0.4), cy - (dy ? 5 : s * 0.4), dx ? 10 : s * 0.8, dy ? 10 : s * 0.8); }));
      for (const r of Object.keys(PASSAGE)) { const [x, y] = roomXY(+r), X = g.x + (x + (x ? 4.35 : 0.65)) * s, Y = g.y + (y + (y ? 4.3 : 0.65) + (y ? 0 : 0.75)) * s; Draw.box(ctx, X - 11, Y - 11, 22, 22, 5, '#3b2a20'); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#a89078'; ctx.fillRect(X - 7 + i * 2, Y + 4 - i * 5, 14 - i * 4, 3); } }
    }
    draw(ctx) {
      const T = this.tall, g = this.grid; ctx.fillStyle = '#2a2438'; ctx.fillRect(0, 0, this.W, this.H); if (!this.bg) this.bg = Draw.layer(600, 600, c => this.paint(c)); ctx.drawImage(this.bg, 0, 0, 600, 600);
      for (const z of this.zones) if (z.pulse) { ctx.strokeStyle = 'rgba(255,210,63,' + (0.65 + Math.sin(this.time * 6) * 0.35) + ')'; ctx.lineWidth = 7; ctx.strokeRect(z.x + 3, z.y + 3, z.w - 6, z.h - 6); }
      const inRoom = {}; this.at.forEach((p, i) => { let [x, y] = this.spot(p); if (typeof p === 'number') { const n = (inRoom[p] = (inRoom[p] || 0) + 1) - 1; x += ((n % 4) - 1.5) * 31; y += 40 + Math.floor(n / 4) * 16; } const go = i === this.turn && this.phase !== 'end'; if (go) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 17 + Math.sin(this.time * 5) * 2, 0, Math.PI * 2); ctx.stroke(); } Draw.circle(ctx, x, y, 15, COLORS[i]); face(ctx, i, x, y + 1, 0.42); });
      if (['dice', 'move', 'walk'].includes(this.phase)) this.dice.forEach((d, i) => { const n = this.phase === 'dice' ? 1 + Math.floor(this.time * 14 + i * 3) % 6 : d, x = g.x + 9.5 * g.s - 46 + i * 50, y = g.y + 8.2 * g.s; Draw.box(ctx, x - 2, y - 2, 46, 46, 10, C.ink); Draw.box(ctx, x, y, 42, 42, 9, '#fff'); [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n].forEach(q => Draw.circle(ctx, x + 10 + (q % 3) * 11, y + 10 + Math.floor(q / 3) * 11, 4, C.ink)); });
      // What is going on
      const me = this.human(this.turn), p = this.phase, text = p === 'roll' && me ? (this.intro ? 'Lord Ashby has been murdered! Find out who did it, with what, and where. Roll the dice.' : this.env.level === 0 && this.viewer !== null && solved(deduce(this, this.turn, true)) ? 'You have enough clues to solve it! Check your notebook.' : 'Your turn. Roll the dice.') : p === 'move' && me ? 'You rolled ' + (this.dice[0] + this.dice[1]) + '. Pick a room. You can reach the glowing ones now.' : p === 'after' && me ? 'Done? End your turn, or solve the case if you are sure.' : this.msg;
      wrap(ctx, text, T ? 300 : 773, T ? 593 : 62, T ? 570 : 346, T ? 20 : 22, C.cream); if (this.viewer !== null) this.notebook(ctx, false); else { const b = this.book(); Draw.box(ctx, b.x, b.y, b.w, b.h, 14, '#3b3450'); Draw.text(ctx, 'Notebooks are closed', b.x + b.w / 2, b.y + b.h / 2, 22, C.dim); }
      this.over(ctx); this.fx.draw(ctx);
      for (const z of this.zones) {
        if (z.card !== undefined) { card(ctx, z.card, z, { sel: this.pick.includes(z.card) && this.phase !== 'show' }); if (this.phase !== 'show' && this.viewer !== null && (this.fact(z.card) || this.marks[this.viewer][z.card] === 1)) { Draw.circle(ctx, z.x + z.w - 13, z.y + 13, 12, C.red); Draw.text(ctx, '×', z.x + z.w - 13, z.y + 14, 22, '#fff'); } }
        if (z.label) { ctx.globalAlpha = z.on ? 1 : 0.4; Draw.box(ctx, z.x, z.y, z.w, z.h, 13, z.main ? C.yellow : '#5a4f86'); Draw.text(ctx, z.label, z.x + z.w / 2, z.y + z.h / 2 + 1, z.w < 180 ? 18 : 22, z.main ? C.ink : '#fff'); ctx.globalAlpha = 1; }
        if (z === this.cur) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.strokeRect(z.x - 1, z.y - 1, z.w + 2, z.h + 2); }
      }
    }
    notebook(ctx, large) {
      const b = large ? this.big : this.book(), T = this.tall; if (!large) Draw.box(ctx, b.x, b.y, b.w, b.h, 14, '#fff4d6');
      for (const r of this.rows(large)) {
        const f = this.fact(r.c), m = this.marks[this.viewer][r.c], h = r.h, cy = r.y + h / 2, no = f || m === 1, box = Math.min(h - 4, 30), size = large ? (T ? 18 : 20) : T ? 14.5 : 16; if (large) Draw.box(ctx, r.x, r.y, r.w, h, 9, f ? '#e6d9b4' : '#fff'); else if (r.c === 0 || r.c === 6 || r.c === 12) ctx.fillStyle = C.ink;
        ctx.globalAlpha = no ? 0.55 : 1; Draw.text(ctx, NAMES[r.c], r.x + box + (large ? 14 : 8), cy + 1, size, C.ink, 'left'); ctx.globalAlpha = 1; const x = r.x + (large ? 5 : 1), y = cy - box / 2; Draw.box(ctx, x, y, box, box, 6, f ? (f.mine ? '#8a7fb0' : COLORS[f.from]) : m === 3 ? C.green : m === 2 ? C.yellow : m === 1 ? C.red : '#d8ccb0'); const t = f ? '×' : ['', '×', '?', '✓'][m]; if (t) Draw.text(ctx, t, x + box / 2, cy + 1, box * 0.8, f || m === 1 ? '#fff' : C.ink);
      }
    }
    trio(ctx, ask, y, w) { const B = this.big, h = w * 1.2; ask.forEach((c, i) => card(ctx, c, { x: B.x + B.w / 2 - (3 * w + 24) / 2 + i * (w + 12), y, w, h })); }
    over(ctx) {
      const p = this.phase, T = this.tall, B = this.big, cx = B.x + B.w / 2, me = this.human(this.turn), back = () => { ctx.fillStyle = 'rgba(15,12,28,.65)'; ctx.fillRect(0, 0, this.W, this.H); Draw.box(ctx, B.x, B.y, B.w, B.h, 22, '#352e4d'); };
      if (this.cover) { ctx.fillStyle = '#1d182b'; ctx.fillRect(0, 0, this.W, this.H); back(); Draw.text(ctx, this.name(this.cover.s) + '!', cx, B.y + 120, 54, COLORS[this.cover.s]); wrap(ctx, this.cover.why + ' Pass the screen over. No peeking!', cx, B.y + 215, B.w - 80, 26, C.cream); face(ctx, this.cover.s, cx, B.y + 350, 1.9); return; }
      if (p === 'end') { back(); const w = this.winner; Draw.text(ctx, w === null ? 'That was wrong!' : this.solo && w === 0 ? 'You solved it!' : this.name(w) + ' solved it!', cx, B.y + 60, 42, C.yellow); Draw.text(ctx, 'This is what really happened:', cx, B.y + 115, 24, C.cream); this.trio(ctx, this.answer, B.y + (T ? 240 : 160), T ? 176 : 200); return; }
      if (this.sheet === 'notes') { back(); Draw.text(ctx, 'Notebook', cx, B.y + 28, 30, C.yellow); if (T) wrap(ctx, 'Tap a line to mark it. Lines you know for sure are filled in.', cx, B.y + 78, B.w - 40, 19, C.cream); else Draw.text(ctx, 'Pick a line to mark it. Lines you know for sure are filled in. Purple cards are yours.', cx, B.y + 60, 18, C.cream); this.notebook(ctx, true); return; }
      if (this.sheet === 'log') {
        back(); Draw.text(ctx, 'Questions so far', cx, B.y + 30, 30, C.yellow); const l = this.log.slice(T ? -9 : -8), step = T ? 76 : 53; if (!l.length) Draw.text(ctx, 'Nobody has asked anything yet.', cx, B.y + 150, 24, C.cream);
        l.forEach((e, i) => { const y = B.y + 62 + i * step, own = e.by === this.viewer || e.shown === this.viewer; Draw.box(ctx, B.x + 14, y, B.w - 28, step - 6, 10, '#463d66'); Draw.circle(ctx, B.x + 38, y + (step - 6) / 2, 16, COLORS[e.by]); face(ctx, e.by, B.x + 38, y + (step - 6) / 2 + 1, 0.45); const no = e.pass.length ? 'No: ' + e.pass.map(s => this.name(s).split(' ').pop()).join(', ') + '. ' : '', yes = e.shown === null ? 'Nobody had any.' : this.name(e.shown).split(' ').pop() + ' showed ' + (own ? NAMES[e.card] + '.' : 'a card.'); Draw.text(ctx, e.ask.map(c => NAMES[c]).join(', '), B.x + 66, y + (step - 6) * 0.29, T ? 18 : 18, C.cream, 'left'); Draw.text(ctx, no + yes, B.x + 66, y + (step - 6) * 0.73, T ? 16.5 : 17, e.shown === null ? C.yellow : '#c9c0e8', 'left'); }); return;
      }
      if (p === 'show') { back(); const e = this.now; Draw.text(ctx, this.name(e.by) + ' asks:', cx, B.y + 38, 30, COLORS[e.by]); wrap(ctx, 'Was it ' + NAMES[e.ask[0]] + ', with the ' + NAMES[e.ask[1]].toLowerCase() + ', in the ' + NAMES[e.ask[2]].toLowerCase() + '?', cx, B.y + (T ? 130 : 110), B.w - 60, 27, C.cream); wrap(ctx, 'Pick a card to show. Only ' + this.name(e.by) + ' will see it.', cx, B.y + (T ? 340 : 215), B.w - 60, 24, C.yellow); return; }
      if (p === 'result') { back(); const e = this.now; wrap(ctx, this.said, cx, B.y + 56, B.w - 40, 34, C.yellow); if (e.card !== null) card(ctx, e.card, { x: cx - 120, y: B.y + (T ? 250 : 110), w: 240, h: 290 }); else { this.trio(ctx, e.ask, B.y + (T ? 250 : 130), 160); wrap(ctx, 'So these are your own cards, or the answer!', cx, B.y + (T ? 520 : 380), B.w - 60, 26, C.cream); } if (e.card !== null) Draw.text(ctx, 'It is in your notebook now.', cx, B.y + (T ? 600 : 445), 22, C.cream); return; }
      if (this.sheet === 'accuse' || p === 'guess' && me) { back(); const all = this.sheet === 'accuse'; Draw.text(ctx, all ? 'Who did it, with what, and where?' : 'You are in the ' + WHERE[this.at[this.turn]].toLowerCase() + '. Who, and with what?', cx, B.y + 26, T ? 25 : 28, C.yellow); if (all || T) Draw.text(ctx, all ? 'Be sure! If you are wrong, you are out.' : 'Red marks are cards you know are not the answer.', cx, B.y + 56, 18, C.cream); return; }
      if (['ask', 'heard', 'verdict'].includes(p)) {
        const a = p === 'verdict' ? this.blame : this.now, by = p === 'verdict' ? a.by : a.by, w = 300 + 170, x = this.grid.x + 9.5 * this.grid.s - w / 2, y = T ? 130 : 145; Draw.box(ctx, x - 4, y - 4, w + 8, 308, 20, COLORS[by]); Draw.box(ctx, x, y, w, 300, 18, '#352e4d'); Draw.text(ctx, this.says(by, p === 'verdict' ? 'say it was...' : 'ask everyone', p === 'verdict' ? 'says it was...' : 'asks everyone'), x + w / 2, y + 30, 25, COLORS[by]);
        (p === 'verdict' ? a.a : a.ask).forEach((c, i) => card(ctx, c, { x: x + 19 + i * 147, y: y + 58, w: 138, h: 168 })); wrap(ctx, p === 'verdict' ? 'Is that right?' : p === 'heard' ? this.said : 'Who can show a card?', x + w / 2, y + 262, w - 30, 22, C.cream);
      }
    }
  }
  Arcade.register({
    id: 'mystery', music: 'calm', name: 'Mystery Manor', color: '#c9b3ff', two: true, record: 'wins',
    goal: 'Lord Ashby is dead! Who did it, with what, and where?',
    keys: players => [['Move', 'roll, then pick a room'], ['Ask', 'about a person and a weapon in that room'], ['Clues', 'a card you are shown is not the answer'], ['Who', players === 2 ? 'Red, Blue and 2 computers' : 'you against 3 computers']],
    touch: players => [['Move', 'roll, then tap a room'], ['Ask', 'about a person and a weapon in that room'], ['Clues', 'a card you are shown is not the answer'], ['Who', players === 2 ? 'Red, Blue and 2 computers' : 'you against 3 computers']],
    view: env => (env.tall ? [0, 0, 600, 900] : null),
    saves: { get: g => (g.phase === 'end' || g.ended ? null : g.mark), set(g, d) { Object.assign(g, JSON.parse(JSON.stringify(d))); g.cover = null; g.viewer = null; g.begin(); }, label: d => d.log.length + (d.log.length === 1 ? ' question' : ' questions') },
    notes: ['Forgetful detectives, and a hint when you can solve it.', 'Careful detectives.', 'Detectives who miss nothing.'], create: env => new Game(env), parts: { Game, deduce, solved, route, NAMES },
    icon(ctx) {
      ctx.fillStyle = '#352e4d'; ctx.fillRect(0, 0, 320, 200); ctx.fillStyle = '#463d66'; for (let i = 0; i < 6; i++) ctx.fillRect(i * 60, 0, 30, 200); face(ctx, 3, 84, 116, 1.6); face(ctx, 5, 236, 112, 1.6);
      line(ctx, '#e0a520', 13, [178, 138], [204, 172]); Draw.circle(ctx, 158, 108, 36, '#e0a520'); Draw.circle(ctx, 158, 108, 28, '#cfe8f7'); Draw.text(ctx, '?', 158, 111, 44, C.ink);
    },
  });
})();
