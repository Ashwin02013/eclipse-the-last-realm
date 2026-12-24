// Authors Chapters 2 to 5. Every environment is four rooms: a way in, a heart with a shrine,
// a side wing holding the second glyph, and an arena. Ground is written as a string of segments.
//   8       flat, 8 tiles           u3.10  raised ground: 3 high, 10 wide     t4.7  tower: 4 wide, 7 high
//   p6      hazard pit              v10    pit with blinking bridges          c9    pit with crumbling bridges
//   w8      water                   h10.6  house                              l6.4  ledge 6 wide, 4 up (over flat)
//   g6      flat with a wind vent   k5     flat with a bounce cap             i8    flat under loose icicles
//   b6      blighted air            s5     shaft down to the side wing
//   @kind[:id]  place on the last segment      ^kind[:id]  place on the last ledge
import { writeFileSync } from 'node:fs';
import { Room, E, S } from './room.mjs';

const rand = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
const width = (spec) => spec.split(/\s+/).filter((t) => t && !'@^'.includes(t[0])).reduce((n, t) => n + (t[0] === 'u' ? Number(t.split('.')[1]) : parseInt(t.replace(/^[a-z]/, ''), 10)), 0);

function lay(r, spec, G, e, cave) {
  let x = 0, cx = 0, top = G, ledge = null, veil = 0;
  for (const t of spec.trim().split(/\s+/)) {
    if (t[0] === '@' || t[0] === '^') {
      const [kind, id = ''] = t.slice(1).split(':'), [px, py] = t[0] === '^' && ledge ? ledge : [cx, top];
      if (kind === 'g1' || kind === 'g2') r.put('glyph', px, py, { id: `${e}_${kind}`, look: 'sigil' });
      else if (kind === 'chest') r.put('chest', px, py, { id: `chest_${e}_${id || 'main'}`, item: id && id !== 'vessel' ? id : id === 'vessel' ? 'vessel' : `item_${e}` });
      else if (kind === 'cache') r.put('cache', px, py, { id: `cache_${e}_${x}`, glint: 60 });
      else if (kind === 'lore') r.put('lore', px, py, { id: `${e}_lore${id || 1}` });
      else if (kind === 'folk') r.put('folk', px, py, { who: id });
      else if (kind === 'hint') r.put('hint', px, py, { id });
      else if (kind === 'portal') r.put('portal', px, py, { id });
      else if (kind === 'shrine') r.put('shrine', px, py, { id: `shrine_${e}` });
      else if (kind === 'lamp') r.put('lamp', px, py, { id: `lamp_${e}_${x}` });
      else r.put(kind, px, py);
      continue;
    }
    const k = /[a-z]/.test(t[0]) ? t[0] : '', [n, h = 0] = t.replace(/^[a-z]/, '').split('.').map(Number);
    let N = n, H = h; if (k === 'u') { N = h; H = n; } // uH.N
    cx = x + Math.floor(N / 2); top = G; ledge = null; const pit = () => { r.carve(x, G, N, 3); r.thorns(x, G + 2, N); };
    if (k === 'u') { r.solid(x, G - H, N, H); top = G - H; }
    if (k === 't') { r.solid(x, G - H, N, H); top = G - H; r.carve(x - 1, Math.max(1, top - 5), N + 2, top - Math.max(1, top - 5)); r.carve(x - 1, top, 1, H).carve(x + N, top, 1, H); }
    if (k === 'h') { r.house(x, G, N, H, (x + H) % 3); ledge = [cx, G - H]; }
    if (k === 'l') { r.plat(x, G - H, N); ledge = [cx, G - H]; }
    if (k === 'p') { pit(); if (N >= 6) r.plat(cx - 1, G - 2, 2); top = G - 2; }
    if (k === 'v') { pit(); r.zone('veil', x + 1, G - 1, 3, 1, { phase: veil++ % 2 }); if (N >= 9) r.zone('veil', x + N - 4, G - 1, 3, 1, { phase: veil++ % 2 }); top = G - 3; }
    if (k === 'c') { pit(); for (let q = x + 1; q + 2 <= x + N; q += 4) r.zone('crumble', q, G - 1, 2, 1, {}); top = G - 3; }
    if (k === 'w') { r.carve(x, G, N, 2); r.water(x, G, N, 2); top = G; }
    if (k === 'g') r.put('vent', cx, G);
    if (k === 'k') r.put('cap', cx, G);
    if (k === 'b') r.zone('blight', x + 1, G - 4, N - 2, 4, {});
    if (k === 'i') for (let q = x + 1; q < x + N; q += 3) r.put('icicle', q, cave ? G - 12 : G - 11);
    if (k === 's') { r.carve(x, G, N, r.h - G); r.plat(x, G, N); r.shaft = x; r.shaftW = N; r.shaftTop = G; }
    x += N;
  }
  return x;
}
/** First row, looking up from below the ground line, with open air above it. */
function floorAt(r, x) { let y = r.shaftTop; while (r.c[(y - 1) * r.w + x] === S) y--; return y; }
/** Uneven roof so a cave never reads as a corridor. */
function roof(r, G, high, seed) { const q = rand(seed); for (let x = 3; x < r.w - 6;) { const w = 3 + Math.floor(q() * 7), d = Math.floor(q() * 4); if (d) r.solid(x, G - high, Math.min(w, r.w - 4 - x), d); x += w + 1 + Math.floor(q() * 5); } }

