// The rooms of the Burning Kingdom that are drawn by hand: the way in (a), the heart (b) and the side wing (c) of each area.
// Every area has one machine of its own, and its rooms are shaped round it:
//   valley    rockfall  stones in waves; any roof is a shelter            caverns  surge   melt that rises and sinks
//   roost     draft     columns of rising air                              fortress grille + flip   red and blue bars that swap
//   throne    curtain + gong   fire that goes out for a few breaths
// The names of glyphs, chests, caches, gates and shrines never change: saves remember them.
import { Room, E, S } from './room.mjs';
import { roof } from './wings.mjs';

/** `n` stepping ledges three rows apart, going up from row `y`, swapping between two columns. */
const steps = (r, x1, x2, y, n, w = 4) => { for (let i = 0; i < n; i++) r.plat(i % 2 ? x2 : x1, y - i * 3, w); return r; };
const pool = (r, x, y, w, d = 3) => r.carve(x, y, w, d).thorns(x, y + d - 1, w);
const door = (r, x, y, id) => r.zone('exit', x, y - 5, 1, 5, { id });
/** The block over the way out of a heart, and its gate. */
const heartGate = (r, e, W, G) => r.solid(W - 12, G - 16, 12, 11).carve(W - 12, G - 5, 12, 5).zone('gate', W - 9, G - 5, 1, 5, { id: `${e}_gate` });

