'use strict';
(() => {
  // [miles, name, kind, a true fact, river: usual depth in feet]
  const STOPS = [
    [0, 'Independence', 'town', 'Missouri, the start of the trail. About 400,000 people went west this way.'],
    [102, 'Kansas River', 'river', 'The first big river. Ferries here were run by families including the Papins.', 4],
    [304, 'Fort Kearny', 'fort', 'Built in 1848 to help travelers. Most stopped here for mail and supplies.'],
    [554, 'Chimney Rock', 'rock', 'A tall spire in Nebraska. You could see it for days before you reached it.'],
    [640, 'Fort Laramie', 'fort', 'A busy trading post in Wyoming, where many Lakota and Cheyenne people traded.'],
    [830, 'Independence Rock', 'dome', 'Reach it by July 4 and you beat the snow. Travelers carved their names in it.'],
    [932, 'South Pass', 'pass', 'A wide gap through the Rocky Mountains. The rivers past here flow to the Pacific.'],
    [1070, 'Fort Bridger', 'fort', 'A small post started by the trapper Jim Bridger. Prices were high.'],
    [1290, 'Fort Hall', 'fort', 'In Idaho. The trail to California split off near here.'],
    [1440, 'Snake River', 'river', 'A wide, fast river. Shoshone guides helped many wagons cross it safely.', 6],
    [1590, 'Fort Boise', 'fort', 'Famous for dried salmon, traded with the Shoshone people.'],
    [1740, 'Blue Mountains', 'pass', 'Steep and thick with trees. Wagons were pulled up with ropes.'],
    [1860, 'The Dalles', 'raft', 'The mountains blocked the way, so many people floated down the Columbia River.'],
    [2000, 'Oregon City', 'town', 'The end of the trail!'],
  ];
  const GOODS = [
    ['food', 'Food (100 lb)', 20, 100, 'about 10 days for 5 people'], ['oxen', 'Ox', 25, 1, 'they pull the wagon; bring 6'], ['clothes', 'Warm clothes', 10, 1, 'one set each'],
    ['bullets', 'Bullets (20)', 4, 20, 'for hunting'], ['wheels', 'Spare wheel', 12, 1, 'they break'], ['medicine', 'Medicine', 15, 1, 'helps sick people'],
  ];
  const SICK = [['dysentery', 2.9], ['cholera', 3.7], ['measles', 2.3], ['typhoid', 3.2], ['a fever', 2.3], ['exhaustion', 2.1]];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const NAMES = ['Sam', 'Rosa', 'Ben', 'Lily', 'Max', 'Ada', 'Jack'];
  const PACES = [['Easy', 0.75], ['Steady', 1], ['Fast', 1.3]], MEALS = [['Small', 1], ['Medium', 2], ['Big', 3]];

  // ---- Pictures
  function wagon(ctx, x, y, s, t, oxen, float) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (!float) for (let i = 0; i < Math.min(3, Math.ceil(oxen / 2)); i++) { const ox = 92 + i * 56, st = Math.sin(t * 7 + i) * 5; ctx.strokeStyle = '#6b4526'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(50, -24); ctx.lineTo(ox, -26); ctx.stroke(); ctx.fillStyle = '#5b3a22'; for (const d of [-14, -7, 9, 16]) ctx.fillRect(ox + d + (d % 2 ? st : -st) * 0.6, -14, 5, 14); Draw.box(ctx, ox - 20, -38, 42, 26, 10, i % 2 ? '#8a5a3a' : '#a87048'); Draw.box(ctx, ox + 17, -44, 18, 17, 6, i % 2 ? '#8a5a3a' : '#a87048'); ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ox + 27, -48, 7, 0.2, 2.9); ctx.stroke(); Draw.circle(ctx, ox + 30, -38, 1.8, C.ink); }
    Draw.box(ctx, -52, -44, 104, 24, 4, '#8a5a30'); ctx.fillStyle = '#fff4dc'; ctx.beginPath(); ctx.moveTo(-58, -42); ctx.quadraticCurveTo(-66, -104, -30, -98); ctx.quadraticCurveTo(0, -88, 32, -100); ctx.quadraticCurveTo(68, -102, 56, -42); ctx.fill(); ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 2; for (const d of [-26, 0, 26]) { ctx.beginPath(); ctx.moveTo(d, -43); ctx.lineTo(d, -92); ctx.stroke(); }
    if (!float) for (const d of [-32, 32]) { ctx.save(); ctx.translate(d, -16); ctx.rotate(t * 2.4); ctx.strokeStyle = '#4e3018'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.lineTo(-Math.cos(a) * 15, -Math.sin(a) * 15); } ctx.stroke(); ctx.restore(); }
    ctx.restore();
  }
  function peaks(ctx, off, base, h, step, color, snow) { for (let i = Math.floor(off / step) - 1, n = i + Math.ceil(960 / step) + 3; i < n; i++) { const x = i * step - off, k = h * (0.7 + ((i * 37 % 10 + 10) % 10) / 22); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - step * 0.75, base); ctx.lineTo(x, base - k); ctx.lineTo(x + step * 0.75, base); ctx.fill(); if (snow) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - step * 0.17, base - k * 0.77); ctx.lineTo(x, base - k); ctx.lineTo(x + step * 0.17, base - k * 0.77); ctx.fill(); } } }
  function pine(ctx, x, y, s) { ctx.fillStyle = '#5b3a22'; ctx.fillRect(x - 3 * s, y - 10 * s, 6 * s, 10 * s); ctx.fillStyle = '#2a6b45'; for (const d of [0, 14, 28]) { ctx.beginPath(); ctx.moveTo(x, y - (62 - d * 0.3) * s - 8 * s + d * s); ctx.lineTo(x + (12 + d * 0.35) * s, y - 32 * s + d * 0.8 * s); ctx.lineTo(x - (12 + d * 0.35) * s, y - 32 * s + d * 0.8 * s); ctx.fill(); } }
  function grave(ctx, x, y, s, name, words) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#5c8a4a'; ctx.beginPath(); ctx.ellipse(0, 0, 75, 10, 0, 0, Math.PI * 2); ctx.fill(); Draw.box(ctx, -48, -96, 96, 98, 30, '#8f97ad'); ctx.fillStyle = '#8f97ad'; ctx.fillRect(-48, -40, 96, 42); Draw.box(ctx, -42, -90, 84, 90, 26, '#a9b1c6'); Draw.text(ctx, 'R.I.P.', 0, -70, 15, '#4a5168'); Draw.text(ctx, name, 0, -49, 17, C.ink); if (words) { Draw.text(ctx, words[0], 0, -29, 9, '#4a5168'); Draw.text(ctx, words[1], 0, -14, 9, '#4a5168'); } ctx.restore(); }
  function place(ctx, kind, y) {
    if (kind === 'fort' || kind === 'town') { if (kind === 'fort') { ctx.fillStyle = '#8a5a30'; for (let i = 0; i < 22; i++) { const x = 560 + i * 14; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 62); ctx.lineTo(x + 6, y - 72); ctx.lineTo(x + 12, y - 62); ctx.lineTo(x + 12, y); ctx.fill(); } for (const x of [556, 826]) { ctx.fillStyle = '#6b4526'; ctx.fillRect(x, y - 112, 52, 112); ctx.beginPath(); ctx.moveTo(x - 8, y - 112); ctx.lineTo(x + 26, y - 140); ctx.lineTo(x + 60, y - 112); ctx.fill(); } ctx.fillStyle = '#3b2616'; ctx.fillRect(690, y - 50, 48, 50); ctx.fillStyle = '#e8ecf8'; ctx.fillRect(713, y - 160, 4, 100); ctx.fillStyle = C.red; ctx.fillRect(717, y - 160, 44, 26); ctx.fillStyle = C.blue; ctx.fillRect(717, y - 160, 17, 14); } else [[540, 74, '#d9744a'], [640, 98, '#c9a56a'], [745, 80, '#7f97b8'], [845, 104, '#b8574a']].forEach(([x, h, c]) => { ctx.fillStyle = c; ctx.fillRect(x, y - h, 84, h); ctx.fillStyle = '#5b3a22'; ctx.beginPath(); ctx.moveTo(x - 8, y - h); ctx.lineTo(x + 42, y - h - 36); ctx.lineTo(x + 92, y - h); ctx.fill(); ctx.fillStyle = '#3b2616'; ctx.fillRect(x + 32, y - 36, 20, 36); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x + 10, y - h + 16, 16, 16); ctx.fillRect(x + 58, y - h + 16, 16, 16); }); }
    else if (kind === 'rock') { ctx.fillStyle = '#c98f5e'; ctx.beginPath(); [[580, 0], [690, -90], [708, -98], [714, -218], [728, -218], [736, -98], [756, -88], [880, 0]].forEach(([a, b]) => ctx.lineTo(a, y + b)); ctx.fill(); ctx.fillStyle = '#a8703f'; ctx.beginPath(); [[728, -218], [736, -98], [756, -88], [880, 0], [740, 0]].forEach(([a, b]) => ctx.lineTo(a, y + b)); ctx.fill(); }
    else if (kind === 'dome') { ctx.fillStyle = '#a3a9b8'; ctx.beginPath(); ctx.ellipse(720, y, 200, 118, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#858c9e'; ctx.beginPath(); ctx.ellipse(780, y, 140, 90, 0, Math.PI, 0); ctx.fill(); Draw.text(ctx, 'J. SMITH 1847', 650, y - 60, 15, '#5b6276'); Draw.text(ctx, 'ANNA', 620, y - 32, 14, '#5b6276'); }
    else if (kind === 'pass') for (let i = 0; i < 12; i++) pine(ctx, 500 + i * 41, y + (i % 3) * 5, 1.1 + (i % 4) * 0.22);
  }

  class Game {
    constructor(env) {
      this.env = env; this.tall = env.tall; [this.W, this.H] = env.tall ? [600, 900] : [960, 600]; this.time = 0; this.fx = new Particles(); this.miles = 0; this.day = 0; this.stop = 0;
      const known = Scores.saved ? Scores.saved.names.slice(0, 5) : []; this.people = [...known, ...NAMES.filter(n => !known.some(k => k.toLowerCase() === n.toLowerCase()))].slice(0, 5).map(name => ({ name, hp: 100, sick: 0, frail: rand(0.65, 1.35) }));
      this.bag = { food: 0, oxen: 0, clothes: 0, bullets: 0, wheels: 0, medicine: 0 }; this.money = env.byLevel(900, 650, 540);
      this.pace = 1; this.meal = 1; this.weather = 'Fair'; this.queue = []; this.mode = 'shop'; this.graves = []; this.text = ''; this.buttons = []; this.cur = null; this.shop(); this.hud();
    }
    get alive() { return this.people.filter(p => p.hp > 0); }
    get date() { return new Date(1848, 3, 10 + this.day); }
    when() { return MONTHS[this.date.getMonth()].slice(0, 3) + ' ' + this.date.getDate(); }
    hud() { this.env.hud({ Date: this.when(), Miles: Math.floor(this.miles), Money: '$' + this.money }); }
    ask(text, ...buttons) { this.text = text; this.cur = null; this.buttons = buttons.filter(Boolean).map(([label, act, o]) => Object.assign({ label, act, on: true }, o)); const n = this.buttons.length; if (this.tall) { this.buttons.forEach((b, i) => { const wide = i === n - 1 && n % 2; Object.assign(b, { bx: 12 + (i % 2) * 292, by: 894 - (Math.ceil(n / 2) - Math.floor(i / 2)) * 80, w: wide ? 576 : 284, h: 72 }); }); this.mid(); return; } const rows = Math.ceil(n / 3); this.buttons.forEach((b, i) => { const r = Math.floor(i / 3), c = r === rows - 1 ? n - r * 3 : 3, w = (424 - (c - 1) * 8) / c; Object.assign(b, { bx: 524 + (i % 3) * (w + 8), by: 594 - (rows - r) * 60, w, h: 54 }); }); this.mid(); }
    mid() { this.buttons.forEach(b => { b.x = b.bx + b.w / 2; b.y = b.by + b.h / 2; }); }
    hurtAll(n) { this.alive.forEach(p => { p.hp = Math.max(1, p.hp - n); }); }

    // ---- Shop
    price(i) { return Math.round(GOODS[i][2] * (1 + this.stop * 0.1)); }
    shop(note) {
      this.mode = 'shop'; const list = [], town = STOPS[this.stop][1];
      GOODS.forEach(([k, , , n], i) => { const tall = this.tall, y = tall ? 92 + i * 104 : 66 + i * 70, s = tall ? { w: 78, h: 78 } : { w: 62, h: 56 }; list.push({ label: '−', on: this.bag[k] >= n && this.bag[k] - n >= (this.floor || {})[k], act: () => { this.bag[k] -= n; this.money += this.price(i); this.shop(); }, bx: tall ? 336 : 650, by: y, ...s }, { label: '+', on: this.money >= this.price(i) && !(k === 'food' && this.bag.food > 1900), act: () => { this.bag[k] += n; this.money -= this.price(i); Sound.tick(); this.shop(); }, bx: tall ? 506 : 862, by: y, ...s }); });
      if (!this.floor) { this.floor = Object.assign({}, this.bag); return this.shop(note); }
      list.push({ label: 'Pack for me', on: true, act: () => this.pack(), ...(this.tall ? { bx: 14, by: 800, w: 250, h: 84 } : { bx: 36, by: 512, w: 280, h: 66 }) }, { label: this.stop ? 'Back to the trail' : 'Start the trip!', main: true, on: true, act: () => this.leave(), ...(this.tall ? { bx: 278, by: 800, w: 308, h: 84 } : { bx: 560, by: 512, w: 364, h: 66 }) });
      const keep = this.cur && [this.cur.bx, this.cur.by]; this.text = note || (this.stop ? town + ' store. Prices go up as you go west.' : 'Buy what 5 people need for 5 months. Keep some money for ferries!'); this.buttons = list; this.mid(); this.cur = keep ? list.find(b => b.bx === keep[0] && b.by === keep[1]) : null; this.hud();
    }
    pack() {   // sensible shopping, in order of need, holding a little money back
      const n = this.alive.length, days = (2000 - this.miles) / 13, want = [['oxen', 6], ['clothes', n], ['wheels', 1], ['food', 100 * Math.ceil(n * 1.0 * days / 100)], ['medicine', 1], ['bullets', 40], ['food', 100 * Math.ceil(n * 2 * days / 100)], ['medicine', 3], ['wheels', 2], ['bullets', 80]];
      for (const [k, much] of want) { const i = GOODS.findIndex(g => g[0] === k); while (this.bag[k] < Math.min(much, k === 'food' ? 1900 : 999) && this.money - this.price(i) >= 45) { this.bag[k] += GOODS[i][3]; this.money -= this.price(i); } } Sound.good(); this.shop('Packed! Change anything you like, then go.');
    }
    leave() { if (this.bag.oxen < 2) { Sound.tick(); this.shop('You need at least 2 oxen to pull the wagon!'); return; } this.floor = null; this.go(); }

    // ---- On the trail
    go() { this.mode = 'travel'; this.wait = 0.4; this.text = ''; this.travelButtons(); }
    travelButtons() { this.ask(this.news || 'On the way to ' + STOPS[this.stop + 1][1] + '.', ['Stop and camp', () => this.camp(), { main: true }]); }
    camp(note) {
      this.mode = 'camp'; const sick = this.alive.filter(p => p.sick > 0);
      this.ask(note || 'You make camp. What now?', ['Pace: ' + PACES[this.pace][0], () => { this.pace = (this.pace + 1) % 3; this.camp('Faster is harder on everyone.'); }], ['Meals: ' + MEALS[this.meal][0], () => { this.meal = (this.meal + 1) % 3; this.camp(MEALS[this.meal][1] * this.alive.length + ' lb of food a day.'); }], ['Rest 3 days', () => this.rest(3, 'Everyone feels a bit better.')],
        ['Hunt', () => this.hunt(), { on: this.bag.bullets > 0, why: 'You have no bullets.' }], ['Medicine', () => this.cure(), { on: this.bag.medicine > 0 && sick.length > 0, why: sick.length ? 'You have no medicine.' : 'Nobody is sick.' }], ['Keep going', () => this.go(), { main: true }]);
    }
    cure() { const p = this.alive.filter(q => q.sick > 0).sort((a, b) => a.hp - b.hp)[0]; this.bag.medicine--; p.sick = 0; p.hp = Math.min(100, p.hp + 20); Sound.good(); this.camp(p.name + ' is getting better.'); }
    rest(n, text) { for (let i = 0; i < n; i++) this.pass(false); this.hud(); this.after(() => this.camp(text)); }
    after(next) { this.then = next; this.step(); }
    /// Shows waiting events one by one, then carries on
    step() { if (!this.alive.length) return this.lost(); const e = this.queue.shift(); if (e) e(); else { const t = this.then || (() => this.go()); this.then = null; t(); } }
    /// `more` is a function when the choices depend on supplies, as an earlier message may use up the last of them
    tell(text, more) { this.queue.push(() => { this.mode = 'event'; this.ask(text, ...((typeof more === 'function' ? more() : more) || [['OK', () => this.step(), { main: true }]])); }); }
    die(p, how) { if (p.hp <= 0) return; p.hp = 0; p.sick = 0; const g = { name: p.name, how, miles: this.miles, date: this.when() }; this.graves.push(g); this.queue.unshift(() => { this.mode = 'grave'; this.stone = g; Sound.bad(); this.ask(p.name + ' died ' + how + '. You bury ' + p.name + ' beside the trail.', ['Say goodbye', () => this.step(), { main: true }]); }); }
    pass(moving) {
      const m = this.date.getMonth(), b = this.bag, people = this.alive, hard = this.env.byLevel(0.55, 1, 1.3); this.day++;
      if (this.day % 3 === 1) this.weather = pick(m < 5 ? ['Fair', 'Fair', 'Rain', 'Cool'] : m < 8 ? ['Fair', 'Hot', 'Hot', 'Storm', 'Fair'] : m === 8 ? ['Fair', 'Cool', 'Rain'] : m === 9 ? ['Cool', 'Cold', 'Rain'] : ['Snow', 'Snow', 'Cold']);
      const cold = this.weather === 'Snow' ? 3 : this.weather === 'Cold' ? 1.5 : 0, need = MEALS[this.meal][1] * people.length, ate = Math.min(need, b.food); b.food -= ate; const share = ate / people.length;
      people.forEach((p, i) => {
        let d = share >= 3 ? 1.4 : share >= 2 ? 0.8 : share >= 1 ? -0.5 * hard : -4 * hard; if (moving) d += [0.4, 0, -1.1 * hard][this.pace]; else d += 2.6; if (cold) d -= i < b.clothes ? cold * 0.35 : cold * 1.5 * hard; if (this.weather === 'Hot' && moving) d -= 0.4;
        if (p.sick > 0) { p.sick--; d -= p.bad * hard + 0.8; if (!p.sick) this.news = p.name + ' is well again.'; } else if (Math.random() < 0.0055 * hard * (p.hp < 50 ? 2 : 1) * (this.pace === 2 ? 1.5 : 1)) { const [n, bad] = pick(SICK); p.sick = 9 + randInt(8); p.ill = n; p.bad = bad; this.tell(p.name + ' has ' + n + '!', () => [b.medicine > 0 && ['Medicine', () => { this.bag.medicine--; p.sick = 0; Sound.good(); this.step(); }, { main: true }], ['Rest 3 days', () => { for (let j = 0; j < 3; j++) this.pass(false); this.step(); }, { main: !b.medicine }], ['Keep going', () => this.step()]]); Sound.bad(); }
        p.hp = Math.min(100, p.hp + (d < 0 ? d * p.frail : d)); if (p.hp <= 0) { p.hp = 0.01; this.die(p, p.sick > 0 ? 'of ' + p.ill : ate < need * 0.4 ? 'of hunger' : cold ? 'of the cold' : 'of exhaustion'); }
      });
    }
    travelDay() {
      this.pass(true); const b = this.bag, w = { Rain: 0.8, Storm: 0.6, Snow: 0.5, Hot: 0.92 }[this.weather] || 1, pull = [0.2, 0.35, 0.6, 0.75, 0.9, 0.96][b.oxen] || 1; const next = STOPS[this.stop + 1];
      this.miles = Math.min(next[0], this.miles + 15.5 * PACES[this.pace][1] * w * pull * rand(0.85, 1.15)); if (Math.random() < 0.1) this.happen(); this.hud();
      const there = this.miles >= next[0]; if (there) this.stop++;
      if (!this.alive.length || this.queue.length) this.after(() => (there ? this.arrive() : this.go())); else if (there) this.arrive(); else { if (this.day % 4 === 0) this.news = null; this.travelButtons(); }
    }
    happen() {
      const b = this.bag, p = pick(this.alive), OK = [['OK', () => this.step(), { main: true }]], n = 20 + randInt(5) * 10; if (!p || p.hp < 1) return; Sound.blip();
      const all = [
        () => { if (b.wheels > 0) { b.wheels--; this.tell('A wheel broke. You put on the spare.', OK); } else { this.tell('A wheel broke and you have no spare! It takes 5 days to carve a new one.', [['Get to work', () => { for (let i = 0; i < 5; i++) this.pass(false); this.step(); }, { main: true }]]); } },
        () => { if (b.oxen > 2) { b.oxen--; this.tell('One of the oxen hurt its leg and died. ' + b.oxen + ' left.', OK); } },
        () => { const f = Math.min(b.food, n); b.food -= f; this.tell('A hungry bear got into the wagon at night. You lost ' + f + ' lb of food.', OK); },
        () => { p.hp -= 22 * this.env.byLevel(0.6, 1, 1.2); if (p.hp <= 0) this.die(p, 'of a snakebite'); else this.tell('A rattlesnake bit ' + p.name + '!', () => [b.medicine > 0 && ['Medicine', () => { b.medicine--; p.hp = Math.min(100, p.hp + 20); this.step(); }, { main: true }], ['Rest 2 days', () => { this.pass(false); this.pass(false); this.step(); }, { main: !b.medicine }], ['Keep going', () => this.step()]]); },
        () => { p.hp = Math.max(1, p.hp - 14); this.tell(p.name + ' fell off the wagon and broke an arm.', OK); },
        () => this.tell('You are lost in thick fog. Wait for it to clear?', [['Wait a day', () => { this.pass(false); this.step(); }, { main: true }], ['Guess the way', () => { if (Math.random() < 0.5) { this.tell('Good guess! You found the trail.', OK); } else { for (let i = 0; i < 3; i++) this.pass(false); this.tell('Wrong way. It took 3 days to get back.', OK); } this.step(); }]]),
        () => { b.food += n; this.tell(pick(['You found wild berries', 'You found wild onions and greens', 'A river full of fish! You caught plenty']) + ': ' + n + ' lb of food.', OK); },
        () => { const k = pick(['wheels', 'medicine', 'clothes', 'oxen']); b[k]++; this.tell('You found an abandoned wagon with ' + { wheels: 'a good wheel', medicine: 'some medicine', clothes: 'warm clothes', oxen: 'a lost ox nearby' }[k] + '.', OK); },
        () => this.tell('A Pawnee trader offers 80 lb of dried buffalo for a set of clothes.', [['Trade', () => { if (b.clothes > 0) { b.clothes--; b.food += 80; Sound.good(); } this.step(); }, { on: b.clothes > 0, why: 'You have no clothes to spare.' }], ['No thanks', () => this.step(), { main: true }]]),
        () => this.tell('Another family has run out of food. Give them 40 lb?', () => [['Help them', () => { b.food -= 40; this.thanks = (this.thanks || 0) + 1; if (Math.random() < 0.6) { b.medicine++; this.tell('They thank you with a bottle of medicine.', OK); } else this.tell('They will never forget it. (+100 points)', OK); this.step(); }, { on: b.food >= 40, why: 'You do not have that much.' }], ['We can’t', () => this.step(), { main: true }]]),
        () => { const c = Math.min(this.money, 10 + randInt(20)); if (c) { this.money -= c; this.tell('A thief came in the night and took $' + c + '.', OK); } },
        () => { this.miles = Math.max(STOPS[this.stop][0], this.miles - 10); this.tell('A thunderstorm washed out the trail. You had to go around.', OK); },
      ]; pick(all)();
    }
    arrive() {
      const s = STOPS[this.stop]; this.miles = s[0]; this.news = null; Sound.good(); this.hud(); if (this.stop === STOPS.length - 1) return this.finish(); if (s[2] === 'river') return this.river(true); this.mode = 'stop';
      this.ask(s[1] + '. ' + s[3], s[2] === 'fort' && ['Store', () => this.shop()], ['Camp', () => this.camp()], s[2] === 'raft' ? ['Float the river', () => this.raft(), { main: true }] : ['Keep going', () => this.go(), { main: true }], s[2] === 'raft' && ['Toll road $40', () => { this.money -= 40; for (let i = 0; i < 3; i++) this.pass(true); this.after(() => this.go()); }, { on: this.money >= 40, why: 'The Barlow Road costs $40.' }]);
    }
    river(first) {
      const s = STOPS[this.stop]; this.mode = 'river'; if (first) this.depth = Math.max(1.5, s[4] + rand(-2.5, 1.5) + (this.weather === 'Rain' || this.weather === 'Storm' ? 1.5 : 0)); const d = Math.round(this.depth * 10) / 10, fee = this.stop > 5 ? 25 : 15;
      this.ask((first ? s[1] + '. ' + s[3] + ' ' : '') + 'It is ' + d + ' feet deep here.', ['Drive across', () => this.cross(this.depth < 2.6 ? 0.03 : this.depth < 3.6 ? 0.4 : 0.9)], ['Float across', () => this.cross(this.depth < 2.2 ? 0.3 : 0.17)], ['Pay $' + fee, () => { this.money -= fee; this.cross(0); }, { on: this.money >= fee, why: 'You need $' + fee + ' for the ferry or a guide.', main: this.money >= fee }], ['Wait a day', () => { this.pass(false); this.depth = Math.max(1.4, this.depth + rand(-1.2, 0.6)); this.hud(); this.after(() => this.river(false)); }]);
    }
    cross(risk) { this.mode = 'crossing'; this.buttons = []; this.text = 'Crossing...'; this.crossT = 0; this.risk = risk * this.env.byLevel(0.6, 1, 1.15); }
    crossed() {
      const b = this.bag;
      if (Math.random() < this.risk) { const lose = f => { for (const k of ['food', 'bullets']) b[k] = Math.floor(b[k] * (1 - f)); }; lose(rand(0.15, 0.4)); if (b.clothes) b.clothes--; let text = 'The wagon tipped over! You lost food and supplies.'; if (Math.random() < 0.35 && this.env.level) this.die(pick(this.alive), 'by drowning'); else if (b.oxen > 3 && Math.random() < 0.5) { b.oxen--; text += ' One ox drowned.'; } this.tell(text); Sound.boom(); } else { this.tell('You made it across safely!'); Sound.good(); }
      this.after(() => this.go());
    }

    // ---- Hunting
    hunt() { this.mode = 'hunt'; this.buttons = []; this.left = 20; this.meat = 0; this.herd = []; this.next = 0.3; this.aim = [this.W / 2, 300]; this.shotsIn = []; this.cover = Array.from({ length: 7 }, (_, i) => [this.W * (0.07 + i * 0.14) + rand(-30, 30), rand(190, 330) * this.H / 600]); }
    fire() {
      if (this.cool > 0 || this.bag.bullets < 1) { Sound.tick(); return; } this.bag.bullets--; this.cool = 0.28; const [x, y] = this.aim; this.shotsIn.push({ x, y, t: 0.3 }); Sound.shoot();
      const a = this.herd.filter(q => !q.down && Math.abs(q.x - x) < q.w * 0.6 && Math.abs(q.y - q.h / 2 - y) < q.h * 0.65).pop(); if (a) { a.down = 1; this.meat += a.lb; this.fx.burst(a.x, a.y - a.h / 2, '#c98b55', 14); Sound.good(); }
    }
    hunting(dt) {
      const e = this.env, v = 430 * dt; this.cool -= dt; this.left -= dt; this.aim = [clamp(this.aim[0] + ((e.held('right') ? 1 : 0) - (e.held('left') ? 1 : 0)) * v, 0, this.W), clamp(this.aim[1] + ((e.held('down') ? 1 : 0) - (e.held('up') ? 1 : 0)) * v, 0, this.H - 10)];
      if ((this.next -= dt) <= 0) { this.next = rand(0.5, 1.4); const k = pick(['rabbit', 'rabbit', 'deer', 'deer', 'bison']), dir = Math.random() < 0.5 ? 1 : -1, s = { rabbit: [30, 24, 260, 5], deer: [66, 56, 200, 60], bison: [104, 72, 105, 180] }[k]; this.herd.push({ k, dir, x: dir > 0 ? -60 : this.W + 60, y: rand(240, this.H - 40), w: s[0], h: s[1], v: s[2] * e.byLevel(0.7, 1, 1.25), lb: s[3] }); }
      for (const a of this.herd) { if (a.down) a.down += dt; else a.x += a.dir * a.v * dt; } this.herd = this.herd.filter(a => a.x > -90 && a.x < this.W + 90 && !(a.down > 3)); this.shotsIn.forEach(s => { s.t -= dt; }); this.shotsIn = this.shotsIn.filter(s => s.t > 0);
      if (this.left <= 0 || this.bag.bullets < 1 && !this.shotsIn.length && this.cool <= -0.6) { const got = Math.min(this.meat, 200); this.bag.food += got; this.pass(false); this.hud(); this.after(() => this.camp(this.meat > 200 ? 'You got ' + this.meat + ' lb, but could carry only 200.' : got ? 'You brought back ' + got + ' lb of food.' : 'You came back with nothing.')); }
    }
    // ---- Rafting
    raft() { this.mode = 'raft'; this.buttons = []; this.left = 26; this.rx = this.tall ? 110 : 190; this.ry = this.H / 2; this.rocks = []; this.next = 0.8; this.bumps = 0; this.safe = 0; }
    rafting(dt) {
      const e = this.env; this.left -= dt; this.safe -= dt; let dy = (e.held('down') ? 1 : 0) - (e.held('up') ? 1 : 0); if (this.steer !== undefined && !dy) { const d = this.steer - this.ry; dy = clamp(d / 30, -1, 1); if (Math.abs(d) < 3) this.steer = undefined; } this.ry = clamp(this.ry + dy * 260 * dt, 130, this.H - 55);
      if ((this.next -= dt) <= 0 && this.left > 3) { this.next = e.byLevel(1, 0.72, 0.54) * rand(0.7, 1.3) * (this.tall ? 0.75 : 1); this.rocks.push({ x: this.W + 50, y: rand(140, this.H - 50), r: rand(22, 38) }); } const v = e.byLevel(230, 290, 340) * (this.tall ? 0.7 : 1);
      for (const r of this.rocks) { r.x -= v * dt; if (this.safe <= 0 && Math.abs(r.x - this.rx) < r.r + 58 && Math.abs(r.y - this.ry) < r.r + 22) { this.safe = 1.4; this.bumps++; Sound.boom(); this.fx.burst(this.rx + 40, this.ry, '#fff', 24); this.bag.food = Math.floor(this.bag.food * 0.75); this.hurtAll(8); if (this.bumps > 2 && this.env.level && Math.random() < 0.5 && this.alive.length) this.die(pick(this.alive), 'by drowning in the rapids'); } }
      this.rocks = this.rocks.filter(r => r.x > -60); if (this.left <= 0 || !this.alive.length) { this.tell(this.bumps ? 'You made it down the river, but hit ' + this.bumps + (this.bumps === 1 ? ' rock.' : ' rocks.') : 'You steered down the river without a scratch!'); this.after(() => this.go()); }
    }
    points(home) { const b = this.bag; return Math.floor(this.miles / 4) + (this.thanks || 0) * 100 + (home ? this.alive.reduce((n, p) => n + 200 + Math.round(p.hp) * 2, 0) + b.oxen * 30 + Math.floor(b.food / 5) + this.money + Math.max(0, 200 - this.day) * 5 : 0); }
    finish() { this.mode = 'end'; this.hud(); const n = this.alive.length; this.ask('Oregon at last! ' + (n === 5 ? 'All five of you made it.' : n + ' of 5 made it.') + ' It took ' + this.day + ' days.', ['Build a home', () => this.env.over({ score: this.points(true), win: true, title: 'Welcome to Oregon!', text: n === 5 ? 'Everyone survived the trail.' : 'Remember: ' + this.graves.map(g => g.name).join(', ') + '.' }), { main: true }]); Sound.win(); this.fx.burst(this.W / 2, 150, C.yellow, 60); }
    lost() { const g = this.graves[this.graves.length - 1]; this.env.over({ score: this.points(false), title: 'Everyone has died', text: 'The last was ' + g.name + ', ' + g.how + ', ' + Math.floor(2000 - this.miles) + ' miles from Oregon.' }); }

    update(dt) {
      this.time += dt; this.fx.update(dt);
      if (this.mode === 'travel') { if ((this.wait -= dt) <= 0) { this.wait = 0.5; this.travelDay(); } } else if (this.mode === 'hunt') this.hunting(dt); else if (this.mode === 'raft') this.rafting(dt); else if (this.mode === 'crossing' && (this.crossT += dt / 2.4) >= 1) this.crossed();
    }
    press(b) { if (!b.on) { if (b.why) this.text = b.why; Sound.tick(); return; } Sound.tick(); b.act(); }
    pointer(type, x, y) {
      if (this.mode === 'hunt') { if (type === 'down' || type === 'move') this.aim = [x, y]; if (type === 'down') this.fire(); return; }
      if (this.mode === 'raft') { if (type === 'down') this.drag = true; else if (type === 'up') this.drag = false; if (type === 'down' || type === 'move' && this.drag) this.steer = clamp(y, 130, this.H - 55); return; }
      if (type !== 'down') return; const b = this.buttons.find(q => x >= q.bx && x <= q.bx + q.w && y >= q.by && y <= q.by + q.h); if (b) this.press(b);
    }
    key(k, dir, repeat) {
      if (this.mode === 'hunt') { if (k === 'space' && !repeat) this.fire(); return; } if (!this.buttons.length) return;
      if (dir) {
        if (!this.cur) { this.cur = this.buttons.find(b => b.main) || this.buttons[0]; return; } const c = this.cur, [dx, dy] = DIRS[dir], far = t => { const a = (t.x - c.x) * dx + (t.y - c.y) * dy, b = Math.abs((t.x - c.x) * dy) + Math.abs((t.y - c.y) * dx); return a > 4 ? a + b * 2 : Infinity; }, n = this.buttons.slice().sort((a, b) => far(a) - far(b))[0]; if (far(n) < Infinity) { this.cur = n; Sound.tick(); }
      } else if ((k === 'space' || k === 'enter') && !repeat) { if (this.cur) this.press(this.cur); else if (this.mode !== 'travel' && this.mode !== 'shop') this.cur = this.buttons.find(b => b.main) || this.buttons[0]; else if (this.mode === 'travel') this.press(this.buttons[0]); }
    }

    // ---- Drawing
    wrap(ctx, text, x, y, w, size, color) { ctx.font = '800 ' + size + 'px ui-rounded, "Arial Rounded MT Bold", "Helvetica Neue", sans-serif'; const lines = ['']; for (const word of text.split(' ')) { const n = (lines[lines.length - 1] + ' ' + word).trim(); if (ctx.measureText(n).width > w) lines.push(word); else lines[lines.length - 1] = n; } lines.forEach((l, i) => Draw.text(ctx, l, x, y + (i - (lines.length - 1) / 2) * size * 1.2, size, color)); }
    scene(ctx) {
      const G = 300, off = this.miles * 26 + (this.mode === 'travel' ? (0.5 - this.wait) * 700 * 0.55 : 0), w = this.weather, m = this.miles, snow = w === 'Snow', s = STOPS[this.stop], here = this.mode !== 'travel' && this.miles === s[0];
      const g = ctx.createLinearGradient(0, 0, 0, G); const sky = { Rain: ['#6d7b92', '#a5b1c2'], Storm: ['#3d4660', '#7d87a0'], Snow: ['#aebdd0', '#e6edf5'], Cold: ['#8fb5d9', '#dbe9f5'], Hot: ['#5bb8f0', '#ffe3b0'] }[w] || ['#6cc0f5', '#d5effc']; g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, 960, G + 20); if (w === 'Hot' || w === 'Fair') Draw.circle(ctx, 850, 60, 30, C.yellow);
      const land = snow ? '#eef3f9' : m < 550 ? '#8ccf5f' : m < 900 ? '#cdbb6c' : m < 1650 ? '#d9b26f' : '#6fb35f'; if (m > 500) peaks(ctx, off * 0.12, G, m > 850 ? 190 : 110, 210, m > 1250 && m < 1650 ? '#c08a68' : '#8593b5', m > 820); for (let i = Math.floor(off * 0.3 / 260) - 1, n = i + 7; i < n; i++) { ctx.beginPath(); ctx.ellipse(i * 260 - off * 0.3, G + 20, 210, 62, 0, 0, Math.PI * 2); ctx.fillStyle = snow ? '#dbe5ef' : m < 550 ? '#79bd50' : m < 1650 ? '#c2a95e' : '#4f9a4f'; ctx.fill(); }
      ctx.fillStyle = land; ctx.fillRect(0, G - 34, 960, 110); if (here) place(ctx, s[2], G - 30);
      for (let i = Math.floor(off * 0.7 / 170) - 1, n = i + 9; i < n; i++) { const x = i * 170 - off * 0.7 + 40, k = ((i * 31) % 5 + 5) % 5; if (here && x > 450) continue; if (m > 1650 || m > 850 && k < 2) pine(ctx, x, G - 26 + k * 2, 1 + k * 0.12); else if (m > 550) Draw.circle(ctx, x, G - 26, 9 + k, '#8c9a5a'); else { ctx.strokeStyle = '#5fa53f'; ctx.lineWidth = 3; ctx.beginPath(); for (const d of [-6, 0, 6]) { ctx.moveTo(x, G - 22); ctx.lineTo(x + d, G - 36 - k); } ctx.stroke(); } }
      for (const q of this.graves) { const x = 260 - (this.miles - q.miles) * 18; if (x > -80 && x < 1000 && this.miles - q.miles < 60 && this.mode !== 'grave') grave(ctx, x, G - 6, 0.55, q.name); }
      if (this.mode === 'river' || this.mode === 'crossing') { ctx.fillStyle = '#3f9be0'; ctx.fillRect(330, G - 34, 470, 110); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; for (let i = 0; i < 14; i++) { const x = 350 + (i * 97 + this.time * 40) % 420, y = G - 24 + (i * 29) % 56; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26, y); ctx.stroke(); } }
      const go = this.mode === 'travel' ? this.time : 0, wx = this.mode === 'crossing' ? 170 + this.crossT * 640 : 230, wet = this.mode === 'crossing' && wx > 330 && wx < 800; ctx.save(); if (wet) { ctx.beginPath(); ctx.rect(0, 0, 960, G + 14); ctx.clip(); } wagon(ctx, wx, G + 14 + (wet ? 12 + Math.sin(this.time * 5) * 3 : Math.abs(Math.sin(go * 9)) * -2), 1, this.mode === 'crossing' ? this.time : go, this.bag.oxen, wet); ctx.restore();
      if (w === 'Rain' || w === 'Storm') { ctx.strokeStyle = 'rgba(220,235,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 137 + this.time * 120) % 960, y = (i * 71 + this.time * 620) % 320; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15); } ctx.stroke(); } if (snow) for (let i = 0; i < 70; i++) Draw.circle(ctx, (i * 137 + Math.sin(this.time + i) * 20 + 960) % 960, (i * 71 + this.time * 70) % 320, 3, '#fff');
      const bx = this.tall ? 144 : 14; Draw.box(ctx, bx, 12, 118, 34, 17, 'rgba(15,17,32,.6)'); Draw.text(ctx, w, bx + 59, 30, 20, '#fff');
      if (this.mode === 'grave') { ctx.fillStyle = 'rgba(15,17,32,.45)'; ctx.fillRect(0, 0, 960, 320); grave(ctx, 560, 296, 2.4, this.stone.name, ['Died ' + this.stone.how.replace('by drowning in the rapids', 'by drowning'), this.stone.date + ', 1848']); }
    }
    draw(ctx) {
      ctx.fillStyle = C.ink; ctx.fillRect(0, 0, this.W, this.H); if (this.mode === 'shop') this.drawShop(ctx); else if (this.mode === 'hunt') this.drawHunt(ctx); else if (this.mode === 'raft') this.drawRaft(ctx); else {
        const T = this.tall, my = T ? 282 : 342, long = T ? 540 : 900;
        ctx.save(); if (T) { ctx.beginPath(); ctx.rect(0, 0, 600, 256); ctx.clip(); ctx.scale(0.8, 0.8); ctx.translate(-130, 0); } this.scene(ctx); ctx.restore(); ctx.fillStyle = C.ink; ctx.fillRect(0, T ? 256 : 318, this.W, 650);
        // The map: every stop, and how far you are
        const at = d => 30 + d / 2000 * long; ctx.fillStyle = '#39416b'; ctx.fillRect(30, my - 3, long, 6); ctx.fillStyle = C.yellow; ctx.fillRect(30, my - 3, at(this.miles) - 30, 6); STOPS.forEach(([d, , k]) => Draw.circle(ctx, at(d), my, k === 'fort' || k === 'town' ? 8 : 6, d <= this.miles ? C.yellow : k === 'river' || k === 'raft' ? C.blue : '#aab1d6')); wagon(ctx, at(this.miles), my + 4, 0.3, 0, 0);
        this.people.forEach((p, i) => { const y = my + 40 + i * 44; ctx.globalAlpha = p.hp > 0 ? 1 : 0.4; Draw.text(ctx, p.name, 16, y, 21, C.cream, 'left'); Draw.box(ctx, 144, y - 9, 120, 18, 9, '#39416b'); if (p.hp > 0) Draw.box(ctx, 144, y - 9, Math.max(18, p.hp * 1.2), 18, 9, p.hp > 60 ? C.green : p.hp > 30 ? C.yellow : C.red); ctx.globalAlpha = 1; if (p.hp <= 0) Draw.text(ctx, 'dead', 204, y + 1, 15, '#fff'); else if (p.sick > 0) { Draw.box(ctx, 162, y - 10, 84, 20, 8, C.ink); Draw.text(ctx, p.ill, 204, y + 1, 14, '#ff9fae'); }; });
        [['Food', this.bag.food + ' lb'], ['Oxen', this.bag.oxen], ['Clothes', this.bag.clothes], ['Bullets', this.bag.bullets], ['Wheels', this.bag.wheels], ['Medicine', this.bag.medicine]].forEach(([n, v], i) => { const y = my + 37 + i * 37, x = T ? 320 : 290; Draw.text(ctx, n, x, y, 20, C.dim, 'left'); Draw.text(ctx, v, T ? 580 : 500, y, 22, n === 'Food' && this.bag.food < 60 || n === 'Oxen' && v < 3 ? C.red : C.cream, 'right'); });
        if (T) this.wrap(ctx, this.text, 300, this.buttons.length > 4 ? 592 : 625, 572, this.text.length > 105 ? 23 : 27, C.cream); else this.wrap(ctx, this.text, 736, this.buttons.length > 3 ? 412 : 440, 416, this.text.length > 105 ? 19 : 22, C.cream);
      }
      for (const b of this.buttons) { ctx.globalAlpha = b.on ? 1 : 0.4; if (b === this.cur) Draw.box(ctx, b.bx - 4, b.by - 4, b.w + 8, b.h + 8, 16, '#fff'); Draw.box(ctx, b.bx, b.by, b.w, b.h, 13, b.main ? C.yellow : '#333a5e'); Draw.text(ctx, b.label, b.x, b.y + 1, b.label.length < 2 ? 38 : this.tall ? 25 : b.w < 145 ? 16.5 : 21, b.main ? C.ink : C.cream); ctx.globalAlpha = 1; } this.fx.draw(ctx);
    }
    drawShop(ctx) {
      if (this.tall) {
        ctx.fillStyle = '#3b2616'; ctx.fillRect(0, 0, 600, 900); ctx.fillStyle = '#4b3120'; for (let i = 0; i < 7; i++) ctx.fillRect(0, 77 + i * 104, 600, 4); this.wrap(ctx, this.text, 300, 40, 570, 24, C.yellow);
        GOODS.forEach(([k, name, , , why], i) => { const y = 131 + i * 104; Draw.text(ctx, name, 16, y - 15, 27, C.cream, 'left'); Draw.text(ctx, why, 16, y + 16, 17.5, '#d9b98a', 'left'); Draw.text(ctx, '$' + this.price(i), 295, y - 15, 27, C.yellow); Draw.text(ctx, this.bag[k], 460, y + 2, 32, '#fff'); }); Draw.text(ctx, '$' + this.money + ' left', 300, 752, 32, C.yellow); return;
      }
      ctx.fillStyle = '#3b2616'; ctx.fillRect(0, 0, 960, 600); ctx.fillStyle = '#4b3120'; for (let i = 0; i < 9; i++) ctx.fillRect(0, i * 70 - 4, 960, 4); Draw.text(ctx, this.text, 36, 34, 22, C.yellow, 'left');
      GOODS.forEach(([k, name, , , why], i) => { const y = 94 + i * 70; Draw.text(ctx, name, 36, y - 11, 25, C.cream, 'left'); Draw.text(ctx, why, 36, y + 14, 17, '#d9b98a', 'left'); Draw.text(ctx, '$' + this.price(i), 560, y, 26, C.yellow); Draw.text(ctx, this.bag[k], 787, y + 2, 30, '#fff'); }); Draw.text(ctx, '$' + this.money + ' left', 438, 547, 28, C.yellow);
    }
    drawHunt(ctx) {
      ctx.fillStyle = '#a7d8f0'; ctx.fillRect(0, 0, 960, 180); ctx.fillStyle = this.miles < 550 ? '#8ccf5f' : '#cdbb6c'; ctx.fillRect(0, 170, this.W, this.H); peaks(ctx, 40, 172, 80, 200, '#8593b5'); this.cover.slice(0, 4).forEach(([x, y]) => pine(ctx, x, y, 1.4));
      for (const a of this.herd.slice().sort((p, q) => p.y - q.y)) { ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.dir, a.down ? -0.8 : 1); if (a.down) ctx.translate(0, a.h * 0.9); const s = a.down ? 0 : Math.sin(this.time * 14 + a.y) * 5, c = { rabbit: '#a08a74', deer: '#c98b55', bison: '#5b3a22' }[a.k]; ctx.fillStyle = c; if (a.k === 'rabbit') { ctx.beginPath(); ctx.ellipse(0, -10 - Math.abs(s), 14, 9, 0, 0, Math.PI * 2); ctx.fill(); Draw.circle(ctx, 12, -17 - Math.abs(s), 7, c); ctx.fillRect(8, -34 - Math.abs(s), 4, 14); ctx.fillRect(14, -34 - Math.abs(s), 4, 14); } else { const L = a.k === 'bison' ? 0.42 : 0.55; for (const d of [-0.32, -0.2, 0.2, 0.32]) ctx.fillRect(a.w * d + (d > 0 ? s : -s), -a.h * L, a.k === 'bison' ? 9 : 5, a.h * L); Draw.box(ctx, -a.w * 0.42, -a.h * (a.k === 'bison' ? 0.95 : 0.8), a.w * 0.84, a.h * 0.5, 12, c); if (a.k === 'bison') { Draw.circle(ctx, a.w * 0.26, -a.h * 0.78, 25, '#4a2e1a'); Draw.box(ctx, a.w * 0.34, -a.h * 0.72, 28, 30, 10, '#3b2414'); } else { ctx.fillRect(a.w * 0.32, -a.h * 1.15, 9, a.h * 0.6); Draw.box(ctx, a.w * 0.3, -a.h * 1.25, 24, 13, 5, c); ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.w * 0.36, -a.h * 1.2); ctx.lineTo(a.w * 0.3, -a.h * 1.6); ctx.moveTo(a.w * 0.36, -a.h * 1.35); ctx.lineTo(a.w * 0.46, -a.h * 1.6); ctx.stroke(); } } ctx.restore(); }
      this.cover.slice(4).forEach(([x, y]) => pine(ctx, x, y + 160, 2)); for (const s of this.shotsIn) Draw.circle(ctx, s.x, s.y, 12 * s.t / 0.3 + 2, C.yellow); const [x, y] = this.aim; ctx.strokeStyle = C.red; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.moveTo(x - 27, y); ctx.lineTo(x + 27, y); ctx.moveTo(x, y - 27); ctx.lineTo(x, y + 27); ctx.stroke();
      Draw.box(ctx, 0, 0, 960, 44, 0, 'rgba(15,17,32,.75)'); [['Time ' + Math.max(0, Math.ceil(this.left)), 0.11, C.cream], ['Bullets ' + this.bag.bullets, this.tall ? 0.36 : 0.42, C.cream], [this.meat + ' lb (you can carry 200)', this.tall ? 0.75 : 0.79, C.yellow]].forEach(([t, x, c]) => Draw.text(ctx, t, this.W * x, 24, this.tall ? 21 : 24, c));
    }
    drawRaft(ctx) {
      ctx.fillStyle = '#3f9be0'; ctx.fillRect(0, 0, 960, this.H); ctx.fillStyle = '#4f9a4f'; ctx.fillRect(0, 0, 960, 104); for (let i = 0; i < 9; i++) pine(ctx, 1010 - (this.time * 230 + i * 125) % 1125, 100, 1.2); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = 1000 - (i * 173 + this.time * 290) % 1050, y = 125 + (i * 67) % (this.H - 140); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y); ctx.stroke(); }
      for (const r of this.rocks) { ctx.beginPath(); ctx.ellipse(r.x, r.y + r.r * 0.5, r.r * 1.3, r.r * 0.5, 0, 0, Math.PI * 2); ctx.fillStyle = '#d5effc'; ctx.fill(); Draw.circle(ctx, r.x, r.y, r.r, '#6d7488'); Draw.circle(ctx, r.x - r.r * 0.25, r.y - r.r * 0.3, r.r * 0.55, '#8b93a8'); } if (!(this.safe > 0 && this.time % 0.2 < 0.08)) { Draw.box(ctx, this.rx - 72, this.ry - 8, 144, 34, 6, '#8a5a30'); ctx.fillStyle = '#6b4526'; for (let i = 0; i < 6; i++) ctx.fillRect(this.rx - 66 + i * 24, this.ry - 8, 3, 34); wagon(ctx, this.rx, this.ry + 24, 0.85, 0, 0, true); }
      Draw.box(ctx, 0, 0, 960, 44, 0, 'rgba(15,17,32,.75)'); Draw.text(ctx, 'Steer around the rocks!', this.tall ? 170 : 480, 24, 24, C.cream); Draw.box(ctx, this.W - 240, 14, 220, 16, 8, '#39416b'); Draw.box(ctx, this.W - 240, 14, Math.max(16, 220 * clamp(1 - this.left / 26, 0, 1)), 16, 8, C.green);
    }
  }
  Arcade.register({
    id: 'trail', music: 'calm', name: 'Oregon or Bust', color: '#e3b778', record: 'high',
    goal: 'It is 1848. Get your family 2,000 miles to Oregon before the snow, and keep them alive.',
    keys: () => [['Click', 'the buttons (or arrow keys and Space)'], ['Camp', 'to rest, hunt, or change pace and meals'], ['Hunting', 'click to shoot, or arrows and Space'], ['Rafting', 'up and down, or click where to steer']],
    touch: () => [['Tap', 'the buttons'], ['Camp', 'to rest, hunt, or change pace and meals'], ['Hunting', 'tap the animals'], ['Rafting', 'slide up and down to steer']],
    saves: {
      get: g => (g.alive.length && g.mode !== 'end' ? keep(g, 'people bag money miles day stop pace meal weather graves thanks') : null),
      set(g, d) {
        Object.assign(g, d); g.queue = []; g.then = null; g.floor = null;
        if (!g.day && !g.miles) { g.floor = { food: 0, oxen: 0, clothes: 0, bullets: 0, wheels: 0, medicine: 0 }; g.shop(); } else if (g.miles === STOPS[g.stop][0]) g.arrive(); else g.camp('Welcome back! You are camped by the trail.');
        g.hud();
      }, label: d => Math.floor(d.miles) + ' miles',
    },
    notes: ['Lots of money and fewer illnesses.', 'Some money. Not everyone may make it.', 'Little money, and a harsh trail.'], view: env => (env.tall ? [0, 0, 600, 900] : null), create: env => new Game(env),
    icon(ctx) { const g = ctx.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#6cc0f5'); g.addColorStop(1, '#ffe3b0'); ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 200); peaks(ctx, 60, 130, 90, 120, '#8593b5', true); ctx.fillStyle = '#8ccf5f'; ctx.fillRect(0, 126, 320, 80); wagon(ctx, 108, 162, 1.05, 1, 4); },
  });
})();