const made = [];
function build(ch, e, name, o, prev, next) {
  const theme = e, music = `env_${e}`, dir = `chapter${ch}`, P = (title, x, y, th = theme) => ({ title, region: name, theme: th, music, mapX: x, mapY: y, dir }), cave = !!o.cave, seed = [...e].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 99991;
  // a: the way in
  const ga = 22, wa = width(o.a), A = new Room(`${e}_a`, wa, 32, cave ? S : E, P(o.titles[0], 0, 0));
  if (cave) { A.carve(0, ga - 13, wa, 13); roof(A, ga, 13, seed); } else A.solid(0, ga, wa, 10).solid(0, 0, 3, ga - 5);
  lay(A, o.a, ga, e, cave); A.zone('exit', 0, ga - 5, 1, 5, { id: 'west', to: prev, at: 'east' }).zone('exit', wa - 1, ga - 5, 1, 5, { id: 'east', to: `${e}_b`, at: 'west' });
  // b: the heart
  const deep = o.b.includes(' s'), wb = Math.max(width(o.b), 62), hb = deep ? 34 : 50, gb = deep ? 24 : 42, by = ga - gb, B = new Room(`${e}_b`, wb, hb, cave || o.indoor ? S : E, P(o.titles[1], wa, by));
  if (cave || o.indoor) B.carve(0, deep ? 8 : 4, wb, gb - (deep ? 8 : 4)); else B.solid(0, gb, wb, hb - gb).solid(0, 0, 3, gb - 5);
  if (cave && deep) roof(B, gb, 16, seed + 5); lay(B, o.b, gb, e, cave);
  B.solid(wb - 12, deep ? 0 : gb - 16, 12, deep ? gb - 5 : 11).carve(wb - 12, gb - 5, 12, 5);
  if (!deep) { // zigzag to the wing at the top
    const q = rand(seed + 9), kinds = o.steps ?? 'ppp'; let y = gb - 4, i = 0, x = 18 + Math.floor(q() * 8), d = q() > 0.5 ? 1 : -1;
    while (y > 11) { const w = 5 + Math.floor(q() * 3), k = kinds[i % kinds.length]; if (k === 'v') B.zone('veil', x, y, w, 1, { phase: i % 2 }); else if (k === 'c') B.zone('crumble', x, y, w, 1, {}); else B.plat(x, y, w); if (o.perch && i % 3 === 1 && k === 'p') B.put(o.perch, x + 2, y); y -= 3; x += d * (6 + Math.floor(q() * 3)); if (x > wb - 26) { d = -1; x = wb - 26; } if (x < 7) { d = 1; x = 7; } i++; }
    // Walk the last steps across to the ledge.
    for (let sx = Math.min(x, wb - 20); sx < wb - 19; sx += 8) B.plat(sx, 11, 5); B.solid(wb - 14, 10, 14, 3).zone('exit', wb - 1, 5, 1, 5, { id: 'high', to: `${e}_c`, at: 'west' });
  } else B.zone('exit', B.shaft, hb - 1, B.shaftW, 1, { id: 'low', to: `${e}_c`, at: 'top', sx: B.shaft - 3, sy: floorAt(B, B.shaft - 3) });
  B.zone('gate', wb - 9, gb - 5, 1, 5, { id: `${e}_gate` }).zone('exit', 0, gb - 5, 1, 5, { id: 'west', to: `${e}_a`, at: 'east' }).zone('exit', wb - 1, gb - 5, 1, 5, { id: 'east', to: `${e}_d`, at: 'west' });
  // c: the side wing
  const under = deep || cave || o.indoor, cspec = deep ? `9 6 6 ${o.c}` : `8 ${o.c}`, wc = width(cspec), gc = 22, C = new Room(`${e}_c`, wc, 32, under ? S : E, P(o.titles[2], deep ? wa + B.shaft - 9 : wa + wb, deep ? by + hb : by + 10 - gc));
  if (under) { C.carve(deep ? 3 : 0, gc - 12, wc - (deep ? 6 : 3), 12); roof(C, gc, 12, seed + 3); } else C.solid(0, gc, wc, 10).solid(0, 0, 3, gc - 5).solid(wc - 3, 0, 3, gc);
  if (deep) { C.carve(9, 0, 5, gc); for (let y = gc - 3; y > 1; y -= 3) C.plat(9, y, 5); } lay(C, cspec, gc, e, under);
  if (deep) C.zone('exit', 9, 0, 5, 1, { id: 'top', to: `${e}_b`, at: 'low', sx: 17, sy: gc }); else C.zone('exit', 0, gc - 5, 1, 5, { id: 'west', to: `${e}_b`, at: 'high' });
  // d: the arena
  const D = new Room(`${e}_d`, 38, 22, cave || o.indoor ? S : E, P(o.titles[3], wa + wb, by + gb - 18)); if (cave || o.indoor) D.carve(3, 1, 32, 17).carve(0, 13, 3, 5).carve(35, 13, 3, 5); else D.solid(0, 18, 38, 4).solid(0, 0, 3, 13).solid(35, 0, 3, 13);
  if (o.arena?.includes('ledges')) D.plat(8, 14, 5).plat(25, 14, 5); if (o.arena?.includes('high')) D.plat(16, 11, 6); if (o.arena?.includes('bells')) D.put('bell', 10, 14).put('bell', 27, 14); if (o.arena?.includes('vents')) D.put('vent', 9, 18).put('vent', 28, 18); if (o.arena?.includes('caps')) D.put('cap', 7, 18).put('cap', 30, 18);
  D.zone('gate', 2, 13, 1, 5, { id: `gate_arena_${e}_w`, open: true }).zone('gate', 35, 13, 1, 5, { id: `gate_arena_${e}_e` }).put('keeper', 25, 18, { boss: e }).zone('exit', 0, 13, 1, 5, { id: 'west', to: `${e}_b`, at: 'east' });
  if (next) D.zone('exit', 37, 13, 1, 5, { id: 'east', to: `${next}_a`, at: 'west' });
  for (const r of [A, B, C, D]) { r.write(); made.push([dir, r.id]); }
}

