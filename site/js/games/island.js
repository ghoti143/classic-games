'use strict';
(() => {
  const RES = ['wood', 'brick', 'wool', 'wheat', 'ore'];
  const LAND = ['#3f9e5a', '#d9744a', '#a9dd63', '#f4cd52', '#98a4bd', '#ead9a8'];   // the last one is desert
  const TEAM = ['#e8384f', '#2f6bff', '#8f45ef'], TEAM_NAMES = ['Red', 'Blue', 'Purple'];
  const COST = { road: [1, 1, 0, 0, 0], house: [1, 1, 1, 1, 0], city: [0, 0, 0, 2, 3], card: [0, 0, 1, 1, 1] };
  const LIMIT = { road: 15, house: 5, city: 4 };
  const NEEDS = { road: 'wood and brick', house: 'wood, brick, wool and wheat', city: '2 wheat and 3 ore', card: 'wool, wheat and ore' };
  const DECK = { guard: 14, star: 5, roads: 2, gift: 2, grab: 2 };
  const CARD = { guard: 'Guard', roads: '2 roads', gift: 'Pick 2', grab: 'Take all' };
  const pips = n => (n ? 6 - Math.abs(7 - n) : 0), total = h => h.reduce((a, b) => a + b, 0);
  const missing = (h, cost) => cost.reduce((n, c, k) => n + Math.max(0, c - h[k]), 0);

  // ---- Pictures
  const ICONS = [
    (ctx) => { ctx.fillStyle = '#7a4a22'; ctx.fillRect(-2, 7, 4, 6); ctx.fillStyle = '#1f7a40'; for (const y of [-12, -4]) { ctx.beginPath(); ctx.moveTo(0, y - 2); ctx.lineTo(10 + (y + 12) / 4, y + 13); ctx.lineTo(-10 - (y + 12) / 4, y + 13); ctx.fill(); } },
    (ctx) => { for (const [x, y, w] of [[-12, -9, 11], [1, -9, 11], [-7, 0, 14], [-12, 0, 4], [8, 0, 4], [-12, 9, 11], [1, 9, 11]]) Draw.box(ctx, x, y - 3, w, 7, 1.5, '#b3401f'); },
    (ctx) => { ctx.fillStyle = C.ink; ctx.fillRect(-6, 4, 3, 8); ctx.fillRect(3, 4, 3, 8); for (const [x, y] of [[-6, 0], [0, -4], [6, 0], [0, 3], [-3, -2], [4, -3]]) Draw.circle(ctx, x, y, 6, '#fff'); Draw.circle(ctx, 11, -3, 4.5, C.ink); Draw.circle(ctx, 12, -4, 1, '#fff'); },
    (ctx) => { ctx.strokeStyle = '#b3780f'; ctx.lineWidth = 2; for (const a of [-0.45, 0, 0.45]) { ctx.save(); ctx.translate(0, 12); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke(); ctx.fillStyle = '#dc940f'; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 2.4, -12 - i * 3.6, 1.9, 3.2, s * 0.5, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } },
    (ctx) => { const p = (c, ...q) => { ctx.fillStyle = c; ctx.beginPath(); q.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); }; p('#5d6883', [-13, 11], [-9, -3], [-2, -11], [7, -7], [13, 4], [11, 11]); p('#c9d2e6', [-9, -3], [-2, -11], [1, -1], [-5, 5]); p('#8390ad', [-2, -11], [7, -7], [1, -1]); },
  ];
  function icon(ctx, k, x, y, size) { ctx.save(); ctx.translate(x, y); ctx.scale(size / 28, size / 28); ICONS[k](ctx); ctx.restore(); }
  function house(ctx, x, y, s, color, city) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath();
    const line = city ? [[-17, 12], [-17, -5], [-9, -13], [-1, -5], [-1, -1], [16, -1], [16, 12]] : [[-11, 11], [-11, -3], [0, -13], [11, -3], [11, 11]];
    line.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath();
    ctx.fillStyle = color; ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fill();
    ctx.restore();
  }
  function road(ctx, a, b, color) {
    const at = t => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
    ctx.lineCap = 'round';
    for (const [w, c] of [[14, C.ink], [11, '#fff'], [7, color]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(...at(0.24)); ctx.lineTo(...at(0.76)); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  function hexPath(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i + 0.5) * Math.PI / 3; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
  function hexTile(ctx, h, r) {
    hexPath(ctx, h.x, h.y, r); ctx.fillStyle = '#f1dfae'; ctx.fill();
    hexPath(ctx, h.x, h.y, r - 4); ctx.fillStyle = LAND[h.k]; ctx.fill();
    if (h.k < 5) { icon(ctx, h.k, h.x, h.y - r * 0.42, r * 0.56); chip(ctx, h.x, h.y + r * 0.3, r * 0.33, h.n); }
  }
  function chip(ctx, x, y, r, n) {
    const hot = n === 6 || n === 8, c = hot ? '#d3203a' : C.ink;
    Draw.circle(ctx, x, y, r, '#fff8e6'); Draw.text(ctx, n, x, y - r * 0.14, r * 1.15, c);
    for (let i = 0, p = pips(n); i < p; i++) Draw.circle(ctx, x + (i - (p - 1) / 2) * r * 0.25, y + r * 0.62, r * 0.09, c);
  }
  function robber(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    Draw.box(ctx, -12, -8, 24, 26, 10, '#fff'); Draw.box(ctx, -10, -6, 20, 22, 8, '#2b2f45'); Draw.circle(ctx, 0, -10, 11, '#fff'); Draw.circle(ctx, 0, -10, 9, '#2b2f45');
    Draw.box(ctx, -8, -14, 16, 6, 3, '#fff8e6'); Draw.circle(ctx, -4, -11, 1.8, C.ink); Draw.circle(ctx, 4, -11, 1.8, C.ink);
    ctx.restore();
  }
  function die(ctx, x, y, s, n) {
    Draw.box(ctx, x, y, s, s, s * 0.2, '#fff8e6');
    const at = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n];
    for (const i of at) Draw.circle(ctx, x + s * (0.25 + (i % 3) * 0.25), y + s * (0.25 + Math.floor(i / 3) * 0.25), s * 0.09, C.ink);
  }
  function wrap(ctx, text, x, y, w, size, color) {
    ctx.font = '800 ' + size + 'px ui-rounded, "Arial Rounded MT Bold", "Helvetica Neue", sans-serif';
    const lines = [''];
    for (const word of text.split(' ')) {
      const next = (lines[lines.length - 1] + ' ' + word).trim();
      if (ctx.measureText(next).width > w) lines.push(word); else lines[lines.length - 1] = next;
    }
    lines.forEach((l, i) => Draw.text(ctx, l, x, y + (i - (lines.length - 1) / 2) * size * 1.15, size, color));
  }

  // ---- The island: hexes, corners (verts) and edges
  function makeBoard(cx, cy, r) {
    const hexes = [], verts = [], edges = [], vertAt = new Map(), edgeAt = new Map();
    for (let q = -2; q <= 2; q++) for (let s = -2; s <= 2; s++) if (Math.abs(q + s) <= 2) hexes.push({ x: cx + r * Math.sqrt(3) * (q + s / 2), y: cy + r * 1.5 * s, q, s });
    const near = (a, b) => Math.abs(a.q - b.q) + Math.abs(a.s - b.s) + Math.abs(a.q + a.s - b.q - b.s) === 2;
    const kinds = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5];
    let ok = false;
    while (!ok) {   // no two red numbers side by side
      shuffle(kinds); const numbers = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]);
      hexes.forEach((h, i) => { h.k = kinds[i]; h.n = h.k === 5 ? 0 : numbers.pop(); });
      const red = hexes.filter(h => pips(h.n) === 5);
      ok = !red.some(a => red.some(b => a !== b && near(a, b)));
    }
    hexes.forEach((h, hi) => {
      h.verts = [];
      for (let i = 0; i < 6; i++) {
        const a = (i + 0.5) * Math.PI / 3, x = h.x + Math.cos(a) * r, y = h.y + Math.sin(a) * r, key = Math.round(x / 4) + ',' + Math.round(y / 4);
        // Look at the neighbouring keys too, as rounding can go either way
        let id;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const k = (Math.round(x / 4) + dx) + ',' + (Math.round(y / 4) + dy); if (vertAt.has(k)) id = vertAt.get(k); }
        if (id === undefined) { id = verts.length; verts.push({ x, y, hexes: [], adj: [], edges: [], port: null }); vertAt.set(key, id); }
        verts[id].hexes.push(hi); h.verts.push(id);
      }
      h.verts.forEach((a, i) => {
        const b = h.verts[(i + 1) % 6], key = Math.min(a, b) + ',' + Math.max(a, b);
        if (edgeAt.has(key)) { edges[edgeAt.get(key)].coast = false; return; }
        const e = edges.length, A = verts[a], B = verts[b];
        edgeAt.set(key, e); edges.push({ a, b, x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, coast: true, h });
        A.adj.push(b); B.adj.push(a); A.edges.push(e); B.edges.push(e);
      });
    });
    const ring = edges.filter(e => e.coast).sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
    const types = shuffle([0, 1, 2, 3, 4, 5, 5, 5, 5]);
    const ports = [0, 3, 7, 10, 13, 17, 20, 23, 27].map((i, n) => {
      const e = ring[i], dx = e.x - e.h.x, dy = e.y - e.h.y, d = Math.hypot(dx, dy);
      verts[e.a].port = verts[e.b].port = types[n];
      return { k: types[n], x: e.x + dx / d * 27, y: e.y + dy / d * 27, e };
    });
    return { hexes, verts, edges, ports };
  }

  class Game {
    constructor(env) {
      this.env = env; this.tall = env.tall; this.humans = env.players;
      this.goal = env.byLevel(7, 8, 10);
      const [cx, cy, r] = this.tall ? [300, 262, 56] : [300, 300, 58];
      this.r = r; Object.assign(this, makeBoard(cx, cy, r));
      this.robber = this.hexes.findIndex(h => h.k === 5);
      this.p = [0, 1, 2].map(() => ({ hand: [0, 0, 0, 0, 0], cards: { guard: 0, star: 0, roads: 0, gift: 0, grab: 0 }, fresh: {}, guards: 0, road: 0 }));
      this.build = this.verts.map(() => null); this.roads = this.edges.map(() => -1);
      this.deck = shuffle([].concat(...Object.keys(DECK).map(k => Array(DECK[k]).fill(k))));
      this.longest = this.army = null;
      this.order = [0, 1, 2, 2, 1, 0]; this.turn = this.actor = 0; this.phase = 'house'; this.round = 1;
      this.menu = null; this.free = 0; this.dice = [3, 4]; this.rolling = 0; this.wait = 0.8; this.glow = 0; this.fly = []; this.time = 0; this.cur = null;
      this.fx = new Particles(); this.message = '';
      this.bg = Draw.layer(600, this.tall ? 530 : 600, ctx => this.paint(ctx));
      this.refresh();
    }
    name(p) { return this.env.players === 1 && p === 0 ? 'You' : TEAM_NAMES[p]; }
    human(p) { return p < this.humans; }
    say(text) { this.message = text; }
    points(p) {
      const built = this.build.reduce((n, b) => n + (b && b.p === p ? (b.city ? 2 : 1) : 0), 0);
      return built + this.p[p].cards.star + (this.longest === p ? 2 : 0) + (this.army === p ? 2 : 0);
    }
    count(p, kind) { return kind === 'road' ? this.roads.filter(o => o === p).length : this.build.filter(b => b && b.p === p && b.city === (kind === 'city')).length; }
    can(p, kind) { return missing(this.p[p].hand, COST[kind]) === 0; }
    pay(p, cost) { cost.forEach((c, k) => { this.p[p].hand[k] -= c; }); }
    rate(p, k) {
      let r = 4;
      this.verts.forEach((v, i) => { const b = this.build[i]; if (b && b.p === p && v.port !== null) { if (v.port === k) r = 2; else if (v.port === 5) r = Math.min(r, 3); } });
      return r;
    }

    // ---- Where things may go
    openCorner(v) { return !this.build[v] && this.verts[v].adj.every(a => !this.build[a]); }
    houseSpots(p, setup) {
      if (!setup && this.count(p, 'house') >= LIMIT.house) return [];
      return this.verts.map((_, i) => i).filter(i => this.openCorner(i) && (setup || this.verts[i].edges.some(e => this.roads[e] === p)));
    }
    citySpots(p) { return this.count(p, 'city') >= LIMIT.city ? [] : this.build.map((b, i) => (b && b.p === p && !b.city ? i : -1)).filter(i => i >= 0); }
    joins(p, v) { const b = this.build[v]; return b ? b.p === p : this.verts[v].edges.some(e => this.roads[e] === p); }
    roadSpots(p) {
      if (this.count(p, 'road') >= LIMIT.road) return [];
      return this.edges.map((_, i) => i).filter(i => this.roads[i] < 0 && (this.phase === 'road' ? this.edges[i].a === this.lastHouse || this.edges[i].b === this.lastHouse : this.joins(p, this.edges[i].a) || this.joins(p, this.edges[i].b)));
    }
    spotsFor(kind, p) { return kind === 'road' ? this.roadSpots(p) : kind === 'house' ? this.houseSpots(p) : this.citySpots(p); }

    // ---- Changes to the board
    place(kind, p, i) {
      const at = kind === 'road' ? this.edges[i] : this.verts[i];
      if (kind === 'road') this.roads[i] = p; else this.build[i] = { p, city: kind === 'city' };
      this.fx.burst(at.x, at.y, TEAM[p], 18);
      if (kind === 'road') Sound.tone(240, 0.1); else Sound.good();
      this.measure();
    }
    /// Length of a player's longest unbroken road
    roadLength(p) {
      const used = new Set();
      const walk = v => {
        let best = 0;
        for (const e of this.verts[v].edges) if (this.roads[e] === p && !used.has(e)) {
          used.add(e);
          const to = this.edges[e].a === v ? this.edges[e].b : this.edges[e].a, b = this.build[to];
          best = Math.max(best, 1 + (b && b.p !== p ? 0 : walk(to)));
          used.delete(e);
        }
        return best;
      };
      return Math.max(...this.verts.map((_, v) => walk(v)));
    }
    measure() {
      this.p.forEach((q, i) => { q.road = this.roadLength(i); });
      this.longest = this.award(this.longest, this.p.map(q => q.road), 5);
      this.army = this.award(this.army, this.p.map(q => q.guards), 3);
    }
    award(holder, list, least) {
      const best = Math.max(...list);
      if (best < least) return null;
      if (holder !== null && list[holder] === best) return holder;
      const top = list.map((n, i) => (n === best ? i : -1)).filter(i => i >= 0);
      return top.length === 1 ? top[0] : null;
    }
    gain(p, k, n, from) {
      this.p[p].hand[k] += n;
      const to = this.chipAt(p);
      for (let i = 0; i < n; i++) this.fly.push({ k, x: from.x, y: from.y, tx: to.x + 50, ty: to.y + 25, t: -i * 0.12 });
    }
    produce(n) {
      let any = 0;
      this.hexes.forEach((h, i) => {
        if (h.n !== n || i === this.robber) return;
        h.verts.forEach(v => { const b = this.build[v]; if (b) { this.gain(b.p, h.k, b.city ? 2 : 1, h); any++; } });
      });
      this.glow = 1.4; this.lit = n;
      if (any) Sound.good(); else Sound.tick();
      return any;
    }

    // ---- Turns
    roll() { this.rolling = 0.7; this.refresh(); }
    rolled() {
      this.dice = [1 + randInt(6), 1 + randInt(6)];
      this.land(this.dice[0] + this.dice[1]);
    }
    land(n) {
      const who = this.name(this.turn) + ' rolled ' + n + '. ';
      if (n !== 7) { this.phase = 'main'; this.actor = this.turn; this.say(who + (this.produce(n) ? 'Goods for everyone on ' + n + '!' : 'Nobody has a house there.')); this.refresh(); return; }
      Sound.bad(); this.say(who + 'The robber moves!');
      // On Easy nobody loses goods to a full hand.
      this.drops = this.env.level === 0 ? [] : this.p.map((q, p) => ({ p, n: total(q.hand) > 7 ? Math.floor(total(q.hand) / 2) : 0 })).filter(d => d.n);
      this.nextDrop();
    }
    nextDrop() {
      while (this.drops.length && !this.drops[0].n) this.drops.shift();
      if (this.drops.length) { this.phase = 'drop'; this.actor = this.drops[0].p; } else { this.phase = 'robber'; this.actor = this.turn; }
      this.refresh();
    }
    drop(k) {
      const d = this.drops[0];
      this.p[d.p].hand[k]--; d.n--; Sound.tick(); this.nextDrop();
    }
    moveRobber(i) {
      this.robber = i; Sound.boom();
      const rich = [...new Set(this.hexes[i].verts.map(v => this.build[v]).filter(Boolean).map(b => b.p))].filter(p => p !== this.turn && total(this.p[p].hand));
      this.victims = rich;
      if (rich.length > 1 && this.human(this.turn)) { this.phase = 'steal'; this.refresh(); return; }
      if (rich.length) this.steal(rich.sort((a, b) => this.points(b) - this.points(a))[0]);
      else { this.say(this.name(this.turn) + ' moved the robber.'); this.back(); }
    }
    steal(from) {
      const bag = []; this.p[from].hand.forEach((n, k) => { for (let i = 0; i < n; i++) bag.push(k); });
      const k = pick(bag); this.p[from].hand[k]--; this.p[this.turn].hand[k]++;
      this.say(this.name(this.turn) + ' took 1 ' + RES[k] + ' from ' + this.name(from) + '.');
      this.back();
    }
    back() { this.phase = 'main'; this.actor = this.turn; this.menu = null; this.refresh(); }
    endTurn() {
      this.p[this.turn].fresh = {}; this.menu = null; this.free = 0; this.played = this.asked = false;
      this.turn = this.actor = (this.turn + 1) % 3; this.phase = 'roll'; this.wait = 0.7;
      if (this.turn === 0) this.round++;
      Sound.tick(); this.say(''); this.refresh();
    }
    setupPlace(i) {
      const p = this.actor;
      if (this.phase === 'house') {
        this.place('house', p, i); this.lastHouse = i;
        if (this.order.length <= 3) this.verts[i].hexes.forEach(h => { if (this.hexes[h].k < 5) this.gain(p, this.hexes[h].k, 1, this.hexes[h]); });
        this.phase = 'road';
      } else {
        this.place('road', p, i); this.order.shift();
        if (this.order.length) { this.phase = 'house'; this.turn = this.actor = this.order[0]; } else { this.phase = 'roll'; this.turn = this.actor = 0; }
        this.wait = 0.7;
      }
      this.refresh();
    }
    /// Buys and places a road, house or city.
    make(kind, i) {
      const p = this.turn;
      if (kind === 'road' && this.free) { this.free--; if (!this.free || !this.roadSpots(p).length) { this.free = 0; this.menu = null; } } else { this.pay(p, COST[kind]); this.menu = null; }
      const before = [this.longest, this.army];
      this.place(kind, p, i);
      this.say(this.name(p) + ' built a ' + kind + '.' + (this.longest === p && before[0] !== p ? ' Longest road: 2 points!' : ''));
      if (this.free && !this.roadSpots(p).length) { this.free = 0; this.menu = null; }
      this.refresh();
    }
    buyCard() {
      const p = this.turn, q = this.p[p], card = this.deck.pop();
      this.pay(p, COST.card); q.cards[card]++; Sound.good();
      if (card !== 'star') q.fresh[card] = (q.fresh[card] || 0) + 1;
      this.say(!this.human(p) ? this.name(p) + ' bought a card.' : card === 'star' ? 'A star card: 1 point!' : 'You got: ' + CARD[card] + '. Use it next turn.');
      this.refresh();
    }
    ready(p, card) { const q = this.p[p]; return this.played ? 0 : q.cards[card] - (q.fresh[card] || 0); }
    use(card) { this.p[this.turn].cards[card]--; this.played = true; this.menu = null; Sound.blip(); }
    playGuard() {
      this.use('guard'); this.p[this.turn].guards++; const had = this.army; this.measure();
      this.phase = 'robber'; this.say(this.name(this.turn) + ' sent a guard.' + (this.army === this.turn && had !== this.turn ? ' Biggest guard: 2 points!' : '')); this.refresh();
    }
    playRoads() { this.use('roads'); this.free = Math.min(2, LIMIT.road - this.count(this.turn, 'road')); this.menu = 'road'; this.say(this.name(this.turn) + ' got 2 free roads.'); this.refresh(); }
    playGrab(k) {
      this.use('grab'); let n = 0;
      this.p.forEach((q, i) => { if (i !== this.turn) { n += q.hand[k]; q.hand[k] = 0; } });
      this.p[this.turn].hand[k] += n; this.say(this.name(this.turn) + ' took all the ' + RES[k] + ': ' + n + '.'); this.refresh();
    }
    bank(give, get) {
      const p = this.turn, r = this.rate(p, give);
      this.p[p].hand[give] -= r; this.p[p].hand[get]++; this.menu = null; Sound.good();
      this.say(this.name(p) + ' swapped ' + r + ' ' + RES[give] + ' for 1 ' + RES[get] + '.'); this.refresh();
    }
    swap(a, b, give, get) {
      const A = this.p[a].hand, B = this.p[b].hand;
      A[give]--; B[give]++; B[get]--; A[get]++; Sound.good();
      this.say(this.name(a) + ' and ' + this.name(b) + ' swapped ' + RES[give] + ' for ' + RES[get] + '.');
    }
    /// The player whose turn it is asks the others for a one-for-one swap.
    offer(give, get) {
      const p = this.turn, others = [1, 2].map(d => (p + d) % 3).filter(o => this.p[o].hand[get]);
      this.menu = null;
      const yes = others.filter(o => !this.human(o) && this.likes(o, get, give, p));
      if (yes.length) { this.swap(p, yes[0], give, get); this.refresh(); return; }
      const kid = others.find(o => this.human(o));
      if (kid === undefined) { this.say('Nobody wants that swap.'); Sound.tick(); this.refresh(); return; }
      this.asking = { to: kid, give, get }; this.phase = 'ask'; this.actor = kid; Sound.blip(); this.refresh();
    }
    answer(yes) {
      const a = this.asking;
      if (yes) this.swap(this.turn, a.to, a.give, a.get); else this.say(this.name(a.to) + ' said no.');
      this.back();
    }

    // ---- What a person can press right now
    refresh() {
      this.checkWin();
      this.spots = []; this.buttons = []; this.cur = null; this.wait = Math.max(this.wait, 0.45);
      const solo = this.env.players === 1;
      this.env.hud({ Goal: this.goal + ' points' });
      const p = this.actor;
      if (this.won !== undefined || this.rolling > 0 || !this.human(p)) return;
      const q = this.p[p], me = solo ? '' : TEAM_NAMES[p] + ': ', B = this.buttons, add = o => B.push(o);
      const spots = (kind, ids, act) => { this.spots = ids.map(i => ({ kind, i, x: (kind === 'edge' ? this.edges : kind === 'hex' ? this.hexes : this.verts)[i].x, y: (kind === 'edge' ? this.edges : kind === 'hex' ? this.hexes : this.verts)[i].y, act: () => act(i) })); };
      const goods = (ok, act, sub) => RES.forEach((r, k) => add({ label: r, res: k, sub: sub(k), on: ok(k), act: () => act(k), why: 'Pick another one.' }));
      const go = menu => () => { this.menu = menu; this.refresh(); };
      const cancel = () => add({ label: 'Back', on: true, act: () => { this.menu = null; this.say(''); this.refresh(); } });
      this.ask = '';
      if (this.phase === 'house') {
        this.ask = me + (this.order.length > 3 ? 'Tap a corner for your first house. Red numbers are lucky!' : 'Now your second house.');
        const ids = this.houseSpots(p, true); spots('vert', ids, i => this.setupPlace(i));
        if (this.env.level === 0) { const best = ids.slice().sort((a, b) => this.worth(b, p) - this.worth(a, p)).slice(0, 3); this.spots.forEach(s => { s.star = best.includes(s.i); }); this.ask += ' Stars are good spots.'; }
      } else if (this.phase === 'road') { this.ask = me + 'Add a road next to your house.'; spots('edge', this.roadSpots(p), i => this.setupPlace(i)); }
      else if (this.phase === 'drop') { this.ask = me + 'Too many goods! Give back ' + this.drops[0].n + '.'; goods(k => q.hand[k] > 0, k => this.drop(k), k => 'have ' + q.hand[k]); }
      else if (this.phase === 'robber') { this.ask = me + 'Move the robber. That land stops making goods.'; spots('hex', this.hexes.map((_, i) => i).filter(i => i !== this.robber), i => this.moveRobber(i)); }
      else if (this.phase === 'steal') { this.ask = me + 'Take 1 from who?'; this.victims.forEach(v => add({ label: this.name(v), team: v, sub: total(this.p[v].hand) + ' goods', on: true, act: () => this.steal(v) })); }
      else if (this.phase === 'ask') {
        const a = this.asking; this.ask = me + this.name(this.turn) + ' will give you 1 ' + RES[a.give] + ' for 1 ' + RES[a.get] + '. OK?';
        add({ label: 'Yes', on: true, main: true, act: () => this.answer(true) }); add({ label: 'No', on: true, act: () => this.answer(false) });
      } else if (this.phase === 'roll') { this.ask = me + 'Your turn! Roll the dice.'; add({ label: 'Roll', dice: true, on: true, main: true, act: () => this.roll() }); }
      else if (this.menu === 'road' || this.menu === 'house' || this.menu === 'city') {
        const kind = this.menu;
        this.ask = me + (kind === 'city' ? 'Tap a house to make it a city.' : 'Tap a glowing spot for your ' + kind + (this.free ? '. Free roads: ' + this.free : '') + '.');
        spots(kind === 'road' ? 'edge' : 'vert', this.spotsFor(kind, p), i => this.make(kind, i));
        if (this.free) add({ label: 'Skip', on: true, act: () => { this.free = 0; this.back(); } }); else cancel();
      } else if (this.menu === 'cards') {
        this.ask = me + 'Use one card a turn. Guard moves the robber; Pick 2 gives 2 goods; Take all gets one kind from everybody.';
        add({ label: 'Buy', cost: 'card', on: this.deck.length > 0 && this.can(p, 'card'), act: () => { this.menu = null; this.buyCard(); }, why: this.deck.length ? 'A card needs ' + NEEDS.card + '.' : 'All the cards are gone.' });
        const act = { guard: () => this.playGuard(), roads: () => this.playRoads(), gift: () => { this.use('gift'); this.gift = 2; this.menu = 'gift'; this.refresh(); }, grab: go('grab') };
        for (const c of Object.keys(CARD)) add({ label: CARD[c], sub: 'have ' + q.cards[c], on: this.ready(p, c) > 0 && (c !== 'roads' || this.roadSpots(p).length > 0), act: act[c], why: this.played ? 'Only one card each turn.' : q.cards[c] ? 'You can use that one next turn.' : 'You do not have that card.' });
        cancel();
      } else if (this.menu === 'gift') { this.ask = me + 'Pick ' + this.gift + ' goods.'; goods(() => true, k => { this.gain(p, k, 1, { x: 300, y: 300 }); Sound.tick(); if (!--this.gift) this.menu = null; this.refresh(); }, k => 'have ' + q.hand[k]); }
      else if (this.menu === 'grab') { this.ask = me + 'Take all of what?'; goods(() => true, k => this.playGrab(k), k => 'have ' + q.hand[k]); cancel(); }
      else if (this.menu === 'give') { this.ask = me + 'What will you give away?'; goods(k => q.hand[k] > 0, k => { this.give = k; this.menu = 'get'; this.refresh(); }, k => 'have ' + q.hand[k]); cancel(); }
      else if (this.menu === 'get') { this.ask = me + 'What do you want for your ' + RES[this.give] + '?'; goods(k => k !== this.give, k => { this.get = k; this.menu = 'deal'; this.refresh(); }, k => 'have ' + q.hand[k]); cancel(); }
      else if (this.menu === 'deal') {
        const r = this.rate(p, this.give); this.ask = me + 'Swap ' + RES[this.give] + ' for ' + RES[this.get] + ' with who?';
        add({ label: 'Players', sub: '1 for 1', on: true, act: () => this.offer(this.give, this.get) });
        add({ label: 'Harbor', sub: r + ' for 1', on: q.hand[this.give] >= r, act: () => this.bank(this.give, this.get), why: 'The harbor wants ' + r + ' ' + RES[this.give] + '.' }); cancel();
      } else {
        for (const kind of ['road', 'house', 'city']) {
          const room = this.spotsFor(kind, p).length > 0;
          add({ label: kind, cost: kind, on: room && this.can(p, kind), act: go(kind), why: !this.can(p, kind) ? 'A ' + kind + ' needs ' + NEEDS[kind] + '.' : kind === 'house' ? 'Build more roads first. Houses need space.' : 'No place for a ' + kind + ' now.' });
        }
        add({ label: 'cards', cost: 'card', on: true, act: go('cards') });
        add({ label: 'trade', sub: 'swap goods', on: total(q.hand) > 0, act: go('give'), why: 'You have nothing to trade.' });
        add({ label: 'End turn', on: true, main: true, act: () => this.endTurn() });
        if (!this.message) this.ask = me + 'Build, trade, or end your turn.';
      }
      B.forEach((b, i) => Object.assign(b, this.buttonAt(i, B.length)));
    }
    checkWin() {
      if (this.won !== undefined || this.order.length) return;
      // A stuck game ends too, with the leader winning.
      const late = this.round > 80, best = [0, 1, 2].sort((a, b) => this.points(b) - this.points(a))[0];
      if (this.points(this.turn) >= this.goal) this.won = this.turn; else if (late) this.won = best; else return;
      this.ending = 1.6; this.say(this.name(this.won) + (this.name(this.won) === 'You' ? ' win!' : ' wins!'));
    }

    // ---- Computer players
    worth(v, p) {
      const seen = new Set(); this.verts.forEach((q, i) => { const b = this.build[i]; if (b && b.p === p) q.hexes.forEach(h => seen.add(this.hexes[h].k)); });
      let t = this.verts[v].port !== null ? 0.8 : 0;
      for (const i of this.verts[v].hexes) { const h = this.hexes[i]; t += pips(h.n); if (h.k < 5 && !seen.has(h.k)) { t += 1.1; seen.add(h.k); } }
      return t;
    }
    choose(ids, score) { const fuzz = this.env.byLevel(4, 1.2, 0); return ids.map(i => [score(i) + rand(0, fuzz), i]).sort((a, b) => b[0] - a[0])[0][1]; }
    /// The best open corner to head for, and the first road on the way there.
    route(p) {
      const seen = new Map(), open = []; let best = null;
      this.verts.forEach((_, v) => { if (this.joins(p, v)) { seen.set(v, null); open.push([v, 0, null]); } });
      while (open.length) {
        const [v, d, first] = open.shift();
        if (d && this.openCorner(v)) { const s = this.worth(v, p) - d * 2.4; if (!best || s > best.s) best = { s, first, d }; }
        if (d >= 4 || this.build[v] && this.build[v].p !== p) continue;
        for (const e of this.verts[v].edges) {
          const to = this.edges[e].a === v ? this.edges[e].b : this.edges[e].a;
          if (this.roads[e] < 0 && !seen.has(to)) { seen.set(to, e); open.push([to, d + 1, first === null ? e : first]); }
        }
      }
      return best;
    }
    plan(p) {
      const h = this.p[p].hand, houses = this.houseSpots(p), cities = this.citySpots(p);
      if (cities.length && (!houses.length || missing(h, COST.city) <= missing(h, COST.house))) if (!houses.length || missing(h, COST.city) < 3) if (houses.length || missing(h, COST.city) < 3 || !this.route(p)) return 'city';
      if (houses.length) return 'house';
      if (this.roadSpots(p).length && this.count(p, 'house') < LIMIT.house && this.route(p)) return 'road';
      return cities.length ? 'city' : this.deck.length ? 'card' : null;
    }
    likes(p, lose, win, asker) {
      const h = this.p[p].hand, kind = this.plan(p);
      if (!kind || !h[lose] || this.points(asker) >= this.goal - 2) return false;
      const after = h.slice(); after[lose]--; after[win]++;
      const a = missing(h, COST[kind]), b = missing(after, COST[kind]);
      return b < a || b === a && h[lose] - COST[kind][lose] >= 2 && h[win] === 0;
    }
    think() {
      const p = this.actor, q = this.p[p], h = q.hand;
      if (this.phase === 'house') return this.setupPlace(this.choose(this.houseSpots(p, true), v => this.worth(v, p)));
      if (this.phase === 'road') {
        return this.setupPlace(this.choose(this.roadSpots(p), e => {
          const to = this.edges[e].a === this.lastHouse ? this.edges[e].b : this.edges[e].a;
          return Math.max(0, ...this.verts[to].adj.filter(v => this.openCorner(v)).map(v => this.worth(v, p)));
        }));
      }
      if (this.phase === 'drop') { const cost = COST[this.plan(p) || 'card']; return this.drop([0, 1, 2, 3, 4].filter(k => h[k]).sort((a, b) => (h[b] - cost[b]) - (h[a] - cost[a]))[0]); }
      if (this.phase === 'robber') {
        return this.moveRobber(this.choose(this.hexes.map((_, i) => i).filter(i => i !== this.robber), i => this.hexes[i].verts.reduce((n, v) => {
          const b = this.build[v]; return n + (b ? pips(this.hexes[i].n) * (b.city ? 2 : 1) * (b.p === p ? -3 : 1 + this.points(b.p) / 5) : 0);
        }, 0)));
      }
      if (this.phase === 'roll') return this.roll();
      if (this.free) return this.make('road', (this.route(p) || { first: this.roadSpots(p)[0] }).first);
      const want = this.plan(p), cost = want && COST[want], need = cost && [0, 1, 2, 3, 4].filter(k => cost[k] > h[k]);
      // Cards first
      if (this.ready(p, 'guard') > 0 && (this.hexes[this.robber].verts.some(v => this.build[v] && this.build[v].p === p) || Math.random() < 0.3)) return this.playGuard();
      if (this.ready(p, 'roads') > 0 && this.route(p) && this.count(p, 'road') < LIMIT.road - 1) return this.playRoads();
      if (this.ready(p, 'gift') > 0 && want) { this.use('gift'); for (let i = 0; i < 2; i++) { const k = [0, 1, 2, 3, 4].find(j => cost[j] > h[j]); this.gain(p, k === undefined ? 4 : k, 1, { x: 300, y: 300 }); } this.say(this.name(p) + ' picked 2 goods.'); return this.refresh(); }
      if (this.ready(p, 'grab') > 0) {
        const out = k => this.p.reduce((n, o, i) => n + (i === p ? 0 : o.hand[k]), 0), k = [0, 1, 2, 3, 4].sort((a, b) => out(b) - out(a))[0];
        if (out(k) >= 3) return this.playGrab(k);
      }
      if (want && !need.length) {
        if (want === 'card') return this.buyCard();
        if (want === 'road') return this.make('road', this.route(p).first);
        return this.make(want, this.choose(this.spotsFor(want, p), v => this.worth(v, p)));
      }
      if (want && !(this.env.level === 0 && Math.random() < 0.5)) {
        const spare = k => h[k] - cost[k];
        const g = [0, 1, 2, 3, 4].filter(k => spare(k) >= this.rate(p, k))[0];
        if (g !== undefined) return this.bank(g, need[0]);
        const s = [0, 1, 2, 3, 4].filter(k => spare(k) > 0).sort((a, b) => spare(b) - spare(a))[0];
        if (!this.asked && s !== undefined && Math.random() < 0.6) {
          const get = need.find(k => this.p.some((o, i) => i !== p && o.hand[k]));
          if (get !== undefined) { this.asked = true; return this.offer(s, get); }
        }
      }
      // Too many goods to hold on to safely
      if (total(h) > 7) {
        if (this.deck.length && this.can(p, 'card')) return this.buyCard();
        if (this.can(p, 'road') && this.roadSpots(p).length && this.route(p)) return this.make('road', this.route(p).first);
      }
      return this.endTurn();
    }

    update(dt) {
      this.time += dt; this.glow -= dt; this.fx.update(dt);
      for (const f of this.fly) f.t += dt / 0.7;
      this.fly = this.fly.filter(f => f.t < 1);
      if (this.won !== undefined) {
        if ((this.ending -= dt) > 0) return;
        const w = this.won, solo = this.env.players === 1, list = [0, 1, 2].map(i => this.name(i) + ' ' + this.points(i)).join(', ');
        this.env.over({ win: w < this.env.players, title: solo && w === 0 ? 'You win!' : TEAM_NAMES[w] + ' wins!', text: 'Points: ' + list + '.' });
      } else if (this.rolling > 0) {
        if ((this.rolling -= dt) <= 0) { this.rolling = 0; this.rolled(); }
      } else if (!this.human(this.actor) && (this.wait -= dt) <= 0) { this.wait = 0; this.think(); this.wait = Math.max(this.wait, 0.75); }
    }

    // ---- Input
    pointer(type, x, y) {
      if (type !== 'down') return;
      const near = this.spots.map(s => [Math.hypot(s.x - x, s.y - y), s]).sort((a, b) => a[0] - b[0])[0];
      if (near && near[0] < (near[1].kind === 'hex' ? this.r * 0.85 : 34)) { this.press(near[1]); return; }
      const b = this.buttons.find(q => x >= q.bx && x <= q.bx + q.w && y >= q.by && y <= q.by + q.h);
      if (b) this.press(b);
    }
    press(t) {
      if (t.on === false) { this.say(t.why); this.ask = ''; Sound.tick(); return; }
      if (t.label && !t.main) Sound.tick();
      t.act();
    }
    key(k, dir, repeat) {
      const all = [...this.spots, ...this.buttons];
      if (!all.length) return;
      if (dir) {
        if (!this.cur) { this.cur = this.spots[0] || this.buttons.find(b => b.main) || all[0]; return; }
        const c = this.cur, [dx, dy] = DIRS[dir];
        const far = t => { const a = (t.x - c.x) * dx + (t.y - c.y) * dy, b = Math.abs((t.x - c.x) * dy) + Math.abs((t.y - c.y) * dx); return a > 4 ? a + b * 2 : Infinity; };
        const next = all.slice().sort((a, b) => far(a) - far(b))[0];
        if (far(next) < Infinity) { this.cur = next; Sound.tick(); }
      } else if ((k === 'space' || k === 'enter') && !repeat) {
        if (this.cur) this.press(this.cur); else if (this.phase === 'roll') this.press(this.buttons[0]); else this.cur = this.spots[0] || this.buttons[0];
      }
    }

    // ---- Drawing
    chipAt(p) { return this.tall ? { x: 6 + p * 197, y: 530, w: 193, h: 54 } : { x: 604 + p * 118, y: 8, w: 112, h: 76 }; }
    buttonAt(i, n) {
      const cols = this.tall ? 3 : 2, w = this.tall ? 191 : 171, h = this.tall ? 85 : 104, x0 = this.tall ? 6 : 604, y0 = this.tall ? 722 : 268;
      const wide = n === 1, bw = wide ? (this.tall ? 588 : 348) : w, bx = x0 + (wide ? 0 : i % cols) * (w + 6.5), by = y0 + Math.floor(i / cols) * (h + 6);
      return { bx, by, w: bw, h, x: bx + bw / 2, y: by + h / 2 };
    }
    paint(ctx) {
      ctx.fillStyle = '#2b87c9'; ctx.fillRect(0, 0, 600, 600);
      for (const h of this.hexes) { hexPath(ctx, h.x, h.y, this.r + 9); ctx.fillStyle = '#57aee6'; ctx.fill(); }
      for (const p of this.ports) {
        ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 5;
        for (const v of [this.verts[p.e.a], this.verts[p.e.b]]) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(v.x, v.y); ctx.stroke(); }
      }
      for (const h of this.hexes) hexTile(ctx, h, this.r);
      for (const p of this.ports) {
        Draw.circle(ctx, p.x, p.y, 20, '#8a5a30'); Draw.circle(ctx, p.x, p.y, 17, p.k === 5 ? C.cream : LAND[p.k]);
        if (p.k === 5) Draw.text(ctx, '3:1', p.x, p.y + 1, 17, C.ink); else { icon(ctx, p.k, p.x, p.y - 4, 18); Draw.text(ctx, '2:1', p.x, p.y + 10, 12, C.ink); }
      }
    }
    drawBoard(ctx) {
      ctx.drawImage(this.bg, 0, 0, 600, this.tall ? 530 : 600);
      if (this.glow > 0) for (const h of this.hexes) if (h.n === this.lit) { hexPath(ctx, h.x, h.y, this.r - 5); ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(1, this.glow) + ')'; ctx.lineWidth = 8; ctx.stroke(); }
      const r = this.hexes[this.robber];
      this.roads.forEach((o, i) => { if (o >= 0) road(ctx, this.verts[this.edges[i].a], this.verts[this.edges[i].b], TEAM[o]); });
      this.build.forEach((b, i) => { if (b) house(ctx, this.verts[i].x, this.verts[i].y, 1.05, TEAM[b.p], b.city); });
      robber(ctx, r.x + this.r * 0.5, r.y - 2, 1.05);
      const beat = 1 + Math.sin(this.time * 6) * 0.12;
      for (const s of this.spots) {
        const on = s === this.cur;
        if (s.kind === 'hex') { hexPath(ctx, s.x, s.y, this.r - 6); ctx.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.55)'; ctx.lineWidth = on ? 10 : 4 * beat; ctx.stroke(); }
        else if (s.star) { Draw.circle(ctx, s.x, s.y, 19 * beat, C.ink); Draw.star(ctx, s.x, s.y, 16 * beat, C.yellow); }
        else { Draw.circle(ctx, s.x, s.y, 13 * beat, C.ink); Draw.circle(ctx, s.x, s.y, 10.5 * beat, C.yellow); }
        if (on && s.kind !== 'hex') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(s.x, s.y, 21, 0, Math.PI * 2); ctx.stroke(); }
      }
      if (!this.order.length) {
        const shake = this.rolling > 0, d = shake ? [1 + randInt(6), 1 + randInt(6)] : this.dice;
        d.forEach((n, i) => die(ctx, 12 + i * 52 + (shake ? rand(-3, 3) : 0), 12 + (shake ? rand(-3, 3) : 0), 46, n));
      }
    }
    draw(ctx) {
      ctx.fillStyle = C.ink; ctx.fillRect(0, 0, 960, 900);
      this.drawBoard(ctx);
      for (let p = 0; p < 3; p++) {
        const c = this.chipAt(p), q = this.p[p], now = p === this.turn;
        if (now) Draw.box(ctx, c.x, c.y, c.w, c.h, 12, C.yellow);
        Draw.box(ctx, c.x + 3, c.y + 3, c.w - 6, c.h - 6, 10, TEAM[p]);
        const medals = (this.longest === p ? 1 : 0) + (this.army === p ? 1 : 0);
        if (this.tall) {
          Draw.text(ctx, this.name(p), c.x + 12, c.y + 28, 22, '#fff', 'left');
          Draw.star(ctx, c.x + 104, c.y + 26, 11, C.yellow); Draw.text(ctx, this.points(p), c.x + 118, c.y + 28, 23, '#fff', 'left');
          Draw.box(ctx, c.x + 146, c.y + 14, 15, 24, 3, '#fff'); Draw.text(ctx, total(q.hand), c.x + 165, c.y + 28, 20, '#fff', 'left');
        } else {
          Draw.text(ctx, this.name(p), c.x + c.w / 2, c.y + 23, 21, '#fff');
          Draw.star(ctx, c.x + 21, c.y + 52, 11, C.yellow); Draw.text(ctx, this.points(p), c.x + 34, c.y + 54, 22, '#fff', 'left');
          Draw.box(ctx, c.x + 65, c.y + 41, 14, 22, 3, '#fff'); Draw.text(ctx, total(q.hand), c.x + 83, c.y + 54, 20, '#fff', 'left');
        }
        // Medals: R for the longest road, G for the biggest guard
        let x = c.x + c.w - 9 - (medals - 1) * 22;
        for (const [on, l] of [[this.longest === p, 'R'], [this.army === p, 'G']]) if (on) { Draw.circle(ctx, x, c.y + 5, 11, C.yellow); Draw.text(ctx, l, x, c.y + 6, 15, C.ink); x += 22; }
      }
      const [px, pw] = this.tall ? [6, 588] : [604, 348], my = this.tall ? 616 : 131, text = this.message && this.ask && this.menu === null && this.phase === 'roll' ? this.ask : this.ask || this.message;
      wrap(ctx, text, px + pw / 2, my, pw - 10, text.length > 95 && !this.tall ? 18 : 22, C.cream);
      // Goods of whoever is choosing, or the last person who did
      if (this.human(this.actor)) this.seen = this.actor;
      const hand = this.p[this.seen || 0].hand, hy = this.tall ? 650 : 178, hh = this.tall ? 66 : 82, hw = (pw - 24) / 5;
      hand.forEach((n, k) => {
        const x = px + k * (hw + 6);
        ctx.globalAlpha = n ? 1 : 0.4; Draw.box(ctx, x, hy, hw, hh, 10, LAND[k]);
        if (this.tall) { icon(ctx, k, x + 34, hy + 33, 42); Draw.text(ctx, n, x + 80, hy + 35, 34, C.ink); } else { icon(ctx, k, x + hw / 2, hy + 25, 34); Draw.text(ctx, n, x + hw / 2, hy + 62, 29, C.ink); }
        ctx.globalAlpha = 1;
      });
      for (const b of this.buttons) {
        ctx.globalAlpha = b.on ? 1 : 0.45;
        const color = b.team !== undefined ? TEAM[b.team] : b.main ? C.yellow : '#333a5e', ink = b.main ? C.ink : C.cream;
        if (b === this.cur) Draw.box(ctx, b.bx - 4, b.by - 4, b.w + 8, b.h + 8, 18, '#fff');
        Draw.box(ctx, b.bx, b.by, b.w, b.h, 14, color);
        const label = b.label[0].toUpperCase() + b.label.slice(1);
        if (b.res !== undefined) { icon(ctx, b.res, b.bx + 36, b.y, 44); Draw.text(ctx, label, b.x + 26, b.y - 13, 25, ink); Draw.text(ctx, b.sub, b.x + 26, b.y + 16, 20, C.dim); }
        else if (b.cost || b.sub) {
          Draw.text(ctx, label, b.x, b.y - 17, 27, ink);
          if (b.sub) Draw.text(ctx, b.sub, b.x, b.y + 18, 20, C.dim);
          else { const list = [].concat(...COST[b.cost].map((n, k) => Array(n).fill(k))); list.forEach((k, i) => { const x = b.x + (i - (list.length - 1) / 2) * 31; Draw.circle(ctx, x, b.y + 19, 15, LAND[k]); icon(ctx, k, x, b.y + 19, 22); }); }
        } else Draw.text(ctx, label, b.x, b.y + 2, 30, ink);
        ctx.globalAlpha = 1;
      }
      for (const f of this.fly) if (f.t >= 0) { const t = f.t * f.t, x = f.x + (f.tx - f.x) * t, y = f.y + (f.ty - f.y) * t; Draw.circle(ctx, x, y, 19, '#fff'); icon(ctx, f.k, x, y, 26); }
      this.fx.draw(ctx);
    }
  }

  const ISLAND_KEYS = 'robber p build roads deck longest army order turn actor phase round free played asked drops victims asking lastHouse dice message';
  Arcade.register({
    id: 'island', music: 'calm', name: 'Island Builders', color: '#6cc5f5', two: true, record: 'wins',
    goal: 'Collect goods and build roads, houses and cities. First to the goal wins!',
    keys: players => [['Click', 'everything (or arrow keys and Space)'], ['Dice', 'land with that number makes goods'], ['Points', 'house 1, city 2'], ['Who', players === 2 ? 'Red and Blue play, Purple is the computer' : 'you against 2 computers']],
    touch: players => [['Tap', 'the glowing spots and the buttons'], ['Dice', 'land with that number makes goods'], ['Points', 'house 1, city 2'], ['Who', players === 2 ? 'Red and Blue; Purple is the computer' : 'you against 2 computers']],
    view: env => (env.tall ? [0, 0, 600, 900] : null),
    saves: {
      get: g => (g.won === undefined ? Object.assign(keep(g, ISLAND_KEYS), { land: g.hexes.map(h => [h.k, h.n]), harbors: g.ports.map(p => p.k) }) : null),
      set(g, d) {
        d.land.forEach(([k, n], i) => { g.hexes[i].k = k; g.hexes[i].n = n; });
        d.harbors.forEach((k, i) => { const q = g.ports[i]; q.k = k; g.verts[q.e.a].port = g.verts[q.e.b].port = k; });
        for (const k of ISLAND_KEYS.split(' ')) g[k] = d[k];
        g.bg = Draw.layer(600, g.tall ? 530 : 600, ctx => g.paint(ctx)); g.menu = g.free ? 'road' : null; g.wait = 0.8; g.refresh();
      }, label: d => 'Round ' + d.round,
    },
    notes: ['First to 7 points. Good spots have stars.', 'First to 8 points.', 'First to 10 points, against clever computers.'],
    create: env => new Game(env),
    icon(ctx) {
      ctx.fillStyle = '#2b87c9'; ctx.fillRect(0, 0, 320, 200);
      const r = 58, w = r * Math.sqrt(3);
      [[160 - w, 82, 3, 9], [160, 82, 0, 6], [160 + w, 82, 1, 8], [160 - w / 2, 82 + r * 1.5, 2, 5], [160 + w / 2, 82 + r * 1.5, 4, 10], [160 - w / 2, 82 - r * 1.5, 1, 4], [160 + w / 2, 82 - r * 1.5, 2, 3]].forEach(([x, y, k, n]) => hexTile(ctx, { x, y, k, n }, r));
      const a = { x: 160 - w / 2, y: 82 + r / 2 }, b = { x: 160, y: 82 + r };
      road(ctx, a, b, TEAM[0]); house(ctx, a.x, a.y, 1.6, TEAM[0], false); house(ctx, 160 + w / 2, 82 - r / 2, 1.5, TEAM[1], true);
    },
  });
})();