export const HAND = {
  valley: {
    // Terraces down into the valley, a run under falling stone, and a climb out.
    a: (P) => { const r = new Room('valley_a', 100, 44, E, P); r.solid(0, 0, 3, 11).solid(0, 16, 14, 28).solid(14, 19, 10, 25).solid(24, 23, 9, 21).solid(33, 27, 9, 17).solid(42, 34, 39, 10).solid(81, 31, 6, 13).solid(87, 28, 13, 16);
      r.plat(42, 31, 3); r.carve(33, 29, 9, 5).solid(33, 28, 9, 1).solid(33, 34, 9, 1).zone('wall', 40, 29, 2, 5, { id: 'wall_valley_a' }).put('cache', 35, 34, { id: 'cache_valley_road', glint: 60 });
      for (const x of [49, 60, 72]) r.solid(x, 30, 5, 1); pool(r, 55, 34, 4); pool(r, 66, 34, 5); r.plat(68, 32, 2);
      r.plat(76, 28, 4).plat(70, 25, 4).plat(63, 22, 5).put('glyph', 65, 22, { id: 'valley_g1', look: 'sigil' });
      r.zone('rockfall', 44, 12, 36, 24, { phase: 0 }).put('hint', 5, 16, { id: 'lava' }).put('hint', 37, 27, { id: 'rocks' }).put('lore', 28, 23, { id: 'valley_lore1' });
      r.put('hollow+ember', 19, 19).put('stalker+ember', 29, 23).put('archer+ember', 74, 30).put('hollow+ember', 63, 34).put('brute+ember', 92, 28);
      door(r, 0, 16, 'west'); door(r, 99, 28, 'east'); return { room: r, west: 16, east: 28 }; },
    // Three chimneys. Climb between them, or up the inside of the tallest.
    b: (P) => { const r = new Room('valley_b', 76, 50, E, P); r.solid(0, 0, 3, 37).solid(0, 42, 76, 8);
      r.solid(20, 33, 8, 4); r.solid(34, 21, 8, 15).carve(36, 24, 4, 12); r.solid(48, 12, 8, 24).carve(50, 12, 4, 24).plat(50, 12, 4);
      r.plat(15, 39, 4).plat(16, 36, 4).plat(29, 30, 4).plat(29, 27, 4).plat(29, 24, 4).plat(43, 18, 4).plat(43, 15, 4).plat(57, 12, 3);
      for (const [x, y] of [[36, 39], [36, 36], [38, 33], [36, 30], [38, 27]]) r.plat(x, y, 2); for (let i = 0; i < 9; i++) r.plat(i % 2 ? 52 : 50, 39 - i * 3, 2); r.put('cache', 38, 27, { id: 'cache_valley_flue', glint: 60 });
      pool(r, 58, 42, 4); r.plat(59, 40, 2); r.solid(62, 10, 14, 3).zone('exit', 75, 5, 1, 5, { id: 'high' }); r.zone('rockfall', 28, 4, 6, 28, { phase: 0 }).zone('rockfall', 42, 2, 6, 40, { phase: 1 });
      r.put('shrine', 4, 42, { id: 'shrine_valley' }).put('folk', 10, 42, { who: 'brannoc' }).put('hollow+ember', 23, 42).put('stalker+ember', 45, 42).put('archer+ember', 25, 33).put('archer+ember', 37, 21).put('archer+ember', 66, 10);
      heartGate(r, 'valley', 76, 42); door(r, 0, 42, 'west'); door(r, 75, 42, 'east'); return { room: r, west: 42, east: 42, high: 10 }; },
    // Slag heaps with tunnels through them: safe underneath, better pickings on top.
    c: (P) => { const r = new Room('valley_c', 82, 42, E, P); r.solid(0, 0, 3, 11).solid(0, 16, 10, 26).solid(10, 19, 7, 23).solid(17, 23, 7, 19).solid(24, 27, 5, 15).solid(29, 31, 42, 11).solid(71, 28, 11, 14).solid(78, 0, 4, 42);
      r.solid(33, 27, 9, 1).solid(35, 25, 5, 2).put('cache', 37, 25, { id: 'cache_valley_27', glint: 60 }).plat(30, 29, 3); pool(r, 43, 31, 5); r.plat(45, 29, 2);
      r.solid(50, 27, 12, 1).solid(52, 25, 8, 2).solid(54, 23, 4, 2).put('chest', 55, 23, { id: 'chest_valley_main', item: 'item_valley' }).plat(48, 29, 2).plat(62, 29, 2); pool(r, 65, 31, 4);
      r.zone('rockfall', 27, 8, 44, 24, { phase: 0 }).put('glyph', 74, 28, { id: 'valley_g2', look: 'sigil' }).put('burrower+ember', 38, 31).put('brute+ember', 57, 31).put('archer+ember', 20, 23).put('vent', 63, 31).put('hint', 63, 31, { id: 'vent' });
      door(r, 0, 16, 'west'); return { room: r, west: 16 }; },
  },
  caverns: {
    // Down a throat to a lake that breathes. Safe stones stand above the dashed line; the mark lies below it.
    a: (P) => { const r = new Room('caverns_a', 92, 46, S, P); r.carve(0, 9, 14, 5).carve(12, 6, 68, 34).carve(78, 19, 14, 5); roof(r, 19, 13, 77);
      r.carve(12, 9, 6, 6); r.solid(12, 17, 6, 23).solid(18, 21, 6, 19).solid(24, 25, 6, 15).solid(30, 29, 4, 11).solid(70, 30, 5, 10).solid(75, 27, 5, 13); r.plat(76, 25, 3);
      r.solid(40, 33, 4, 7).solid(51, 33, 4, 7).solid(62, 33, 4, 7); for (const x of [38, 44, 49, 55, 60, 66]) r.plat(x, 37, 2).plat(x, 35, 2); r.plat(34, 36, 2).plat(34, 33, 2).plat(68, 36, 2).plat(68, 33, 2);
      r.zone('surge', 34, 34, 36, 6, { low: 6, rise: 2, high: 2.2 }).zone('crumble', 46, 31, 3, 1).zone('crumble', 57, 31, 3, 1); r.put('glyph', 47, 40, { id: 'caverns_g1', look: 'sigil' });
      r.plat(56, 28, 4).plat(60, 25, 4).put('cache', 62, 25, { id: 'cache_caverns_71', glint: 60 }); r.put('hint', 32, 29, { id: 'surge' }).put('hint', 42, 33, { id: 'crumble' }).put('lore', 72, 30, { id: 'caverns_lore1' });
      r.put('burrower+ember', 21, 21).put('spore+ember', 27, 25).put('watcher+ember', 53, 24).put('burrower+ember', 86, 24); door(r, 0, 14, 'west'); door(r, 91, 24, 'east'); return { room: r, west: 14, east: 24 }; },
    // A lake in the middle of the hall. Islands above it; the road down starts in its far bank.
    b: (P) => { const r = new Room('caverns_b', 80, 40, S, P); r.carve(0, 6, 80, 16); roof(r, 19, 13, 41); r.carve(18, 22, 30, 9);
      r.solid(24, 22, 4, 9).solid(36, 22, 4, 9); r.plat(18, 28, 2).plat(18, 25, 2).plat(22, 28, 2).plat(28, 28, 2).plat(28, 25, 2).plat(34, 28, 2).plat(34, 25, 2).plat(40, 28, 2).plat(40, 25, 2).plat(22, 25, 2);
      r.carve(48, 23, 12, 4); r.plat(46, 27, 2).plat(46, 24, 2); r.carve(54, 27, 5, 13).plat(54, 27, 5); steps(r, 54, 57, 36, 3, 2); r.zone('exit', 54, 39, 5, 1, { id: 'low' });
      r.zone('surge', 18, 28, 30, 3, { low: 5, rise: 1.6, high: 2.4 }).put('cache', 32, 31, { id: 'cache_caverns_bed', glint: 60 });
      r.put('shrine', 4, 22, { id: 'shrine_caverns' }).put('hint', 15, 22, { id: 'surge' }).put('spore+ember', 38, 22).put('watcher+ember', 31, 15).put('brute+ember', 58, 22).put('burrower+ember', 50, 27);
      r.solid(68, 0, 12, 17).zone('gate', 71, 17, 1, 5, { id: 'caverns_gate' }); door(r, 0, 22, 'west'); door(r, 79, 22, 'east'); return { room: r, west: 22, east: 22, low: { x: 54, w: 5, sx: 51, sy: 27 } }; },
    // Straight down a vein, to a chamber where the melt comes up to meet you.
    c: (P) => { const r = new Room('caverns_c', 42, 62, S, P); r.carve(9, 0, 5, 12); steps(r, 9, 9, 9, 3, 5); r.carve(5, 6, 31, 6).carve(26, 12, 10, 2).carve(5, 14, 31, 6).carve(5, 20, 9, 2).carve(5, 22, 31, 6).carve(27, 28, 9, 2).carve(5, 30, 31, 24);
      r.plat(27, 17, 4).plat(32, 15, 4).plat(27, 13, 3); r.plat(9, 25, 4).plat(5, 23, 4).plat(10, 21, 4); r.plat(28, 33, 4).plat(32, 31, 4).plat(28, 29, 3);
      r.plat(23, 36, 5).solid(28, 39, 8, 15).solid(5, 39, 6, 15); r.plat(17, 38, 4); for (const [x, y] of [[24, 51], [21, 48], [24, 45], [21, 42], [13, 51], [11, 48], [14, 45], [11, 42]]) r.plat(x, y, 3);
      r.zone('surge', 11, 40, 17, 14, { low: 7.5, rise: 4, high: 2 }).put('glyph', 18, 54, { id: 'caverns_g2', look: 'sigil' }).put('chest', 7, 39, { id: 'chest_caverns_main', item: 'item_caverns' });
      r.put('hint', 31, 39, { id: 'surge' }).put('spore+ember', 20, 12).put('burrower+ember', 24, 20).put('watcher+ember', 21, 25).put('spore+ember', 17, 28).put('burrower+ember', 33, 39);
      r.zone('exit', 9, 0, 5, 1, { id: 'top', sx: 17, sy: 12 }); return { room: r }; },
  },
  roost: {
    // A cliff climbed on hot air, shell by shell.
    a: (P) => { const r = new Room('roost_a', 68, 74, E, P); r.solid(0, 0, 3, 57).solid(0, 62, 68, 12).solid(56, 20, 12, 42).solid(65, 0, 3, 15);
      r.zone('draft', 12, 46, 3, 16).solid(16, 47, 17, 2).zone('draft', 29, 33, 3, 14).solid(33, 34, 11, 2).solid(16, 34, 9, 2).zone('draft', 40, 20, 3, 14).solid(44, 21, 7, 2).plat(51, 20, 5);
      r.zone('draft', 18, 16, 3, 18).solid(7, 17, 9, 2).put('glyph', 10, 17, { id: 'roost_g1', look: 'sigil' }).plat(27, 31, 2);
      r.plat(48, 45, 4).plat(52, 42, 4).put('cache', 53, 42, { id: 'cache_roost_72', glint: 60 }).plat(43, 48, 4).plat(37, 47, 4); pool(r, 26, 62, 8); r.plat(29, 60, 2); steps(r, 5, 5, 59, 1);
      r.solid(56, 57, 9, 5).carve(56, 57, 9, 5).solid(56, 56, 9, 1).zone('wall', 56, 57, 2, 5, { id: 'wall_roost_a' }).put('cache', 61, 62, { id: 'cache_roost_nest', glint: 80 });
      r.put('hint', 9, 62, { id: 'draft' }).put('lore', 45, 62, { id: 'roost_lore1' }).put('gloomwing+ember', 25, 42).put('stalker+ember', 40, 62).put('archer+ember', 37, 34).put('gloomwing+ember', 48, 28).put('stalker+ember', 25, 47).put('gloomwing+ember', 14, 26);
      door(r, 0, 62, 'west'); door(r, 67, 20, 'east'); return { room: r, west: 62, east: 20 }; },
    // Broad shelves with air between them.
    b: (P) => { const r = new Room('roost_b', 72, 50, E, P); r.solid(0, 0, 3, 37).solid(0, 42, 72, 8);
      r.zone('draft', 18, 28, 3, 14).solid(22, 29, 9, 2).zone('crumble', 33, 28, 3, 1).zone('crumble', 38, 28, 3, 1).solid(43, 27, 9, 2).zone('draft', 48, 11, 3, 16).plat(52, 11, 5).solid(58, 10, 14, 3).zone('exit', 71, 5, 1, 5, { id: 'high' });
      r.plat(12, 27, 4).solid(5, 24, 6, 1).put('cache', 7, 24, { id: 'cache_roost_38', glint: 60 }).zone('draft', 26, 14, 3, 15).solid(30, 15, 7, 2).put('gloomwing+ember', 33, 15).plat(39, 14, 3).plat(44, 13, 3);
      pool(r, 35, 42, 7); r.plat(37, 40, 3); r.put('shrine', 4, 42, { id: 'shrine_roost' }).put('folk', 10, 42, { who: 'sable' }).put('gloomwing+ember', 36, 24).put('stalker+ember', 29, 42).put('stalker+ember', 52, 42).put('archer+ember', 45, 27).put('gloomwing+ember', 54, 18).put('vent', 46, 42);
      heartGate(r, 'roost', 72, 42); door(r, 0, 42, 'west'); door(r, 71, 42, 'east'); return { room: r, west: 42, east: 42, high: 10 }; },
    // Nests over a sea of fire. The air that rises from it is the only bridge.
    c: (P) => { const r = new Room('roost_c', 88, 52, E, P); r.solid(0, 0, 3, 25).solid(0, 30, 12, 22).thorns(12, 47, 64).solid(12, 48, 64, 4).solid(72, 30, 16, 22).solid(84, 0, 4, 52);
      r.zone('draft', 16, 24, 3, 23).solid(22, 28, 8, 3).zone('draft', 33, 12, 3, 35).solid(38, 15, 8, 3).put('chest', 42, 15, { id: 'chest_roost_main', item: 'item_roost' }).solid(39, 32, 9, 3).zone('draft', 51, 25, 3, 22).solid(57, 29, 7, 3).zone('draft', 66, 26, 3, 21);
      r.put('gloomwing+ember', 25, 20).put('stalker+ember', 43, 32).put('gloomwing+ember', 52, 18).put('gloomwing+ember', 35, 8).put('archer+ember', 61, 29).put('brute+ember', 76, 30).put('glyph', 81, 30, { id: 'roost_g2', look: 'sigil' }).put('hint', 9, 30, { id: 'draft' });
      door(r, 0, 30, 'west'); return { room: r, west: 30 }; },
  },
  fortress: {
    // Two floors and one lever's worth of thinking. Red stands first.
    a: (P) => { const r = new Room('fortress_a', 94, 32, S, P); r.carve(0, 17, 94, 5).carve(3, 13, 88, 5).carve(14, 3, 62, 8); const G = 22, U = 11, up = (x) => { r.carve(x, U, 5, 2).plat(x, U, 5).plat(x, 19, 3).plat(x + 2, 16, 3).plat(x, 13, 3); };
      r.carve(3, 13, 88, 9); up(17); up(45); up(68); const low = (x, col) => r.solid(x - 1, 13, 3, 4).zone('grille', x, 17, 1, 5, { col }), high = (x, col) => r.solid(x - 1, 3, 3, 3).zone('grille', x, 6, 1, 5, { col });
      low(26, 0); low(41, 1); low(57, 0); high(36, 1); high(60, 0); r.put('flip', 12, G).put('flip', 52, U).put('flip', 75, G); r.put('glyph', 33, G, { id: 'fortress_g1', look: 'sigil' }).put('hint', 7, G, { id: 'flip' }).put('lore', 27, U, { id: 'fortress_lore1' });
      r.put('knight+gild', 30, G).put('archer+ember', 32, U).put('watcher+gild', 50, 8).put('knight+gild', 53, G).put('watcher+gild', 65, 8).put('knight+gild', 84, G); r.plat(63, 8, 2).put('cache', 73, U, { id: 'cache_fortress_gallery', glint: 60 });
      door(r, 0, G, 'west'); door(r, 93, G, 'east'); return { room: r, west: G, east: G }; },
    // Three drill floors, back and forth.
    b: (P) => { const r = new Room('fortress_b', 76, 50, S, P); r.carve(0, 34, 76, 8).carve(3, 23, 58, 9).carve(3, 3, 73, 18); const hole = (x, y) => r.carve(x, y, 5, 2).plat(x, y, 5);
      hole(54, 32); r.plat(54, 39, 3).plat(56, 36, 3); hole(6, 21); r.plat(6, 29, 3).plat(8, 26, 3); steps(r, 48, 52, 18, 3, 4); r.solid(60, 10, 16, 13).carve(60, 5, 16, 5).zone('exit', 75, 5, 1, 5, { id: 'high' });
      r.solid(29, 23, 3, 4).zone('grille', 30, 27, 1, 5, { col: 0 }).solid(27, 3, 3, 13).zone('grille', 28, 16, 1, 5, { col: 1 }); r.put('flip', 44, 32).put('flip', 18, 32).put('flip', 38, 21);
      r.put('shrine', 4, 42, { id: 'shrine_fortress' }).put('folk', 10, 42, { who: 'smith2' }).put('knight+gild', 22, 42).put('watcher+gild', 34, 37).put('knight+gild', 44, 42).put('knight+gild', 38, 32).put('archer+ember', 14, 32).put('knight+gild', 20, 21).put('watcher+gild', 42, 14);
      r.solid(64, 26, 12, 11).zone('gate', 67, 37, 1, 5, { id: 'fortress_gate' }); door(r, 0, 42, 'west'); door(r, 75, 42, 'east'); return { room: r, west: 42, east: 42, high: 10 }; },
    // Four locked rooms and the gallery over them.
    c: (P) => { const r = new Room('fortress_c', 86, 32, S, P); const G = 22, U = 11; r.carve(0, 17, 83, 5).carve(3, 13, 80, 9).carve(24, 3, 55, 8); const up = (x) => r.carve(x, U, 5, 2).plat(x, U, 5).plat(x, 19, 3).plat(x + 2, 16, 3).plat(x, 13, 3);
      up(31); up(71); for (const [x, col] of [[21, 0], [42, 1], [62, 1]]) r.solid(x - 1, 13, 3, 4).zone('grille', x, 17, 1, 5, { col }); r.solid(52, 3, 3, 3).zone('grille', 53, 6, 1, 5, { col: 0 });
      r.put('flip', 14, G).put('flip', 68, G).put('chest', 52, G, { id: 'chest_fortress_main', item: 'item_fortress' }).put('glyph', 79, G, { id: 'fortress_g2', look: 'sigil' }).put('cache', 27, U, { id: 'cache_fortress_21', glint: 60 });
      r.put('knight+gild', 9, G).put('watcher+gild', 27, 16).put('knight+gild', 38, G).put('archer+ember', 45, U).put('knight+gild', 56, G).put('watcher+gild', 64, 8).put('knight+gild', 74, G);
      door(r, 0, G, 'west'); return { room: r, west: G }; },
  },
  throne: {
    // Seven landings of one long stair, with fire on it.
    a: (P) => { const W = 98, r = new Room('throne_a', W, 56, S, P), F = (i) => 40 - i * 4; for (let i = 0; i < 7; i++) r.carve(i * 14, F(i) - 8, 14, 8); for (let i = 1; i < 7; i++) r.carve(i * 14 - 3, F(i) - 5, 4, 5).plat(i * 14 - 3, F(i) + 2, 3);
      r.solid(0, 32, 3, 3).solid(95, 8, 3, 3); const fire = (i, x) => r.zone('curtain', i * 14 + x, F(i) - 8, 2, 8), gong = (i, x) => r.put('gong', i * 14 + x, F(i), { time: 6 });
      gong(1, 5); fire(2, 6); gong(3, 6); fire(4, 6); gong(5, 4); fire(5, 9); gong(6, 5);
      // Under the fifth landing: a store with the mark in it.
      r.carve(70, F(5), 4, 13).plat(70, F(5), 4).carve(54, F(5) + 9, 20, 7); steps(r, 70, 72, 33, 5, 2); r.zone('curtain', 63, 29, 2, 7).put('gong', 67, 36, { time: 6 }).put('gong', 59, 36, { time: 6 }).put('glyph', 56, 36, { id: 'throne_g1', look: 'sigil' });
      r.put('hint', 14, 36, { id: 'gong' }).put('lore', 90, 16, { id: 'throne_lore1' }).put('knight+ember', 9, 40).put('voidmage+ember', 38, 32).put('knight+ember', 52, 28).put('brute+ember', 64, 24).put('knight+ember', 91, 16);
      door(r, 0, 40, 'west'); door(r, 97, 16, 'east'); return { room: r, west: 40, east: 16 }; },
    // The throne itself, and the fires above it.
    b: (P) => { const r = new Room('throne_b', 78, 50, S, P); r.carve(0, 3, 78, 39); r.solid(22, 38, 30, 4).solid(27, 34, 20, 4).solid(32, 30, 10, 4).plat(19, 40, 3).plat(24, 36, 3).plat(29, 32, 3).plat(52, 40, 3).plat(47, 36, 3).plat(42, 32, 3); pool(r, 57, 42, 4); r.plat(58, 40, 2);
      r.zone('lift', 35, 27, 4, 1, { dx: 0, dy: -13 }).plat(41, 14, 5).zone('crumble', 48, 13, 3, 1).solid(53, 12, 9, 2).solid(62, 10, 16, 3).solid(62, 0, 16, 5).zone('curtain', 66, 5, 2, 5).put('gong', 57, 12, { time: 5 }).put('gong', 72, 10, { time: 5 }).zone('exit', 77, 5, 1, 5, { id: 'high' });
      r.plat(28, 24, 4).zone('crumble', 23, 21, 3, 1).plat(15, 20, 5).put('cache', 17, 20, { id: 'cache_throne_ledge', glint: 60 });
      r.put('shrine', 4, 42, { id: 'shrine_throne' }).put('folk', 11, 42, { who: 'witness2' }).put('knight+ember', 25, 38).put('voidmage+ember', 39, 30).put('knight+ember', 49, 38).put('brute+ember', 55, 42);
      heartGate(r, 'throne', 78, 42); door(r, 0, 42, 'west'); door(r, 77, 42, 'east'); return { room: r, west: 42, east: 42, high: 10 }; },
    // One breath of the gong for each length of the kiln.
    c: (P) => { const r = new Room('throne_c', 92, 34, S, P), G = 22; r.carve(0, 14, 89, 8); r.solid(0, 14, 3, 3); const fire = (x) => r.zone('curtain', x, 14, 2, 8), gong = (x, y = G) => r.put('gong', x, y, { time: 6 });
      gong(10); fire(19); pool(r, 24, G, 7); r.zone('crumble', 25, 21, 2, 1).zone('crumble', 28, 21, 2, 1); gong(35); fire(42); r.carve(47, 6, 10, 8).plat(47, 14, 10).plat(48, 19, 3).plat(51, 17, 3).put('chest', 50, 14, { id: 'chest_throne_main', item: 'item_throne' }); gong(54, 14); gong(46); fire(58); pool(r, 62, G, 6); r.zone('crumble', 64, 21, 2, 1); gong(72); fire(77); gong(82);
      r.put('glyph', 86, G, { id: 'throne_g2', look: 'sigil' }).put('knight+ember', 15, G).put('voidmage+ember', 39, G).put('knight+ember', 54, G).put('brute+ember', 74, G); door(r, 0, G, 'west'); return { room: r, west: G }; },
  },
};