const REALM = [
  // Chapter 2: the Burning Kingdom
  [2, 'valley', 'Ashen Valley', { titles: ['The Cinder Road', 'Chimney Fields', 'The Slag Heaps', "The Colossus's Bed"], arena: 'ledges', perch: 'archer+ember',
    a: '9 @hint:lava 6 @hollow+ember p5 u2.8 @stalker+ember 5 g6 @hint:vent t4.6 @g1 7 @lore p8 8 @brute+ember u3.7 @archer+ember 6 p5 9',
    b: '7 @shrine:0 7 @folk:brannoc 7 u2.8 @hollow+ember p6 7 g7 8 @stalker+ember 15', c: 'p6 7 @burrower+ember u4.6 @cache 6 g6 p9 8 @brute+ember t5.5 @chest 8 @g2 6' }],
  [2, 'caverns', 'Lava Caverns', { cave: true, titles: ['The Glass Throat', 'Lake of Embers', 'The Vein', 'The Crucible'], arena: 'bells high',
    a: '9 @hint:crumble c9 7 @burrower+ember u2.6 @spore+ember p7 6 @g1 c13 8 @lore @watcher+ember u4.6 @cache p6 7 @burrower+ember 8',
    b: '7 @shrine:0 8 c9 6 @spore+ember u3.8 @watcher+ember s5 7 p7 8 @brute+ember 12', c: '7 @spore+ember p8 6 @burrower+ember c13 u3.6 @chest 7 @watcher+ember p5 8 @g2 6' }],
  [2, 'roost', "Dragon's Nest", { titles: ['The Shell Stair', 'The Brood Shelf', 'The Hatchery', 'The Eyrie'], arena: 'ledges vents', steps: 'ppc', perch: 'gloomwing+ember',
    a: '9 u3.7 @gloomwing+ember g6 t5.8 @g1 p6 u4.8 @stalker+ember g6 u7.7 @lore p7 7 @archer+ember t4.5 @cache g6 10',
    b: '7 @shrine:0 7 @folk:sable g6 u4.6 @gloomwing+ember 8 @stalker+ember t4.7 @cache 8 g6 14', c: 'g6 u5.6 @gloomwing+ember p7 u3.8 @stalker+ember g6 t5.9 @chest p6 8 @brute+ember 8 @g2 6' }],
  [2, 'fortress', 'Obsidian Fortress', { indoor: true, titles: ['The Black Causeway', 'The Muster Hall', 'The Armoury', 'The Tilt Yard'], arena: '', perch: 'watcher+gild',
    a: '9 u2.5 7 @knight+gild p5 t4.5 @archer+ember 8 @lore p8 u3.9 @knight+gild @g1 6 v10 8 @watcher+gild 9',
    b: '7 @shrine:0 7 @folk:smith2 8 @knight+gild u2.6 l7.4 ^archer+ember 8 @knight+gild 8 @watcher+gild 15', c: '7 @knight+gild l6.4 ^cache v10 u3.7 @watcher+gild 8 @knight+gild p6 u2.6 @chest 8 @g2 6' }],
  [2, 'throne', 'Fire Throne', { indoor: true, titles: ['The Burning Stair', 'The Court of Coals', 'The Royal Kiln', 'The Fire Throne'], arena: 'high', steps: 'pcp', perch: 'voidmage+ember',
    a: '9 u2.6 @knight+ember u4.6 u6.6 @voidmage+ember p7 u6.7 @g1 u3.6 c9 7 @brute+ember 6 @lore p7 8 @knight+ember 9',
    b: '7 @shrine:0 8 @folk:witness2 p6 8 @voidmage+ember u3.7 @knight+ember c9 8 @brute+ember 15', c: 'c9 7 @knight+ember p6 u4.7 @voidmage+ember g6 c13 7 @chest 7 @brute+ember 8 @g2 6' }],
  // Chapter 3: the Frozen Silence
  [3, 'lake', 'Frozen Lake', { titles: ['The Quiet Shore', 'The Fishing Holes', 'Under the Ice', 'The Black Water'], arena: 'ledges',
    a: '9 @hint:ice 9 @stalker+frost w8 10 @hollow+frost p6 9 @g1 w7 u2.7 @archer+frost 12 @lore @stalker+frost p5 10',
    b: '8 @shrine:0 8 @folk:oda 7 w7 8 @hollow+frost s5 9 @stalker+frost u2.7 @cache 14', c: 'w9 7 @shade+frost p7 8 @watcher+frost w9 u3.6 @chest 8 @hollow+frost 8 @g2 6' }],
  [3, 'icewood', 'Icebound Forest', { titles: ['The White Path', 'The Still Trees', 'The Den', "The Matriarch's Ring"], arena: '', steps: 'pcp', perch: 'gloomwing+frost',
    a: '9 i9 @hint:icicle u3.7 @stalker+frost 7 p6 i8 @stalker+frost t4.6 @g1 9 @lore @gloomwing+frost p8 i9 9 @brute+frost 9',
    b: '7 @shrine:0 7 @folk:hask 8 @stalker+frost u4.6 @archer+frost i8 9 @stalker+frost p5 14', c: '7 @stalker+frost i9 u3.7 @stalker+frost p7 8 @brute+frost i8 u2.6 @chest 8 @stalker+frost 8 @g2 6' }],
  [3, 'cathedral', 'Lost Cathedral', { indoor: true, titles: ['The Nave of Snow', 'The Transept', 'The Organ Loft', 'The Choir'], arena: 'bells high', perch: 'mourner+frost',
    a: '9 u2.6 8 @mourner+frost l7.4 ^archer+frost p6 u3.7 @knight+frost 8 @lore v10 8 @g1 l6.5 ^cache 8 @mourner+frost 9',
    b: '7 @shrine:0 8 @folk:sister 8 @knight+frost l7.4 ^cache 8 @mourner+frost u3.6 @archer+frost 8 @knight+frost 14', c: 'l7.4 ^mourner+frost v10 7 @knight+frost u4.6 @chest v10 8 @voidmage+frost 8 @g2 6' }],
  [3, 'citadel', 'Frost Citadel', { indoor: true, titles: ['The Drawn Bridge', 'The Ward of Mirrors', 'The Cold Archive', 'The Regent’s Hall'], arena: 'ledges', steps: 'pvp', perch: 'watcher+frost',
    a: '9 c13 7 @knight+frost t4.5 @archer+frost p6 9 @hint:portal @portal:1 u7.7 @portal:2 @g1 8 @voidmage+frost p7 8 @lore @knight+frost 9',
    b: '7 @shrine:0 7 @folk:smith3 u3.7 @knight+frost 8 @voidmage+frost p6 8 @watcher+frost 9 @knight+frost 14', c: '8 @portal:1 t5.10 @chest 8 @portal:2 @knight+frost v10 u3.6 @watcher+frost 8 @voidmage+frost 8 @g2 6' }],
  [3, 'glacier', 'Eternal Glacier', { cave: true, titles: ['The Blue Crevasse', 'The Listening Ice', 'The Oldest Water', 'The Heart Chamber'], arena: 'ledges high', 
    a: '9 i8 p7 u3.7 @burrower+frost i9 c9 7 @brute+frost @lore u2.6 @g1 i8 w8 8 @watcher+frost 9',
    b: '7 @shrine:0 8 @folk:witness3 i8 u4.6 @watcher+frost s5 8 @brute+frost p6 9 @burrower+frost 13', c: 'i9 @burrower+frost p8 u3.7 @chest c13 7 @brute+frost i8 8 @g2 6' }],
  // Chapter 4: the Fallen Empire
  [4, 'deadcity', 'Dead City', { titles: ['The Tax Road', 'Beggars’ Cross', 'The Catacombs', 'The Paupers’ Yard'], arena: 'ledges', perch: 'archer+venom',
    a: '9 h11.6 ^archer+venom @hollow+venom 6 @shade+blood h9.4 p6 h12.7 ^g1 @knight+blood 8 @lore h10.5 ^cache @hollow+venom p5 9',
    b: '7 @shrine:0 h11.5 @folk:corvin 8 @shade+blood h9.4 ^archer+venom 8 @hollow+venom u2.6 @lamp 8 14', c: 'h10.6 ^chest @shade+blood p6 h9.4 @hollow+venom 7 @lamp 8 @knight+blood h11.6 ^cache 8 @g2 6' }],
  [4, 'marsh', 'Blood Marsh', { titles: ['The Red Reeds', 'The Leech Pools', 'The Sunken Barrow', 'The Birthing Pool'], arena: '',
    a: '9 @hint:venom w9 7 @spore+venom b7 u2.6 @burrower+blood w10 8 @g1 p7 k5 8 @stalker+blood @lore b7 w8 9 @spore+venom 9',
    b: '8 @shrine:0 8 @folk:nettle w7 7 @burrower+blood b7 s5 k5 8 @spore+venom u2.6 @cache 14', c: 'b8 7 @spore+venom w9 u3.6 @chest k5 8 @burrower+blood b8 7 @stalker+blood 8 @g2 6' }],
  [4, 'sunken', 'Sunken Kingdom', { cave: true, titles: ['The Drowned Avenue', 'The Tidal Court', 'The Pearl Vault', 'The Oracle’s Basin'], arena: 'bells high',
    a: '9 @hint:tide w10 u3.7 @watcher+venom w9 8 @knight+blood w8 u4.6 @g1 w12 8 @lore @shade+blood p6 w8 9',
    b: '7 @shrine:0 8 @folk:marrow w9 u3.6 @knight+blood s5 8 @watcher+venom w8 9 @spore+venom 13', c: 'w9 7 @knight+blood u3.6 @chest w10 8 @watcher+venom p6 w8 8 @g2 6' }],
  [4, 'tower', 'Black Tower', { indoor: true, titles: ['The Undercroft Stair', 'The Turning Floor', 'The Drafting Room', 'The Unfinished Room'], arena: 'high', steps: 'vcp', perch: 'voidmage+blood',
    a: '9 @portal:1 t5.10 6 @portal:2 @voidmage+blood v10 7 @knight+gild c9 u4.7 @g1 @watcher+blood v10 8 @lore 7 @knight+gild 9',
    b: '7 @shrine:0 7 @folk:smith4 v10 8 @voidmage+blood u3.6 @watcher+blood 8 @knight+gild c9 13', c: 'v10 7 @portal:1 t5.10 @chest 7 @portal:2 @voidmage+blood c13 8 @knight+gild 8 @g2 6' }],
  [4, 'domain', "Emperor's Domain", { indoor: true, titles: ['The Hall of Petitions', 'The Gilded Antechamber', 'The Treasury', 'The Last Court'], arena: 'ledges', perch: 'archer+gild',
    a: '9 u2.7 @knight+gild 7 @brute+gild l7.4 ^archer+gild v10 u3.7 @knight+blood @g1 p7 8 @lore @voidmage+blood u2.6 8 @knight+gild 9',
    b: '7 @shrine:0 8 @folk:witness4 8 @knight+gild l7.4 ^cache 8 @brute+gild u3.7 @voidmage+blood 8 @knight+gild 14', c: '7 @brute+gild v10 l6.4 ^archer+gild 8 @knight+blood u4.6 @chest p7 8 @brute+gild 8 @g2 6' }],
  // Chapter 5: the Final Eclipse
  [5, 'voidlands', 'Voidlands', { titles: ['The Edge', 'The Slow Fall', 'The Hollow Moon', 'The Mouth of Nothing'], arena: 'ledges high', steps: 'vpv', perch: 'gloomwing+void',
    a: '9 @hint:lowgrav v12 u4.6 @stalker+void p11 u2.7 @voidmage+void v12 t4.9 @g1 p10 8 @lore @stalker+void c13 9',
    b: '7 @shrine:0 7 p9 8 @voidmage+void v10 u4.6 @stalker+void p8 9 14', c: 'v12 u5.6 @voidmage+void p11 u2.6 @chest c13 8 @stalker+void v10 8 @g2 6' }],
  [5, 'sky', 'Shattered Sky', { titles: ['The Broken Stair', 'The Wind Court', 'The Falling Garden', 'The Storm’s Eye'], arena: 'vents ledges', steps: 'cvp', perch: 'watcher+void',
    a: '9 g6 u6.6 @gloomwing+void p9 g6 t5.10 @g1 p10 c13 u4.7 @archer+void g6 p8 8 @lore @gloomwing+void 9',
    b: '7 @shrine:0 8 @folk:feather g6 u5.6 @watcher+void p8 g6 9 @stalker+void 8 14', c: 'g6 t4.8 @watcher+void p10 g6 u6.7 @chest c13 8 @gloomwing+void p8 8 @g2 6' }],
  [5, 'dimension', 'Forgotten Dimension', { cave: true, titles: ['A Hall You Know', 'The Folded Room', 'A Door Remembered', 'The Mirror Stage'], arena: '',
    a: '9 @portal:1 t5.12 7 @portal:2 @shade+void v10 7 @knight+void @portal:3 t5.12 @g1 7 @portal:4 @voidmage+void p8 8 @lore c9 9',
    b: '7 @shrine:0 8 @folk:echo v10 7 @voidmage+void s5 8 @knight+void c9 9 @shade+void 13', c: '7 @portal:1 t5.12 7 @portal:2 @knight+void u3.6 @chest v10 8 @shade+void p8 8 @g2 6' }],
  [5, 'sanctuary', 'Eclipse Sanctuary', { indoor: true, titles: ['The Pilgrims’ Rise', 'The Five Altars', 'The Oldest Shrine', 'The Choir of Crowns'], arena: 'bells ledges', steps: 'pvc', perch: 'mourner+void',
    a: '9 u2.6 u4.7 @knight+void v10 u4.6 @mourner+void p9 8 @g1 @voidmage+void l7.4 ^cache c13 8 @lore @knight+void 9',
    b: '7 @shrine:0 8 @folk:smith5 7 @folk:witness5 v10 8 @knight+void u3.7 @voidmage+void 8 @brute+void 14', c: 'v10 u3.6 @voidmage+void c13 7 @chest:vessel 8 @knight+void p9 8 @g2 6' }],
  [5, 'realm', 'The Last Realm', { titles: ['The Road of Nine Hundred Years', 'Where the Sun Turned', 'The Empty Cup', 'The Last Noon'], arena: 'high', steps: 'vvc', perch: 'watcher+void',
    a: '9 u3.7 @knight+void v12 u5.6 @voidmage+void p11 g6 t4.9 @g1 c13 8 @brute+void @lore v12 u3.6 @stalker+void p9 9',
    b: '7 @shrine:0 8 @folk:last5 p9 8 @knight+void g6 u5.6 @voidmage+void v10 9 @brute+void 14', c: 'c13 u4.6 @voidmage+void p11 7 @knight+void v12 7 @chest 8 @brute+void 8 @g2 6' }],
];
REALM.forEach(([ch, e, name, o], i) => build(ch, e, name, { ...o, b: o.b.replaceAll('@shrine:0', '@shrine') }, i ? `${REALM[i - 1][1]}_d` : 'gatehouse', REALM[i + 1]?.[1]));
writeFileSync(new URL('../src/worlds/chapters.ts', import.meta.url), `// Written by tools/build-chapters.mjs\n${made.map(([d, id]) => `import ${id} from './${d}/${id}.json';`).join('\n')}\n\nexport const CHAPTER_MAPS: unknown[] = [${made.map(([, id]) => id).join(', ')}];\n`);
console.log(made.length, 'chapter rooms written');
