'use strict';
(() => {
  // Foods: 0 worm, 1 seed, 2 berry, 3 fish, 4 mouse. Habitats: 0 forest, 1 grass, 2 water.
  const FOOD = ['worm', 'seed', 'berry', 'fish', 'mouse'], HOME = ['Forest', 'Grassland', 'Wetland'], TINT = ['#3f8f56', '#d9b04a', '#4a9bd1'], DARK = ['#2c6a40', '#b08a2f', '#33769f'];
  const DOES = ['Get food', 'Lay eggs', 'Draw cards'], GIVES = [[1, 2, 2, 3, 3, 4], [2, 2, 3, 3, 4, 4], [1, 2, 2, 3, 3, 4]], EGG_COST = [0, 1, 1, 2, 2], TURNS = [7, 6, 5, 4], TEAM = ['#ff7b6b', '#5aa9ff'], MAX_HAND = 10;
  // Powers. Lower case: every time its row is used. Capital P: once, when played.
  // f0-f4 gain food, e egg here, c draw a card, k flock, h hunt, s0-s4 store food; Pf0-Pf4 2 food, Pe 2 eggs, Pc 2 cards
  // [name, homes, food, points, most eggs, wingspan in cm, power, a true fact, look]
  // look: c body, b belly, h head, w wing, k beak; q beak length, n neck, l legs, t kind, x extra
  const BIRDS = [
    ['American Robin', '01', 'w', 2, 4, 38, 'e', 'Robins lay bright blue eggs.', { c: '#7a6a5e', b: '#e8743b', h: '#3d3a3d', w: '#6b5c50', k: '#f2b632' }],
    ['Blue Jay', '0', 'ss', 3, 4, 38, 's1', 'It can copy the scream of a hawk.', { c: '#4a86d8', b: '#e8ecf4', h: '#4a86d8', w: '#2f62b0', k: '#2a2d3a', x: 'crest' }],
    ['Northern Cardinal', '0', 's', 2, 3, 28, 'f1', 'Both males and females sing.', { c: '#d8342f', b: '#e8564a', h: '#d8342f', w: '#a82724', k: '#ff9f43', x: 'crest' }],
    ['Black-capped Chickadee', '0', 's', 1, 4, 19, 's1', 'It hides seeds and remembers where.', { c: '#a9a59c', b: '#f3ead6', h: '#24262f', w: '#7f8088', k: '#24262f', q: 6 }],
    ['American Goldfinch', '1', 'ss', 3, 3, 21, 'k', 'It eats almost nothing but seeds.', { c: '#ffd23f', b: '#ffe27a', h: '#ffd23f', w: '#2a2d3a', k: '#ff9f43', x: 'cap', y: '#2a2d3a', q: 7 }],
    ['Mourning Dove', '1', 's', 1, 5, 45, 'e', 'It feeds its chicks a kind of milk made in its throat.', { c: '#c2a68c', b: '#dcc4ac', h: '#c9ae95', w: '#a88d74', k: '#4a4146', q: 7 }],
    ['Downy Woodpecker', '0', 'w', 2, 3, 28, 'f0', 'The smallest woodpecker in North America.', { c: '#2f323d', b: '#f6f1e6', h: '#f6f1e6', w: '#2f323d', k: '#4a4d58', x: 'cap', y: '#d8342f', q: 12 }],
    ['Pileated Woodpecker', '0', 'wwb', 6, 3, 71, 'f0', 'It digs holes in trees to find ants.', { c: '#2a2d38', b: '#3a3e4c', h: '#f6f1e6', w: '#1c1e27', k: '#6d7080', x: 'crest', y: '#d8342f', q: 17 }],
    ['Ruby-throated Hummingbird', '01', 'b', 2, 2, 10, 'f2', 'It beats its wings about 50 times a second.', { c: '#3da06a', b: '#eef0ea', h: '#3da06a', w: '#9fc7b4', k: '#2a2d3a', x: 'bib', y: '#d8234f', q: 27, l: 2, t: 'tiny' }],
    ['Great Horned Owl', '0', 'mmw', 7, 2, 122, 'h', 'It can turn its head most of the way around.', { c: '#8a6a48', b: '#d8bf96', h: '#96754f', w: '#6b5036', k: '#2a2d3a', t: 'owl', x: 'tufts' }],
    ['Barn Owl', '1', 'mm', 5, 4, 110, 'h', 'It can catch a mouse in the dark by sound alone.', { c: '#d9a860', b: '#fbf5ea', h: '#fbf5ea', w: '#c08f4c', k: '#e8c9a0', t: 'owl', x: 'heart' }],
    ['Snowy Owl', '1', 'mm', 5, 3, 135, 'h', 'Unlike most owls, it often hunts by day.', { c: '#f4f6fa', b: '#ffffff', h: '#f4f6fa', w: '#cfd6e4', k: '#2a2d3a', t: 'owl' }],
    ['Burrowing Owl', '1', 'wm', 4, 4, 55, 'e', 'It nests in holes under the ground.', { c: '#a07c56', b: '#ecdcbf', h: '#a98560', w: '#7d5f40', k: '#e0c890', t: 'owl', l: 14 }],
    ['Bald Eagle', '2', 'ffm', 9, 1, 204, '', 'It builds the biggest nests of any bird in North America.', { c: '#5a3d28', b: '#6b4a32', h: '#ffffff', w: '#452d1c', k: '#ffc22e', q: 14, x: 'hook' }],
    ['Osprey', '2', 'ff', 5, 2, 165, 's3', 'It dives feet first to grab fish.', { c: '#5c4632', b: '#fbf7ee', h: '#fbf7ee', w: '#4a3727', k: '#2a2d3a', q: 11, x: 'hookmask' }],
    ['Peregrine Falcon', '01', 'mm', 5, 2, 104, 'h', 'The fastest animal: it can dive at over 300 km an hour.', { c: '#5b6b85', b: '#efe9dc', h: '#2f3748', w: '#48566e', k: '#ffc22e', q: 9, x: 'hook' }],
    ['Red-tailed Hawk', '01', 'mm', 5, 2, 125, 'h', 'Films often use its cry for eagles.', { c: '#8a5a38', b: '#f1e2c8', h: '#7a4e30', w: '#6b442a', k: '#4a4d58', q: 10, x: 'hook', a: '#c8512e' }],
    ['American Kestrel', '1', 'wm', 4, 3, 56, 'h', 'The smallest falcon in North America.', { c: '#d08648', b: '#f4dcb8', h: '#7f96b8', w: '#6f8bb5', k: '#ffc22e', q: 8, x: 'hook' }],
    ['Great Blue Heron', '2', 'ff', 6, 2, 183, 's3', 'It stands very still, then strikes in a flash.', { c: '#7d92b0', b: '#a7b7cc', h: '#eef1f6', w: '#5f7596', k: '#f2b632', q: 28, n: 32, l: 30, x: 'mask' }],
    ['Mallard', '12', 'sw', 3, 4, 89, 'c', 'Most farm ducks come from mallards.', { c: '#a89a8c', b: '#cfc4b6', h: '#1f8a5a', w: '#8a7c6e', k: '#f2c23a', t: 'duck', n: 5, x: 'collar', y: '#ffffff' }],
    ['Wood Duck', '02', 'sb', 4, 4, 71, 'c', 'Its ducklings jump down from nests high in trees.', { c: '#7a4a3a', b: '#e6d3a8', h: '#1f7a5a', w: '#2f5f8a', k: '#e8564a', t: 'duck', n: 4, x: 'crest', y: '#1f7a5a' }],
    ['Canada Goose', '12', 'ss', 4, 4, 150, 'k', 'Geese fly in a V to save energy.', { c: '#9a8468', b: '#d9c9ae', h: '#24262f', w: '#7d6a52', k: '#24262f', t: 'duck', n: 24, x: 'chin', y: '#ffffff' }],
    ['Trumpeter Swan', '2', 'ssb', 7, 2, 205, '', 'The heaviest bird native to North America.', { c: '#ffffff', b: '#eef2f8', h: '#ffffff', w: '#dfe6f0', k: '#24262f', t: 'duck', n: 34 }],
    ['White Pelican', '2', 'ff', 5, 1, 270, 'k', 'Pelicans work together to herd fish.', { c: '#ffffff', b: '#eef2f8', h: '#ffffff', w: '#d5dce8', k: '#ff9f43', t: 'duck', n: 16, q: 30, x: 'pouch' }],
    ['Brown Pelican', '2', 'ff', 4, 2, 200, 's3', 'It dives into the sea from high in the air.', { c: '#8a7a6c', b: '#a29282', h: '#f4e6b0', w: '#6e5f52', k: '#b8a07a', t: 'duck', n: 16, q: 30, x: 'pouch' }],
    ['Belted Kingfisher', '2', 'f', 3, 4, 53, 's3', 'It digs a tunnel for its nest.', { c: '#5a80ad', b: '#ffffff', h: '#5a80ad', w: '#456893', k: '#2a2d3a', q: 19, x: 'crest', l: 6 }],
    ['Common Loon', '2', 'ff', 5, 1, 118, 'c', 'Some of its bones are solid, to help it dive.', { c: '#2f3442', b: '#ffffff', h: '#1f2a2c', w: '#454c5e', k: '#1f222b', t: 'duck', n: 6, q: 16, x: 'collar', y: '#d5dce8' }],
    ['Killdeer', '12', 'w', 2, 3, 47, 'e', 'It pretends to have a broken wing to protect its nest.', { c: '#a8805a', b: '#ffffff', h: '#a8805a', w: '#8a6746', k: '#24262f', q: 9, l: 18, x: 'collar', y: '#24262f' }],
    ['Sandhill Crane', '12', 'ssw', 7, 1, 200, 'Pc', 'Pairs dance together, bowing and jumping.', { c: '#a3a8b0', b: '#bcc1c9', h: '#a3a8b0', w: '#8b9099', k: '#3a3e4c', q: 20, n: 30, l: 32, x: 'cap', y: '#d8342f' }],
    ['Whooping Crane', '2', 'sfw', 8, 1, 230, '', 'The tallest bird in North America, and one of the rarest.', { c: '#ffffff', b: '#eef2f8', h: '#ffffff', w: '#dfe6f0', k: '#b8a05a', q: 20, n: 32, l: 34, x: 'cap', y: '#d8342f' }],
    ['Ring-billed Gull', '2', 'f', 2, 2, 110, 'k', 'It often nests near where it hatched.', { c: '#ffffff', b: '#ffffff', h: '#ffffff', w: '#a9b3c2', k: '#ffc22e', q: 13, l: 10 }],
    ['Atlantic Puffin', '2', 'ff', 5, 1, 55, 'Pf3', 'It can carry ten or more small fish at once.', { c: '#24262f', b: '#ffffff', h: '#f2f4f8', w: '#1b1d25', k: '#ff7a2e', q: 14, x: 'puffin', y: '#24262f' }],
    ['Barn Swallow', '12', 'w', 2, 3, 31, 'k', 'It builds a cup-shaped nest out of mud.', { c: '#35518f', b: '#f0c294', h: '#35518f', w: '#24386a', k: '#24262f', q: 6, l: 6, x: 'fork' }],
    ['Eastern Bluebird', '1', 'wb', 4, 4, 28, 'e', 'Nest boxes made by people helped it come back.', { c: '#3f78d0', b: '#e8885a', h: '#3f78d0', w: '#2f5fae', k: '#24262f', q: 7 }],
    ['Cedar Waxwing', '0', 'bb', 4, 4, 26, 'k', 'They sit in a row and pass a berry along.', { c: '#c9a274', b: '#f0dc9a', h: '#cfa87c', w: '#7f8494', k: '#24262f', q: 6, x: 'crestmask', a: '#ffd23f' }],
    ['American Crow', '01', 'sw', 3, 2, 92, 'f4', 'Crows can remember people’s faces.', { c: '#262934', b: '#2f3340', h: '#262934', w: '#181a22', k: '#14161d', q: 14, e: '#dfe6f0' }],
    ['Common Raven', '0', 'mb', 5, 2, 117, 'Pf4', 'It can solve puzzles to get food.', { c: '#1f2230', b: '#2a2e40', h: '#1f2230', w: '#151723', k: '#0f1118', q: 16, e: '#dfe6f0' }],
    ['Wild Turkey', '01', 'ssb', 7, 5, 135, '', 'It can fly, and it sleeps up in trees.', { c: '#5b4030', b: '#74523c', h: '#7fa5c8', w: '#46301f', k: '#e8b060', q: 9, n: 14, l: 16, x: 'fan' }],
    ['Northern Mockingbird', '01', 'wb', 4, 3, 33, 'c', 'One bird can learn up to 200 songs.', { c: '#9a9ea8', b: '#eceef2', h: '#9a9ea8', w: '#5d626f', k: '#24262f', q: 9, l: 14 }],
    ['House Wren', '01', 'w', 1, 5, 15, 'Pe', 'It weighs about as much as two coins.', { c: '#9a7250', b: '#d8bd98', h: '#9a7250', w: '#7a583c', k: '#5a4634', q: 9, x: 'uptail' }],
    ['Red-winged Blackbird', '12', 'sw', 3, 3, 36, 'e', 'Males flash their red shoulders to show off.', { c: '#24262f', b: '#30333f', h: '#24262f', w: '#d8342f', k: '#14161d', q: 10, e: '#dfe6f0' }],
    ['Roseate Spoonbill', '2', 'fw', 6, 2, 125, 'c', 'It turns pink from the food it eats.', { c: '#ff9fbe', b: '#ffc4d6', h: '#e8ecdf', w: '#f0668f', k: '#b9bfae', q: 25, n: 24, l: 28, x: 'spoon' }],
    ['American Flamingo', '2', 'wwf', 7, 1, 150, 'k', 'It eats with its head upside down.', { c: '#ff8f9f', b: '#ffb0ba', h: '#ff8f9f', w: '#f26a80', k: '#24262f', q: 11, n: 38, l: 38, x: 'bend' }],
    ['Greater Roadrunner', '1', 'wm', 5, 2, 56, 'f4', 'It can run about 30 km an hour.', { c: '#8a7358', b: '#e0d0b4', h: '#75604a', w: '#62503c', k: '#4a4d58', q: 17, l: 22, n: 6, x: 'crest' }],
    ['Turkey Vulture', '01', 'm', 3, 1, 173, 'h', 'It finds its food by smell.', { c: '#3d2f2a', b: '#4b3b34', h: '#d8453f', w: '#2c211d', k: '#f4e9d8', q: 10, x: 'hook' }],
    ['Baltimore Oriole', '0', 'wb', 4, 2, 29, 'f2', 'It weaves a nest that hangs like a sock.', { c: '#ff8f2e', b: '#ffa552', h: '#24262f', w: '#24262f', k: '#5b6b85', q: 10 }],
    ['Painted Bunting', '01', 'ss', 4, 4, 22, 'Pf1', 'Its French name means “without equal”.', { c: '#7ac142', b: '#e8453a', h: '#3f63d0', w: '#4f9a3a', k: '#6d7080', q: 7 }],
    ['Snowy Egret', '2', 'f', 3, 2, 100, 's3', 'It wiggles its yellow feet to stir up fish.', { c: '#ffffff', b: '#f2f5fa', h: '#ffffff', w: '#dfe6f0', k: '#24262f', q: 22, n: 28, l: 28, f: '#24262f' }],
  ].map(([name, homes, food, pts, eggs, span, power, fact, look]) => ({ name, homes: [...homes].map(Number), food: [...food].map(f => 'wsbfm'.indexOf(f)), pts, eggs, span, power, fact, look }));

  const says = p => { const k = FOOD[p[p.length - 1]]; return { '': 'No power, but lots of points.', f: 'Get 1 ' + k + '.', e: 'Lay 1 egg on this bird.', c: 'Draw 1 card.', k: 'Another bird joins its flock: 1 point.', h: 'Turn over a card. A bird under 60 cm is caught: 1 point.', s: 'Store 1 ' + k + ' here: 1 point.', Pf: 'Get 2 ' + (k === 'berry' ? 'berries' : k === 'fish' ? 'fish' : k === 'mouse' ? 'mice' : k + 's') + '.', Pe: 'Lay 2 eggs on this bird.', Pc: 'Draw 2 cards.' }[p.replace(/\d/, '')]; };
  const tag = p => { const k = FOOD[p[p.length - 1]]; return { '': '', f: '+1 ' + k, e: '+1 egg', c: '+1 card', k: 'flock', h: 'hunt', s: 'store ' + k, Pf: 'now: 2 ' + k, Pe: 'now: 2 eggs', Pc: 'now: 2 cards' }[p.replace(/\d/, '')]; };
  const sum = l => l.reduce((a, b) => a + b, 0);
  // What each round rewards, and the secret goals. `n(player's birds)` counts; birds are { id, row, eggs, tuck }.
  const GOALS = [
    ...HOME.map((h, r) => ({ text: 'Most birds in the ' + h.toLowerCase(), n: l => l.filter(b => b.row === r).length })), ...HOME.map((h, r) => ({ text: 'Most eggs in the ' + h.toLowerCase(), n: l => sum(l.filter(b => b.row === r).map(b => b.eggs)) })),
    { text: 'Most birds in all', n: l => l.length }, { text: 'Most big birds (over 100 cm)', n: l => l.filter(b => BIRDS[b.id].span > 100).length }, { text: 'Most small birds (under 40 cm)', n: l => l.filter(b => BIRDS[b.id].span < 40).length }, { text: 'Most stored food and flock', n: l => sum(l.map(b => b.tuck)) },
  ];
  const eats = k => l => l.filter(b => BIRDS[b.id].food.includes(k)).length * 2;
  const SECRETS = [
    ['Worm fans', '2 points for each bird that eats worms', eats(0)], ['Seed fans', '2 points for each bird that eats seeds', eats(1)], ['Berry fans', '3 points for each bird that eats berries', l => eats(2)(l) * 1.5], ['Fish fans', '2 points for each bird that eats fish', eats(3)], ['Mouse fans', '2 points for each bird that eats mice', eats(4)],
    ['Giants', '2 points for each bird over 100 cm', l => l.filter(b => BIRDS[b.id].span > 100).length * 2], ['Little ones', '2 points for each bird under 40 cm', l => l.filter(b => BIRDS[b.id].span < 40).length * 2], ['Full nests', '2 points for each bird with 3 or more eggs', l => l.filter(b => b.eggs > 2).length * 2],
    ['A bit of everything', '3 points for each habitat with 3 or more birds', l => [0, 1, 2].filter(r => l.filter(b => b.row === r).length > 2).length * 3],
  ];

  // ---- Pictures
  const oval = (ctx, x, y, a, b, color, turn) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, turn || 0, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); };
  const poly = (ctx, color, ...p) => { ctx.fillStyle = color; ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.fill(); };
  function egg(ctx, x, y, r, color) { oval(ctx, x, y, r * 0.78, r, color || '#9fdcf0'); if (!color) oval(ctx, x - r * 0.25, y - r * 0.35, r * 0.2, r * 0.3, '#e6f8ff'); }
  function food(ctx, k, x, y, s) {   // about s wide
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 40, s / 40); ctx.lineCap = 'round';
    if (k === 0) { ctx.strokeStyle = '#e07a8a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-14, 8); ctx.quadraticCurveTo(-7, -14, 0, 0); ctx.quadraticCurveTo(7, 14, 14, -8); ctx.stroke(); Draw.circle(ctx, 15, -9, 1.8, C.ink); }
    else if (k === 1) { for (const [a, b, t] of [[-8, 4, -0.5], [8, 4, 0.5], [0, -8, 0]]) { oval(ctx, a, b, 6, 10, '#c98b3c', t); oval(ctx, a - 1.5, b - 2, 2, 5, '#f0c888', t); } }
    else if (k === 2) { ctx.strokeStyle = '#4f9a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7, 3); ctx.lineTo(3, -14); ctx.lineTo(8, 4); ctx.stroke(); for (const d of [-8, 8]) { Draw.circle(ctx, d, 7, 9, '#b53fb0'); Draw.circle(ctx, d - 3, 4, 2.4, '#f0b8ee'); } }
    else if (k === 3) { poly(ctx, '#3f8fd0', [-8, 0], [-19, -10], [-19, 10]); oval(ctx, 3, 0, 15, 9, '#5fb4f0'); Draw.circle(ctx, 11, -2, 2, C.ink); }
    else { ctx.strokeStyle = '#d89a9a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, 5); ctx.quadraticCurveTo(-22, 8, -17, -6); ctx.stroke(); oval(ctx, 0, 3, 14, 9.5, '#9a94a0'); Draw.circle(ctx, 4, -7, 5, '#d8b4bc'); Draw.circle(ctx, 9, -1, 1.8, C.ink); Draw.circle(ctx, 14, 3, 2, '#e07a8a'); }
    ctx.restore();
  }
  function bird(ctx, L, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const line = (color, w, ...p) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.stroke(); };
    const ink = '#1b1d25';
    if (L.t === 'owl') {
      const l = L.l || 6; ctx.translate(0, -2 - l / 3); for (const d of [-8, 8]) line('#e0a83a', 4, [d, 32], [d, 34 + l]);
      if (L.x === 'tufts') for (const d of [-1, 1]) poly(ctx, L.h, [d * 6, -40], [d * 21, -54], [d * 20, -30]);
      oval(ctx, 0, 8, 24, 30, L.c); oval(ctx, 0, 13, 15, 23, L.b); for (const d of [-1, 1]) oval(ctx, d * 20, 9, 8, 24, L.w, d * -0.12); ctx.fillStyle = L.w; for (const [a, b] of [[-6, 4], [6, 4], [0, 12], [-6, 20], [6, 20]]) ctx.fillRect(a - 2, b, 4, 3);
      Draw.circle(ctx, 0, -24, 22, L.x === 'heart' ? L.c : L.h); if (L.x === 'heart') for (const d of [-8, 8]) oval(ctx, d, -23, 11, 16, '#fffaf0', d * -0.03);
      for (const d of [-9, 9]) { if (L.x !== 'heart') Draw.circle(ctx, d, -26, 8.5, '#ffd23f'); Draw.circle(ctx, d, -26, 4.6, ink); Draw.circle(ctx, d - 1.5, -28, 1.5, '#fff'); } poly(ctx, L.k, [-4, -20], [4, -20], [0, -11]); ctx.restore(); return;
    }
    const n = L.n || 0, l = L.t === 'duck' ? 0 : L.l === undefined ? 12 : L.l, q = L.q === undefined ? (L.t === 'duck' ? 13 : 10) : L.q, X = L.x || '', small = L.t === 'tiny' ? 0.75 : 1, hx = 25 + n * 0.1, hy = -16 - n, r = n > 20 ? 9 : L.t === 'duck' ? 11 : 13;
    ctx.translate(-4 - q * 0.25, n * 0.48 - l * 0.32); if (n + l > 40) { ctx.scale(0.84, 0.84); }
    if (X === 'fan') for (let i = 0; i < 9; i++) { const a = Math.PI + 0.2 + i * 0.2; line(i % 2 ? '#8a5a38' : '#6b442a', 11, [-12, 0], [-12 + Math.cos(a) * 36, Math.sin(a) * 38]); oval(ctx, -12 + Math.cos(a) * 38, Math.sin(a) * 40, 6, 6, '#e8d3a8'); }
    for (const d of [-3, 6]) if (l) { line(L.f || '#c98a3a', 3, [d, 14], [d, 16 + l]); line(L.f ? '#ffc22e' : '#c98a3a', 3, [d - 2, 17 + l], [d + 6, 17 + l]); }
    if (X === 'uptail') poly(ctx, L.w, [-18, 2], [-34, -26], [-24, -28], [-12, -8]); else if (X === 'fork') { poly(ctx, L.w, [-18, -4], [-52, -12], [-18, 4]); poly(ctx, L.w, [-18, 0], [-50, 8], [-18, 9]); } else if (L.t === 'duck') poly(ctx, L.w, [-18, -8], [-38, -12], [-20, 9]); else poly(ctx, L.w, [-16, -5], [-46, 5], [-43, 14], [-14, 9]);
    if (L.a) poly(ctx, L.a, [-38, 2], [-47, 5], [-44, 15], [-35, 12]);
    oval(ctx, 0, 0, 28 * small, 18 * small, L.c, L.t === 'duck' ? 0 : -0.2); oval(ctx, 6, 5, 19 * small, 11.5 * small, L.b, -0.2);
    if (n) { ctx.strokeStyle = L.h; ctx.lineWidth = n > 20 ? 9 : 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(17, -4); ctx.quadraticCurveTo(n > 20 ? 34 : 24, -10 - n * 0.35, hx, hy + 2); ctx.stroke(); }
    if (X.startsWith('crest')) poly(ctx, L.y || L.h, [hx - 11, hy - 1], [hx - 17, hy - 18], [hx + 6, hy - 10]);
    if (X === 'collar') line(L.y, 5, [hx - 11, hy + 11 + n * 0.3], [hx + 7, hy + 13 + n * 0.3]);
    // Beak first, so the head covers its root
    const bx = hx + r - 3;
    if (X === 'spoon') { line(L.k, 5, [bx, hy + 1], [bx + q, hy + 7]); oval(ctx, bx + q, hy + 7, 7, 5, L.k, 0.2); } else if (X === 'bend') { line('#f4e6d8', 6, [bx - 1, hy + 1], [bx + 6, hy + 5]); line(L.k, 6, [bx + 7, hy + 7], [bx + 6, hy + 13]); } else if (X === 'pouch') { poly(ctx, L.k, [bx - 4, hy - 2], [bx + q, hy + 6], [bx + q - 2, hy + 10], [bx + 5, hy + 19], [bx - 6, hy + 8]); } else if (X === 'puffin') { poly(ctx, L.k, [bx - 2, hy - 9], [bx + q, hy + 3], [bx - 2, hy + 9]); poly(ctx, '#5b6b85', [bx - 4, hy - 8], [bx + 3, hy - 5], [bx + 3, hy + 6], [bx - 4, hy + 8]); }
    else if (X.startsWith('hook')) { poly(ctx, L.k, [bx - 2, hy - 5], [bx + q * 0.8, hy - 2], [bx + q, hy + 8], [bx + q * 0.5, hy + 4], [bx - 2, hy + 5]); } else if (L.t === 'duck' && q < 15) Draw.box(ctx, bx - 4, hy - 1, q + 4, 7, 3, L.k); else poly(ctx, L.k, [bx - 1, hy - 4], [bx + q, hy + 1], [bx - 1, hy + 5]);
    Draw.circle(ctx, hx, hy, r, L.h); if (X === 'cap') { ctx.fillStyle = L.y; ctx.beginPath(); ctx.arc(hx, hy, r + 0.5, Math.PI * 1.02, Math.PI * 1.85); ctx.fill(); } if (X === 'bib') oval(ctx, hx - 1, hy + 11, 9, 5.5, L.y, 0.3); if (X === 'chin') oval(ctx, hx - 2, hy + 5, 6, 4, L.y); if (X === 'puffin') { ctx.fillStyle = L.y; ctx.beginPath(); ctx.arc(hx, hy, r + 0.5, Math.PI * 0.95, Math.PI * 1.75); ctx.fill(); }
    if (X.endsWith('mask')) line(ink, 5, [hx - r + 2, hy - 3], [hx + r - 4, hy - 1]);
    Draw.circle(ctx, hx + 4, hy - 2, 3.6, L.e || '#fff'); Draw.circle(ctx, hx + 4.6, hy - 2, 2.4, ink);
    if (L.t === 'tiny') { const f = Math.sin((t || 0) * 30) * 5; oval(ctx, -8, -20 + f, 8, 22, L.w, -0.5); oval(ctx, -16, -14 - f, 6, 19, L.w, -0.9); } else oval(ctx, -7, -1, 19, 10, L.w, 0.12);
    ctx.restore();
  }
  function lines(ctx, text, w, size) { ctx.font = '800 ' + size + 'px ui-rounded, "Arial Rounded MT Bold", "Helvetica Neue", sans-serif'; const out = ['']; for (const word of text.split(' ')) { const next = (out[out.length - 1] + ' ' + word).trim(); if (ctx.measureText(next).width > w && out[out.length - 1]) out.push(word); else out[out.length - 1] = next; } return out; }
  function wrap(ctx, text, x, y, w, size, color, align) { const l = lines(ctx, text, w, size); l.forEach((s, i) => Draw.text(ctx, s, x, y + (i - (l.length - 1) / 2) * size * 1.16, size, color, align)); return l.length; }

  const KEYS = 'p deck gone tray dice goals won round left first actor phase';
  class Game {
    constructor(env) {
      this.env = env; this.tall = env.tall; this.humans = env.players; this.time = 0; this.fx = new Particles(); this.pops = []; this.zones = []; this.cur = null;
      this.deck = shuffle(BIRDS.map((_, i) => i)); this.gone = []; this.tray = [this.deck.pop(), this.deck.pop(), this.deck.pop()]; this.goals = shuffle(GOALS.map((_, i) => i)).slice(0, 4); this.won = [];
      const secret = shuffle(SECRETS.map((_, i) => i));
      this.p = [0, 1].map(() => ({ hand: [0, 0, 0, 0].map(() => this.deck.pop()), food: [1, 1, 1, 1, 1], rows: [[], [], []], offer: [secret.pop(), secret.pop()], secret: null, bonus: 0 }));
      this.roll(); this.round = 0; this.first = 0; this.left = [TURNS[0], TURNS[0]]; this.actor = 0; this.phase = 'secret'; this.view = 0; this.wait = 0.6; this.msg = ''; this.begin();
    }
    human(p) { return p < this.humans; }
    get solo() { return this.env.players === 1; }
    get me() { return this.solo ? 0 : this.actor; }
    name(p) { return this.solo ? (p ? 'Computer' : 'You') : p ? 'Blue' : 'Red'; }
    birds(p) { return [].concat(...this.p[p].rows.map((r, row) => r.map(b => Object.assign({ row }, b)))); }
    parts(p) { const l = this.birds(p), s = this.p[p].secret; return { Birds: sum(l.map(b => BIRDS[b.id].pts)), Eggs: sum(l.map(b => b.eggs)), 'Flock and stored food': sum(l.map(b => b.tuck)), 'Round goals': this.p[p].bonus, 'Secret goal': s === null ? 0 : SECRETS[s][2](l) }; }
    points(p) { return sum(Object.values(this.parts(p))); }
    seen(p) { const q = this.parts(p); return this.points(p) - (p === this.me ? 0 : q['Secret goal']); }   // the other side's secret stays secret
    hud() { const h = { Round: this.round + 1 + '/4', Turns: this.left[this.me] }; if (this.env.players === 2) h.Turn = this.name(this.actor); this.env.hud(h); }
    roll() { this.dice = Array.from({ length: 5 }, () => randInt(5)); }
    take() { if (!this.deck.length && this.gone.length) { this.deck = shuffle(this.gone); this.gone = []; } return this.deck.pop(); }

    // ---- Paying
    short(p, id) {   // food still missing, once spare food has been traded two for one
      const have = this.p[p].food.slice(); let miss = 0; for (const k of BIRDS[id].food) if (have[k]) have[k]--; else miss++; return Math.max(0, miss * 2 - sum(have));
    }
    pay(p, id) { const f = this.p[p].food; let miss = 0; for (const k of BIRDS[id].food) if (f[k]) f[k]--; else miss++; for (let i = 0; i < miss * 2; i++) f[f.indexOf(Math.max(...f))]--; }
    eggs(p) { return sum(this.birds(p).map(b => b.eggs)); }
    /// Why a bird can't be played in a row, or '' if it can
    stop(p, id, row) { const n = this.p[p].rows[row].length; if (!BIRDS[id].homes.includes(row)) return 'It does not live there.'; if (n > 4) return 'The ' + HOME[row].toLowerCase() + ' is full.'; if (this.short(p, id)) return 'You need more food. Two of any food can stand in for one.'; if (this.eggs(p) < EGG_COST[n]) return 'That spot costs ' + EGG_COST[n] + (EGG_COST[n] > 1 ? ' eggs.' : ' egg.'); return ''; }

    // ---- Turns
    begin() {   // the start of a decision a saved game can come back to
      this.ideas = null;
      this.card = null; this.view = this.actor; this.mark = keep(this, KEYS); this.refresh();
    }
    chooseSecret(i) { const q = this.p[this.actor]; q.secret = q.offer[i]; Sound.good(); if (this.actor === 0) { this.actor = 1; this.go('secret'); } else { this.actor = this.first; this.go('turn'); } }
    /// Moves on to a person or the computer; two people on one device get a hand-over screen first
    go(phase) { this.wait = 0.9; this.msg = ''; this.phase = phase; if (this.env.players === 2 && this.human(this.actor)) this.cover = true; this.begin(); }
    act(row) {
      this.used = row; this.n = GIVES[row][this.p[this.actor].rows[row].length]; this.phase = ['food', 'eggs', 'draw'][row]; this.view = this.actor; this.wait = 0.7; Sound.blip();
      if (row === 0 && !this.dice.length) this.roll(); this.msg = this.human(this.actor) ? '' : 'Computer: ' + DOES[row].toLowerCase() + '.'; this.check();
    }
    /// Ends the picking when there is nothing left to pick
    check() {
      const room = this.birds(this.actor).some(b => b.eggs < BIRDS[b.id].eggs), full = this.p[this.actor].hand.length >= MAX_HAND || !this.tray.some(c => c !== null) && !this.deck.length && !this.gone.length;
      if (this.n <= 0 || this.phase === 'eggs' && !room || this.phase === 'draw' && full) { if (this.phase === 'draw') this.tray = this.tray.map(c => (c === null ? this.fresh() : c)); this.chain(); } else this.refresh();
    }
    fresh() { const c = this.take(); return c === undefined ? null : c; }
    takeDie(i) { const k = this.dice.splice(i, 1)[0]; this.p[this.actor].food[k]++; this.n--; Sound.good(); if (!this.dice.length) this.roll(); this.wait = 0.5; this.check(); }
    layOn(row, col) { const b = this.p[this.actor].rows[row][col]; if (!b || b.eggs >= BIRDS[b.id].eggs) { Sound.tick(); return; } b.eggs++; this.n--; Sound.blip(); this.wait = 0.4; this.check(); }
    drawCard(i) { const c = i < 3 ? this.tray[i] : this.take(); if (c === null || c === undefined) return; if (i < 3) this.tray[i] = null; this.p[this.actor].hand.push(c); this.n--; Sound.tick(); this.wait = 0.5; this.check(); }
    play(id, row) {
      const p = this.actor, q = this.p[p], b = BIRDS[id], cost = EGG_COST[q.rows[row].length]; this.pay(p, id);
      for (let i = 0; i < cost; i++) { const l = [].concat(...q.rows).sort((x, y) => y.eggs - x.eggs); l[0].eggs--; }
      q.hand.splice(q.hand.indexOf(id), 1); q.rows[row].push({ id, eggs: 0, tuck: 0 }); this.card = null; this.view = p; Sound.good(); const c = this.cell(row, q.rows[row].length - 1); this.fx.burst(c.x + c.w / 2, c.y + c.h / 2, '#fff', 24);
      this.msg = (this.human(p) ? 'You played: ' : 'Computer played: ') + b.name + '.'; if (!this.solo) this.msg = this.name(p) + ' played: ' + b.name + '.';
      this.phase = 'chain'; this.list = b.power[0] === 'P' ? [[row, q.rows[row].length - 1]] : []; this.wait = 1; this.refresh();
    }
    chain() {   // the birds of the row take their turns, right to left
      const row = this.used, q = this.p[this.actor].rows[row]; this.phase = 'chain'; this.list = q.map((b, i) => [row, i]).filter(([, i]) => /^[a-z]/.test(BIRDS[q[i].id].power)); this.wait = 0.45; this.refresh();
    }
    power(row, col) {
      const q = this.p[this.actor], b = q.rows[row][col], P = BIRDS[b.id].power, k = +P[P.length - 1], c = this.cell(row, col); let say = tag(P).replace('now: ', '+');
      const lay = n => { const was = b.eggs; b.eggs = Math.min(BIRDS[b.id].eggs, b.eggs + n); if (b.eggs === was) say = 'nest full'; }, draw = n => { for (let i = 0; i < n && q.hand.length < MAX_HAND; i++) { const d = this.fresh(); if (d !== null) q.hand.push(d); } };
      switch (P.replace(/\d/, '')) {
        case 'f': q.food[k]++; break; case 'Pf': q.food[k] += 2; break; case 'e': lay(1); break; case 'Pe': lay(2); break; case 'c': draw(1); break; case 'Pc': draw(2); break; case 's': b.tuck++; break;
        case 'k': { const d = this.fresh(); if (d !== null) { this.gone.push(d); b.tuck++; say = 'flock +1'; } break; }
        case 'h': { const d = this.fresh(); if (d !== null) { this.gone.push(d); if (BIRDS[d].span < 60) { b.tuck++; say = 'caught! +1'; } else say = 'it got away'; } }
      }
      if (!this.dream) this.pops.push({ x: c.x + c.w / 2, y: c.y + c.h * 0.45, text: say, t: 1.1 }); Sound.tone(480 + col * 90, 0.09); this.glow = { row, col, t: 0.45 };
    }
    endTurn() {
      this.left[this.actor]--; const other = 1 - this.actor;
      if (this.left[other] > 0) this.actor = other; else if (!this.left[this.actor]) { this.endRound(); return; }
      this.go('turn');
    }
    endRound() {
      const n = [0, 1].map(p => GOALS[this.goals[this.round]].n(this.birds(p))), top = 3 + this.round, gain = n.map((v, p) => (v === n[1 - p] ? (v ? top - 1 : 0) : v > n[1 - p] ? top : v ? Math.floor(top / 2) : 0));
      gain.forEach((g, p) => { this.p[p].bonus += g; }); this.won.push({ n, gain }); this.phase = 'goal'; this.wait = 1.2; this.card = null; this.msg = ''; Sound.win(); this.refresh();
    }
    nextRound() {
      if (this.round === 3) { this.phase = 'final'; this.wait = 1; this.refresh(); return; }
      this.round++; this.left = [TURNS[this.round], TURNS[this.round]]; this.first = 1 - this.first; this.actor = this.first; this.tray.forEach(c => { if (c !== null) this.gone.push(c); }); this.tray = [this.fresh(), this.fresh(), this.fresh()]; this.go('turn');
    }
    finish() {
      if (this.ended) return; this.ended = true; const [a, b] = [this.points(0), this.points(1)];
      this.env.over({ score: a, win: this.solo ? a > b : a !== b, title: a === b ? 'It’s a tie!' : this.solo ? (a > b ? 'You win!' : 'The computer wins') : (a > b ? 'Red' : 'Blue') + ' wins!', text: this.name(0) + ' ' + a + ', ' + this.name(1) + ' ' + b + '.' });
    }

    // ---- The computer
    worth(p, id, row) {
      const b = BIRDS[id], q = this.p[p], T = this.left[p] + sum(TURNS.slice(this.round + 1)), n = q.rows[row].length, P = b.power.replace(/\d/, ''), list = this.birds(p), after = [...list, { id, row, eggs: 0, tuck: 0 }];
      const uses = { f: 0.5, e: 0.9, c: 0.5, k: 1, h: 0.55, s: 1 }[P] || 0, once = { Pf: 1, Pe: 1.8, Pc: 1.2 }[P] || 0, goal = GOALS[this.goals[this.round]];
      return b.pts + b.eggs * 0.3 + uses * Math.min(T * 0.3, 4) + once + Math.min(T * 0.12, 1.6) - EGG_COST[n] + (goal.n(after) - goal.n(list)) * 0.7 + (q.secret === null ? 0 : SECRETS[q.secret][2](after) - SECRETS[q.secret][2](list));
    }
    /// Everything the side to move could do, best guess first: { v, id, row } plays a bird, { v, act } uses a habitat
    options() {
      const p = this.actor, q = this.p[p], T = this.left[p] + sum(TURNS.slice(this.round + 1)), list = [], chainOf = row => sum(q.rows[row].map(b => ({ f: 0.5, e: b.eggs < BIRDS[b.id].eggs ? 1 : 0, c: 0.5, k: 1, h: 0.55, s: 1 }[BIRDS[b.id].power.replace(/\d/, '')] || 0))), gives = r => GIVES[r][q.rows[r].length];
      let hungry = 0, bare = 0;
      for (const id of q.hand) for (const row of BIRDS[id].homes) { const n = q.rows[row].length; if (n > 4) continue; const v = this.worth(p, id, row), miss = this.short(p, id), no = this.eggs(p) < EGG_COST[n]; if (!miss && !no) list.push({ v, id, row }); else if (T > 1) { if (miss) hungry = Math.max(hungry, v / (1 + Math.ceil(miss / gives(0)) + (no ? 1 : 0))); if (no) bare = Math.max(bare, v / (miss ? 3 : 2)); } }
      const room = sum(this.birds(p).map(b => BIRDS[b.id].eggs - b.eggs)), G = GOALS[this.goals[this.round]];
      list.push({ v: (T > 1 ? hungry : 0) + 0.2 + chainOf(0), act: 0 }, { v: Math.min(gives(1), room) + chainOf(1) + bare * 0.8 + (/eggs/.test(G.text) && room ? 1 : 0), act: 1 }, { v: (T > 2 ? (q.hand.length < 1 ? 4.5 : q.hand.length < 2 ? 2.8 : 0.8) : 0.1) + gives(2) * 0.2 + chainOf(2), act: 2 });
      return list.sort((a, b) => b.v - a.v);
    }
    choose(o) { if (o.act === undefined) this.play(o.id, o.row); else this.act(o.act); }
    /// Plays the rest of the game from here in a copy, with both sides guessing, and returns how far `p` ends ahead.
    /// Cards nobody could know about are shuffled first, so the computer never peeks.
    future(o, p) {
      const g = Object.assign(Object.create(Game.prototype), keep(this, KEYS), { env: this.env, humans: 0, fx: { burst() {} }, pops: [], refresh() {}, begin() {}, cell: () => ({ x: 0, y: 0, w: 0, h: 0 }), msg: '', dream: true }), rival = g.p[1 - p], quiet = Sound.muted;
      const n = rival.hand.length; g.deck = shuffle(g.deck.concat(rival.hand)); rival.hand = g.deck.splice(0, n); if (rival.secret === null) rival.secret = rival.offer[0];
      Sound.muted = true;
      try { g.choose(o); for (let i = 0; i < 2000 && g.phase !== 'final'; i++) { if (g.phase === 'chain') { const next = g.list.pop(); if (next) g.power(...next); else g.endTurn(); } else if (g.phase === 'goal') g.nextRound(); else if (g.phase === 'turn') { const l = g.options(); g.choose(l[Math.random() < 0.15 && l.length > 1 ? 1 : 0]); } else g.computer(); } } finally { Sound.muted = quiet; }
      return g.points(p) - g.points(1 - p);
    }
    /// The computer's turn. Easy often does something random, Medium takes its best guess, Hard tries out its
    /// four best ideas in its head, a little each frame so that the game stays smooth.
    think() {
      const level = this.env.level;
      if (!this.ideas) { const l = this.options(); if (level < 2) { this.choose(level === 0 && Math.random() < 0.55 ? pick(l) : l[0]); return; } this.ideas = l.slice(0, 4).map(o => ({ o, sum: 0, n: 0 })); if (this.ideas.length < 2) { this.ideas = null; this.choose(l[0]); return; } this.tries = 0; }
      const i = this.ideas[this.tries++ % this.ideas.length]; i.sum += this.future(i.o, this.actor); i.n++;
      if (this.tries < 48) { this.wait = 0; return; }
      const best = this.ideas.reduce((a, b) => (b.sum / b.n > a.sum / a.n ? b : a)); this.ideas = null; this.choose(best.o);
    }
    wants(p) {   // how much each food would help
      const f = this.p[p].food, w = [0.1, 0.1, 0.1, 0.1, 0.1]; for (const id of this.p[p].hand) { const have = f.slice(), v = Math.max(...BIRDS[id].homes.map(r => this.worth(p, id, r))) / BIRDS[id].food.length; for (const k of BIRDS[id].food) if (have[k]) have[k]--; else w[k] += v; } return w;
    }
    computer() {
      const p = this.actor, best = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));
      if (this.phase === 'secret') { const f = i => sum(this.p[p].hand.map(id => SECRETS[this.p[p].offer[i]][2]([{ id, row: 0, eggs: 0, tuck: 0 }]))); this.chooseSecret(f(1) > f(0) ? 1 : 0); }
      else if (this.phase === 'turn') this.think();
      else if (this.phase === 'food') { const w = this.wants(p); this.takeDie(best(this.dice.map((_, i) => i), i => w[this.dice[i]])); }
      else if (this.phase === 'eggs') { const l = []; this.p[p].rows.forEach((r, row) => r.forEach((b, col) => { if (b.eggs < BIRDS[b.id].eggs) l.push([row, col, b]); })); const G = GOALS[this.goals[this.round]], b = best(l, ([row, col, q]) => G.n(this.birds(p).map(o => (o.row === row && o.id === q.id ? Object.assign({}, o, { eggs: o.eggs + 1 }) : o))) + q.eggs * 0.01); this.layOn(b[0], b[1]); }
      else if (this.phase === 'draw') { const l = [0, 1, 2].filter(i => this.tray[i] !== null), v = i => Math.max(...BIRDS[this.tray[i]].homes.map(r => this.worth(p, this.tray[i], r))) - this.short(p, this.tray[i]); if (l.length && (v(best(l, v)) > 4 || !this.deck.length && !this.gone.length)) this.drawCard(best(l, v)); else this.drawCard(3); }
    }

    // ---- What can be pressed. Everything clickable is a zone: { x, y, w, h, act, label?, main?, on? }
    cell(row, col) { const T = this.tall; return T ? { x: 90 + col * 102, y: 4 + row * 122, w: 98, h: 118 } : { x: 112 + col * 118, y: 6 + row * 140, w: 114, h: 136 }; }
    head(row) { const c = this.cell(row, 0); return this.tall ? { x: 2, y: c.y, w: 84, h: c.h } : { x: 8, y: c.y, w: 100, h: c.h }; }
    slot(i, n) { if (this.tall) return { x: 5 + (i % 5) * 119, y: 626 + Math.floor(i / 5) * 137, w: 114, h: 132 }; const step = Math.min(101, (692 - 97) / Math.max(1, n - 1)); return { x: 8 + i * step, y: 432, w: 97, h: 162 }; }
    big() { if (this.phase === 'secret' && !this.cover) return this.tall ? { x: 12, y: 130, w: 576, h: 370 } : { x: 170, y: 44, w: 620, h: 370 }; return this.tall ? { x: 12, y: 130, w: 576, h: 600 } : { x: 170, y: 44, w: 620, h: 500 }; }
    button(i, n, label, act, o) { const T = this.tall, y = T ? 466 + i * 48 : 372 + i * 52; return Object.assign({ x: T ? 304 : 712, y, w: T ? 292 : 240, h: T ? 43 : 46, label, act, on: true }, o); }
    refresh() {
      this.zones = []; this.cur = null; this.hud(); const Z = this.zones, B = this.big(), wide = (list, y) => list.forEach(([label, act, o], i) => { const w = (B.w - 40 - (list.length - 1) * 10) / list.length; Z.push(Object.assign({ x: B.x + 20 + i * (w + 10), y: B.y + B.h - 72 - (y || 0), w, h: 56, label, act, on: true }, o)); });
      if (this.phase === 'goal') { wide([[this.round === 3 ? 'Count the points' : 'Next round', () => this.nextRound(), { main: true }]]); return; }
      if (this.phase === 'final') { wide([['Finish', () => this.finish(), { main: true }]]); return; }
      if (!this.human(this.actor) || this.phase === 'chain') return;
      if (this.cover) { wide([['I’m ready', () => { this.cover = false; this.refresh(); }, { main: true }]]); return; }
      const p = this.actor, q = this.p[p], look = (id, from) => () => { this.card = { id, from }; Sound.tick(); this.refresh(); };
      if (this.phase === 'secret') { q.offer.forEach((s, i) => Z.push({ x: B.x + 20, y: B.y + 130 + i * 110, w: B.w - 40, h: 96, act: () => this.chooseSecret(i), on: true, secret: s })); return; }
      if (this.card) {
        const b = BIRDS[this.card.id]; if (this.card.from === 'hand') wide(b.homes.map(r => { const why = this.stop(p, this.card.id, r); return ['Play in ' + HOME[r].toLowerCase(), () => this.play(this.card.id, r), { on: !why, why, color: TINT[r] }]; }), 66);
        wide([['Back', () => { this.card = null; this.why = ''; this.refresh(); }]]); return;
      }
      const boards = () => [0, 1].forEach(i => { const s = this.score(i); Z.push(Object.assign(s, { act: () => { this.view = i; Sound.tick(); this.refresh(); }, on: true, quiet: true })); });
      if (this.phase === 'turn') {
        if (this.view === p) [0, 1, 2].forEach(r => Z.push(Object.assign(this.head(r), { act: () => this.act(r), on: true, quiet: true })));
        q.hand.forEach((id, i) => Z.push(Object.assign(this.slot(i, q.hand.length), { act: look(id, 'hand'), on: true, quiet: true })));
        this.p[this.view].rows.forEach((r, row) => r.forEach((b, col) => Z.push(Object.assign(this.cell(row, col), { act: look(b.id, 'board'), on: true, quiet: true })))); boards();
      } else if (this.phase === 'food') {
        this.dice.forEach((k, i) => Z.push(Object.assign(this.die(i), { act: () => this.takeDie(i), on: true, quiet: true, pulse: true })));
        if (this.dice.every(k => k === this.dice[0])) Z.push(this.button(0, 1, 'Roll new food', () => { this.roll(); Sound.blip(); this.refresh(); }));
      } else if (this.phase === 'eggs') {
        q.rows.forEach((r, row) => r.forEach((b, col) => { if (b.eggs < BIRDS[b.id].eggs) Z.push(Object.assign(this.cell(row, col), { act: () => this.layOn(row, col), on: true, quiet: true, pulse: true })); }));
        Z.push(this.button(0, 1, 'Lay them for me', () => { while (this.phase === 'eggs') { let done = false; q.rows.forEach((r, row) => r.forEach((b, col) => { if (!done && this.phase === 'eggs' && b.eggs < BIRDS[b.id].eggs) { done = true; this.layOn(row, col); } })); } }));
      } else if (this.phase === 'draw') { this.tray.forEach((c, i) => { if (c !== null) Z.push(Object.assign(this.slot(i, 4), { act: () => this.drawCard(i), on: true, quiet: true, pulse: true })); }); if (this.deck.length || this.gone.length) Z.push(Object.assign(this.slot(3, 4), { act: () => this.drawCard(3), on: true, quiet: true, pulse: true })); }
    }
    score(i) { return this.tall ? { x: 4 + i * 148, y: 436, w: 144, h: 42 } : { x: 712 + i * 122, y: 92, w: 118, h: 44 }; }
    die(i) { return this.tall ? { x: 6 + i * 59, y: 558, w: 54, h: 56 } : { x: 712 + i * 48.5, y: 226, w: 45, h: 48 }; }
    press(z) { if (!z.on) { this.why = z.why; Sound.tick(); return; } this.why = ''; z.act(); }
    pointer(type, x, y) { if (type !== 'down') return; const z = this.zones.filter(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h).pop(); if (z) this.press(z); }
    key(k, dir, repeat) {
      if (!this.zones.length) return; const mid = z => [z.x + z.w / 2, z.y + z.h / 2];
      if (dir) {
        if (!this.cur) { this.cur = this.zones.find(z => z.main) || this.zones[0]; return; }
        const [cx, cy] = mid(this.cur), [dx, dy] = DIRS[dir], far = z => { const [x, y] = mid(z), a = (x - cx) * dx + (y - cy) * dy, b = Math.abs((x - cx) * dy) + Math.abs((y - cy) * dx); return a > 4 ? a + b * 2 : Infinity; }, n = this.zones.slice().sort((a, b) => far(a) - far(b))[0]; if (far(n) < Infinity) { this.cur = n; Sound.tick(); }
      } else if ((k === 'space' || k === 'enter') && !repeat) { if (this.cur) this.press(this.cur); else this.cur = this.zones.find(z => z.main) || this.zones[0]; }
    }
    update(dt) {
      this.time += dt; this.fx.update(dt); this.pops.forEach(p => { p.t -= dt; p.y -= 26 * dt; }); this.pops = this.pops.filter(p => p.t > 0); if (this.glow && (this.glow.t -= dt) <= 0) this.glow = null;
      if ((this.wait -= dt) > 0) return;
      if (this.phase === 'chain') { const next = this.list.pop(); if (next) { this.power(...next); this.wait = 0.55; if (!this.list.length) this.wait = 0.9; } else this.endTurn(); }
      else if (this.phase === 'goal' || this.phase === 'final') { if (!this.humans) { if (this.phase === 'goal') this.nextRound(); else this.finish(); } }
      else if (!this.human(this.actor)) this.computer();
    }

    // ---- Drawing
    cardArt(ctx, id, r, o) {
      const b = BIRDS[id], placed = o && o.eggs !== undefined, k = r.h / (placed ? 136 : 162), cx = r.x + r.w / 2; Draw.box(ctx, r.x, r.y, r.w, r.h, 11, '#fff8e8'); ctx.save(); ctx.beginPath(); ctx.rect(r.x + 9, r.y + 4, r.w - 18, 6); ctx.clip(); b.homes.forEach((h, i) => { ctx.fillStyle = TINT[h]; ctx.fillRect(r.x + (r.w / b.homes.length) * i, r.y, r.w / b.homes.length + 1, 20); }); ctx.restore();
      const size = Math.min(13.5, r.w * 0.135), name = lines(ctx, b.name, r.w - 6, size); name.slice(0, 2).forEach((s, i) => Draw.text(ctx, s, cx, r.y + (name.length > 1 ? 18 : 25) * k + i * size * 1.05 + 1, size, C.ink)); const mid = r.y + (placed ? 72 : 71) * k, owl = b.look.t === 'owl', tall = (b.look.n || 0) + (b.look.l || 0) > 40;
      Draw.box(ctx, r.x + 5, mid - 29 * k, r.w - 10, 58 * k, 8, '#c4e3ef'); bird(ctx, b.look, cx, mid + (owl ? 4 * k : 0), (owl ? 0.54 : tall ? 0.56 : 0.66) * k, this.time);
      if (placed) {
        for (let i = 0; i < b.eggs; i++) egg(ctx, r.x + 11 + i * 13, r.y + r.h - 31 * k, 7.5, i < o.eggs ? undefined : '#e3d8c0'); if (o.tuck) { Draw.box(ctx, r.x + r.w - 31, r.y + r.h - 42 * k, 28, 20, 8, '#8a5fd0'); Draw.text(ctx, '+' + o.tuck, r.x + r.w - 17, r.y + r.h - 42 * k + 11, 14, '#fff'); }
        Draw.text(ctx, tag(b.power).replace(/^now.*/, ''), r.x + 7, r.y + r.h - 11 * k, 13, '#7a6a4e', 'left'); Draw.circle(ctx, r.x + r.w - 13, r.y + r.h - 12 * k, 10, C.yellow); Draw.text(ctx, b.pts, r.x + r.w - 13, r.y + r.h - 11 * k, 14, C.ink);
      } else {
        const n = b.food.length; b.food.forEach((f, i) => food(ctx, f, cx + (i - (n - 1) / 2) * 25, r.y + 112 * k, 23)); Draw.text(ctx, tag(b.power), cx, r.y + 131 * k, 12, '#7a6a4e'); Draw.circle(ctx, r.x + 15, r.y + r.h - 15 * k, 10.5, C.yellow); Draw.text(ctx, b.pts, r.x + 15, r.y + r.h - 14 * k, 15, C.ink); Draw.text(ctx, b.span + ' cm', cx - 4, r.y + r.h - 14 * k, 11, '#7a6a4e'); egg(ctx, r.x + r.w - 24, r.y + r.h - 15 * k, 7.5); Draw.text(ctx, b.eggs, r.x + r.w - 12, r.y + r.h - 14 * k, 14, C.ink);
      }
    }
    back(ctx, r) { Draw.box(ctx, r.x, r.y, r.w, r.h, 11, '#3f7f8f'); Draw.box(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 8, '#4f95a6'); egg(ctx, r.x + r.w / 2, r.y + r.h / 2, 18, '#e6f8ff'); }
    draw(ctx) {
      const T = this.tall, v = this.view, q = this.p[v], mine = this.p[this.me]; ctx.fillStyle = '#22303a'; ctx.fillRect(0, 0, 960, 900);
      [0, 1, 2].forEach(r => {
        const h = this.head(r), n = q.rows[r].length, ready = this.phase === 'turn' && this.human(this.actor) && v === this.actor; Draw.box(ctx, h.x, h.y, (T ? 594 : 694) , h.h, 14, DARK[r]); Draw.box(ctx, h.x + 3, h.y + 3, h.w - 6, h.h - 6, 12, ready ? TINT[r] : '#5b6a72');
        const cx = h.x + h.w / 2, k = h.h / 136; Draw.text(ctx, HOME[r], cx, h.y + 18 * k, T ? 15 : 18, '#fff'); if (r === 0) food(ctx, 2, cx, h.y + 52 * k, 38 * k); else if (r === 1) egg(ctx, cx, h.y + 52 * k, 19 * k); else { Draw.box(ctx, cx - 14 * k, h.y + 33 * k, 28 * k, 38 * k, 5, '#fff8e8'); Draw.box(ctx, cx - 9 * k, h.y + 40 * k, 18 * k, 14 * k, 3, TINT[2]); }
        Draw.text(ctx, '×' + GIVES[r][n], cx, h.y + 88 * k, 26 * k, '#fff'); Draw.text(ctx, DOES[r], cx, h.y + 114 * k, T ? 13.5 : 16, '#fff');
        for (let c = 0; c < 5; c++) { const e = this.cell(r, c); if (q.rows[r][c]) this.cardArt(ctx, q.rows[r][c].id, e, q.rows[r][c]); else { Draw.box(ctx, e.x, e.y + 5, e.w - 4, e.h - 10, 11, 'rgba(255,255,255,.13)'); if (c === n && EGG_COST[c]) { Draw.text(ctx, 'costs', e.x + e.w / 2 - 2, e.y + e.h / 2 - 20, 14, '#fff'); for (let i = 0; i < EGG_COST[c]; i++) egg(ctx, e.x + e.w / 2 - 2 + (i - (EGG_COST[c] - 1) / 2) * 22, e.y + e.h / 2 + 5, 11); } } }
        if (this.glow && this.glow.row === r) { const e = this.cell(r, this.glow.col); ctx.strokeStyle = C.yellow; ctx.lineWidth = 6; ctx.strokeRect(e.x + 2, e.y + 2, e.w - 4, e.h - 4); }
      });
      this.panel(ctx, mine);
      // The hand, or the cards on offer
      const hide = this.cover || this.env.players === 2 && !this.human(this.actor), drawing = this.phase === 'draw' && this.human(this.actor);
      if (drawing) [0, 1, 2, 3].forEach(i => { const r = this.slot(i, 4); if (i === 3) { if (this.deck.length || this.gone.length) this.back(ctx, r); } else if (this.tray[i] !== null) this.cardArt(ctx, this.tray[i], r); });
      else { mine.hand.forEach((id, i) => { const r = this.slot(i, mine.hand.length); if (hide) this.back(ctx, r); else this.cardArt(ctx, id, r); }); if (!mine.hand.length) Draw.text(ctx, 'No cards. Use the wetland to draw some.', T ? 300 : 350, T ? 750 : 510, 22, C.dim); }
      for (const z of this.zones) if (z.pulse) { ctx.strokeStyle = 'rgba(255,210,63,' + (0.6 + Math.sin(this.time * 6) * 0.35) + ')'; ctx.lineWidth = 5; ctx.strokeRect(z.x + 1, z.y + 1, z.w - 2, z.h - 2); }
      this.fx.draw(ctx); for (const p of this.pops) { ctx.globalAlpha = Math.min(1, p.t * 2); Draw.box(ctx, p.x - 56, p.y - 17, 112, 34, 14, C.ink); Draw.text(ctx, p.text, p.x, p.y + 1, 18, C.yellow); ctx.globalAlpha = 1; }
      this.over(ctx);
      for (const z of this.zones) {
        if (z.label) { ctx.globalAlpha = z.on ? 1 : 0.45; Draw.box(ctx, z.x, z.y, z.w, z.h, 13, z.main ? C.yellow : z.color || '#3f4a78'); Draw.text(ctx, z.label, z.x + z.w / 2, z.y + z.h / 2 + 1, z.w < 200 ? 17 : 21, z.main ? C.ink : '#fff'); ctx.globalAlpha = 1; }
        if (z.secret !== undefined) { Draw.box(ctx, z.x, z.y, z.w, z.h, 14, '#3f4a78'); Draw.text(ctx, SECRETS[z.secret][0], z.x + z.w / 2, z.y + 32, 27, C.yellow); Draw.text(ctx, SECRETS[z.secret][1], z.x + z.w / 2, z.y + 66, 20, C.cream); }
        if (z === this.cur) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.strokeRect(z.x - 1, z.y - 1, z.w + 2, z.h + 2); }
      }
    }
    panel(ctx, mine) {
      const T = this.tall, g = GOALS[this.goals[this.round]], n = [0, 1].map(p => g.n(this.birds(p))), X = T ? 4 : 712, W = T ? 292 : 240;
      Draw.box(ctx, X, T ? 376 : 8, W, T ? 55 : 78, 12, '#33434f'); wrap(ctx, g.text, X + W / 2, T ? 393 : 32, W - 12, T ? 15.5 : 17, C.yellow); Draw.text(ctx, this.name(0) + ' ' + n[0] + '   ' + this.name(1) + ' ' + n[1], X + W / 2, T ? 418 : 69, 16, C.cream);
      [0, 1].forEach(i => { const s = this.score(i); Draw.box(ctx, s.x, s.y, s.w, s.h, 11, this.view === i ? TEAM[i] : '#3b4a56'); Draw.text(ctx, this.name(i) + ' ' + this.seen(i), s.x + s.w / 2, s.y + s.h / 2 + 1, 17, this.view === i ? C.ink : C.cream); });
      const fy = T ? 484 : 144; mine.food.forEach((c, k) => { const w = T ? 59 : 48.5, x = X + k * w; Draw.box(ctx, x, fy, w - 4, T ? 48 : 52, 9, c ? '#4a5c6a' : '#2c3a45'); ctx.globalAlpha = this.cover ? 0.2 : c ? 1 : 0.35; food(ctx, k, x + w / 2 - 2, fy + 16, 27); Draw.text(ctx, this.cover ? '?' : c, x + w / 2 - 2, fy + (T ? 38 : 41), 17, '#fff'); ctx.globalAlpha = 1; });
      Draw.text(ctx, 'Bird feeder', X + W / 2, T ? 545 : 212, 15, C.dim); this.dice.forEach((k, i) => { const d = this.die(i); Draw.box(ctx, d.x, d.y, d.w, d.h, 10, '#fff8e8'); food(ctx, k, d.x + d.w / 2, d.y + d.h / 2, T ? 38 : 34); });
      const h = this.human(this.actor), left = this.n + ' more', text = !h ? this.msg || 'The computer is thinking...' : this.phase === 'turn' ? (this.view !== this.actor ? 'This is the other side’s haven.' : 'Pick a habitat to use, or a card to play.') : this.phase === 'food' ? 'Take food from the feeder: ' + left + '.' : this.phase === 'eggs' ? 'Tap birds to lay eggs: ' + left + '.' : this.phase === 'draw' ? 'Take a card, or one from the pile: ' + left + '.' : this.msg;
      wrap(ctx, text, T ? 450 : 832, T ? 418 : 322, T ? 280 : 232, 20, C.cream);
      const s = mine.secret, y = T ? 562 : 482; if (s !== null) { Draw.box(ctx, T ? 304 : 712, y, T ? 292 : 240, T ? 54 : 110, 12, '#33434f'); if (this.cover) Draw.text(ctx, 'Secret goal', T ? 450 : 832, y + 28, 18, C.dim); else { Draw.text(ctx, 'Secret: ' + SECRETS[s][0] + ' (' + SECRETS[s][2](this.birds(this.me)) + ')', T ? 450 : 832, y + (T ? 16 : 22), T ? 15 : 16, C.yellow); wrap(ctx, SECRETS[s][1], T ? 450 : 832, y + (T ? 38 : 66), T ? 288 : 222, T ? 13.5 : 18, C.cream); } }
    }
    over(ctx) {
      const cover = this.cover && this.human(this.actor), goal = this.phase === 'goal', final = this.phase === 'final', secret = this.phase === 'secret' && this.human(this.actor); if (!cover && !goal && !final && !secret && !this.card) return;
      const B = this.big(), cx = B.x + B.w / 2; ctx.fillStyle = 'rgba(15,17,32,.6)'; ctx.fillRect(0, 0, 960, secret && !cover ? (this.tall ? 620 : 428) : 900); Draw.box(ctx, B.x, B.y, B.w, B.h, 22, '#262c4a');
      if (cover) { Draw.text(ctx, this.name(this.actor) + ', your turn!', cx, B.y + 130, 42, TEAM[this.actor]); wrap(ctx, 'Pass the screen over. No peeking at the other cards!', cx, B.y + 230, B.w - 80, 24, C.cream); bird(ctx, BIRDS[this.actor ? 1 : 2].look, cx, B.y + 330, 1.5); return; }
      if (goal || final) {
        const w = this.won[this.won.length - 1]; Draw.text(ctx, goal ? 'Round ' + (this.round + 1) + ' is over!' : 'Final count', cx, B.y + 44, 36, C.yellow);
        if (goal) { wrap(ctx, GOALS[this.goals[this.round]].text, cx, B.y + 104, B.w - 60, 25, C.cream); [0, 1].forEach(p => { const y = B.y + 160 + p * 84; Draw.box(ctx, B.x + 40, y, B.w - 80, 72, 14, '#39416b'); Draw.text(ctx, this.name(p) + ': ' + w.n[p], B.x + 62, y + 37, 27, TEAM[p], 'left'); Draw.text(ctx, '+' + w.gain[p] + ' points', B.x + B.w - 62, y + 37, 27, C.cream, 'right'); }); if (this.round < 3) wrap(ctx, 'Next goal: ' + GOALS[this.goals[this.round + 1]].text, cx, B.y + 372, B.w - 60, 21, C.dim); return; }
        const a = this.parts(0), b = this.parts(1), c1 = B.x + B.w - 190, c2 = B.x + B.w - 70; Draw.text(ctx, this.name(0), c1, B.y + 90, 20, TEAM[0]); Draw.text(ctx, this.name(1), c2, B.y + 90, 20, TEAM[1]); [...Object.keys(a), 'Total'].forEach((k, i) => { const y = B.y + 130 + i * 46, t = k === 'Total'; if (t) Draw.box(ctx, B.x + 20, y - 22, B.w - 40, 46, 12, '#39416b'); Draw.text(ctx, k, B.x + 34, y, t ? 27 : 22, t ? C.yellow : C.cream, 'left'); Draw.text(ctx, t ? this.points(0) : a[k], c1, y, t ? 30 : 24, C.cream); Draw.text(ctx, t ? this.points(1) : b[k], c2, y, t ? 30 : 24, C.cream); }); return;
      }
      if (secret) { Draw.text(ctx, 'Pick a secret goal', cx, B.y + 46, 34, C.yellow); wrap(ctx, 'Look at your cards below, then choose what to collect.', cx, B.y + 92, B.w - 40, 20, C.cream); return; }
      const b = BIRDS[this.card.id], T = this.tall, ax = T ? cx : B.x + 150; Draw.text(ctx, b.name, cx, B.y + 36, b.name.length > 20 ? 30 : 34, C.cream); Draw.box(ctx, ax - 130, B.y + 66, 260, 196, 18, '#cfe8f2'); b.homes.forEach((h, i) => { ctx.fillStyle = TINT[h]; ctx.fillRect(ax - 112 + (224 / b.homes.length) * i, B.y + 232, 224 / b.homes.length, 18); }); bird(ctx, b.look, ax, B.y + 160, 1.55, this.time);
      const tx = T ? cx : B.x + 450, tw = T ? B.w - 40 : 310; let y = T ? B.y + 288 : B.y + 90; Draw.text(ctx, 'Wingspan ' + b.span + ' cm', tx, y, 23, C.yellow); y += T ? 32 : 42;
      const fw = b.food.length * 33, x0 = tx - (204 + fw) / 2; Draw.text(ctx, 'Eats', x0 + 22, y, 20, C.dim); b.food.forEach((f, i) => food(ctx, f, x0 + 64 + i * 33, y, 30)); Draw.circle(ctx, x0 + 72 + fw, y, 16, C.yellow); Draw.text(ctx, b.pts, x0 + 72 + fw, y + 1, 21, C.ink); egg(ctx, x0 + 112 + fw, y, 13); Draw.text(ctx, 'up to ' + b.eggs, x0 + 160 + fw, y, 18, C.cream);
      y += T ? 48 : 62; wrap(ctx, (b.power[0] === 'P' ? 'When played: ' : b.power ? 'Each time you use its row: ' : '') + says(b.power).replace(/^./, c => (b.power ? c.toLowerCase() : c)), tx, y, tw, 19, '#a8f0c0');
      const no = this.zones.filter(z => /^Play/.test(z.label || '')), why = this.why || (no.length && no.every(z => !z.on) ? no[0].why : ''); wrap(ctx, b.fact, cx, T ? B.y + (why ? 402 : 422) : B.y + (why ? 292 : 316), B.w - 50, 20, C.cream);
      if (why) wrap(ctx, why, cx, T ? B.y + 443 : B.y + 344, B.w - 40, 17, C.orange);
    }
  }
  Arcade.register({
    id: 'birds', music: 'calm', name: 'Bird Haven', color: '#9fe0c0', two: true, record: 'high',
    goal: 'Fill three habitats with birds. Most points wins!',
    keys: () => [['Each turn', 'play a bird, or use a habitat'], ['Habitats', 'forest: food, grassland: eggs, wetland: cards'], ['More birds', 'in a row make it stronger']],
    touch: () => [['Each turn', 'play a bird, or use a habitat'], ['Habitats', 'forest: food, grassland: eggs, wetland: cards'], ['More birds', 'in a row make it stronger']],
    view: env => (env.tall ? [0, 0, 600, 900] : null), levelsOnlySolo: true,
    saves: {
      get: g => (g.phase === 'final' || g.ended ? null : g.mark),
      set(g, d) { Object.assign(g, JSON.parse(JSON.stringify(d))); g.cover = g.env.players === 2; g.wait = 0.9; g.msg = ''; g.begin(); }, label: d => 'Round ' + (d.round + 1),
    },
    notes: ['The computer is still learning.', 'The computer plays well.', 'The computer thinks ahead.'], create: env => new Game(env), parts: { BIRDS, GOALS, SECRETS },
    icon(ctx) {
      ctx.fillStyle = '#8fd3f0'; ctx.fillRect(0, 0, 320, 200); oval(ctx, 70, 200, 170, 60, TINT[0]); oval(ctx, 270, 205, 150, 55, TINT[1]); ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, 140); ctx.lineTo(330, 124); ctx.stroke();
      bird(ctx, BIRDS[1].look, 96, 100, 1.35); bird(ctx, BIRDS[2].look, 226, 99, 1.15); for (const d of [0, 20, 40]) egg(ctx, 142 + d * 0.9, 118, 11);
    },
  });
})();
