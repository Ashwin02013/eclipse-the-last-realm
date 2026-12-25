// Authors every Chapter 1 room and writes Tiled-compatible JSON maps to src/worlds/chapter1.
// The JSON files open in Tiled; re-running this script overwrites them.
import { Room, E, S } from './room.mjs';
import { wing } from './wings.mjs';
import { FIRST } from './wing-data.mjs';

/** The rooms added to Chapter 1 in 1.3.0, and how far each pushes the map after it. */
const REGION = { v: 'Fallen Village', c: 'Ancient Caves', r: 'Forgotten Ruins', g: 'Shadow Gate' };
function add(id, region, theme, music, prev, next, x, ground, glint) { const o = wing(id, { ...FIRST[id], glint }, { title: FIRST[id].title, ...(region ? { region } : {}), theme, music, mapX: x, mapY: 0 }, prev, next); o.room.props.mapY = ground - o.west; o.room.write(); return { w: o.W, dy: o.east - o.west }; }
const BROOK = add('brook', '', 'woods', 'woods', ['glade', 'east'], ['rootway', 'west'], 90, 22, 25), STAND = add('stand', '', 'woods', 'woods', ['rootway', 'east'], ['clearing', 'west'], 200 + BROOK.w, 22 + BROOK.dy, 25);
const MILL = add('mill', REGION.v, 'roofs', 'village', ['lane', 'east'], ['square', 'west'], 368, 22, 40), CRYPT = add('crypt', REGION.v, 'cellar', 'burrow', ['square', 'east'], ['chapel', 'west'], 460 + MILL.w, 22, 40);
const SEAM = add('seam', REGION.c, 'deep', 'caves', ['throat', 'east'], ['gallery', 'west'], 557, 53, 50), GULLET = add('gullet', REGION.c, 'maw', 'caves', ['gallery', 'east'], ['maw', 'west'], 658 + SEAM.w, 53 + SEAM.dy, 50);
const WEIGH = add('weigh', REGION.r, 'ruins', 'ruins', ['court', 'east'], ['atrium', 'west'], 802, 53, 60), APPROACH = add('approach', REGION.r, 'archive', 'ruins', ['atrium', 'east'], ['sanctum', 'west'], 893 + WEIGH.w, 53, 60);
const MOORINGS = add('moorings', REGION.g, 'dusk', 'dusk', ['causeway', 'east'], ['threshold', 'west'], 1110, 53, 70), NAVE = add('nave', REGION.g, 'dusk', 'dusk', ['threshold', 'east'], ['gatehouse', 'west'], 1195 + MOORINGS.w, 53 + MOORINGS.dy, 70);

// 1. The Waking Glade — tutorial, First Ember, first brazier puzzle
new Room('glade', 90, 30, E, { title: 'The Waking Glade', theme: 'woods', music: 'woods', mapX: 0, mapY: 0 })
  .solid(0, 22, 90, 8).solid(0, 0, 5, 30).carve(0, 5, 5, 3)
  .solid(20, 20, 10, 3).solid(24, 18, 5, 3)
  .carve(32, 22, 5, 3).thorns(32, 24, 5)
  .solid(37, 21, 12, 2).solid(43, 20, 5, 2)
  .carve(52, 22, 9, 2).water(52, 22, 9, 2).plat(54, 18, 5)
  .solid(64, 21, 10, 2)
  .solid(76, 0, 14, 17)
  .plat(12, 19, 4).plat(33, 18, 3)
  .put('start', 8, 22)
  .put('lore', 14, 22, { id: 'lore_glade' })
  .put('hint', 10, 22, { id: 'move' }).put('hint', 19, 22, { id: 'jump' }).put('hint', 38, 21, { id: 'attack' })
  .put('ember', 45, 20, { id: 'ember' }).put('hint', 45, 20, { id: 'ember' })
  .put('hint', 50, 22, { id: 'flame' })
  .put('mote', 56, 17, { id: 'mote_glade' })
  .put('thornling', 41, 21).put('thornling', 66, 21).put('thornling', 70, 21)
  .put('brazier', 73, 21, { id: 'brazier_glade', opens: 'gate_glade' })
  .zone('gate', 78, 17, 1, 5, { id: 'gate_glade' })
  .zone('exit', 89, 17, 1, 5, { id: 'east', to: 'brook', at: 'west' })
  .zone('exit', 0, 5, 1, 3, { id: 'cliff', to: 'moonwell', at: 'east' })
  .write();

// 2. Rootway Crossing — hub
new Room('rootway', 110, 34, E, { title: 'Rootway Crossing', theme: 'woods', music: 'woods', mapX: 90 + BROOK.w, mapY: -2 + BROOK.dy })
  .solid(0, 24, 110, 10).solid(0, 0, 3, 19)
  .solid(26, 22, 8, 3).solid(38, 23, 6, 2)
  .carve(58, 24, 4, 8).carve(58, 28, 52, 4)
  .plat(58, 24, 4).plat(60, 29, 2).plat(58, 27, 2)
  .solid(66, 22, 9, 3).plat(48, 20, 5).plat(29, 19, 5).plat(37, 16, 4)
  .solid(93, 7, 17, 12)
  .plat(89, 21, 4).plat(82, 19, 8).plat(87, 15, 6).plat(82, 11, 8)
  .thorns(78, 23, 3).solid(78, 24, 3, 1)
  .put('shrine', 12, 24, { id: 'shrine_rootway' }).put('wren', 18, 24)
  .put('hint', 56, 24, { id: 'drop' }).put('hint', 24, 24, { id: 'block' })
  .put('lore', 90, 24, { id: 'lore_gate' })
  .put('thornling', 30, 22).put('hollow', 42, 23).put('gloomwing', 51, 17).put('hollow', 71, 22).put('thornling', 85, 24)
  .put('gloomwing', 86, 9).put('thornling', 80, 32)
  .put('chest', 85, 11, { id: 'chest_visor', item: 'visor' })
  .put('cache', 39, 16, { id: 'cache_root1', glint: 25 }).put('cache', 104, 32, { id: 'cache_root2', glint: 20 })
  .zone('gate', 99, 19, 1, 5, { id: 'gate_stag', need: 2 })
  .zone('exit', 0, 19, 1, 5, { id: 'west', to: 'brook', at: 'east' })
  .zone('exit', 109, 19, 1, 5, { id: 'east', to: 'stand', at: 'west' })
  .zone('exit', 109, 2, 1, 5, { id: 'high', to: 'canopy', at: 'west' })
  .zone('exit', 109, 28, 1, 4, { id: 'low', to: 'burrow', at: 'west' })
  .write();

// 3. Hollow Burrow — underground, breakable wall, second wind (double jump)
new Room('burrow', 80, 44, S, { title: 'Hollow Burrow', theme: 'burrow', music: 'burrow', mapX: 200 + BROOK.w, mapY: 20 + BROOK.dy })
  .carve(0, 6, 26, 4).carve(8, 5, 12, 2)
  .carve(20, 6, 7, 21)
  .plat(20, 12, 4).plat(23, 15, 4).plat(20, 18, 4)
  .carve(20, 20, 32, 7).carve(30, 18, 14, 3).plat(23, 21, 4).plat(20, 24, 4)
  .carve(34, 27, 6, 2).thorns(34, 28, 6).plat(36, 25, 2)
  .carve(8, 22, 11, 5).carve(19, 23, 1, 4)
  .carve(50, 23, 28, 14).carve(56, 21, 14, 3)
  .plat(53, 32, 5).plat(58, 35, 4).plat(50, 34, 3).plat(50, 29, 3).solid(62, 32, 5, 1).solid(70, 36, 5, 1)
  .put('hollow', 14, 10).put('gloomwing', 38, 20).put('hollow', 45, 27).put('thornling', 31, 27)
  .put('shrine', 28, 27, { id: 'shrine_burrow' })
  .zone('wall', 19, 23, 1, 4, { id: 'wall_burrow' })
  .put('chest', 11, 27, { id: 'chest_greatsword', item: 'greatsword' })
  .put('cache', 15, 27, { id: 'cache_bur1', glint: 40 })
  .put('lore', 9, 10, { id: 'lore_burrow' })
  .put('brute', 63, 37)
  .put('orb', 72, 36, { id: 'orb_double', ability: 'double' })
  .put('brazier', 64, 32, { id: 'brazier_burrow', opens: 'gate_stag' })
  .put('mote', 55, 31, { id: 'mote_burrow' })
  .zone('exit', 0, 6, 1, 4, { id: 'west', to: 'rootway', at: 'low' })
  .write();

// 4. Canopy Heights — vertical climb in the storm
new Room('canopy', 60, 56, E, { title: 'Canopy Heights', theme: 'canopy', music: 'woods', mapX: 200 + BROOK.w, mapY: -50 + BROOK.dy })
  .solid(0, 55, 60, 1).solid(0, 0, 3, 50).solid(57, 0, 3, 56)
  .plat(9, 51, 7).solid(18, 47, 9, 1).solid(30, 43, 11, 1).plat(44, 39, 7)
  .plat(34, 35, 7).solid(19, 31, 12, 1).plat(9, 27, 7).plat(17, 23, 6)
  .solid(26, 19, 15, 1).plat(44, 15, 7).solid(31, 11, 11, 1).plat(20, 8, 7)
  .thorns(33, 42, 2).thorns(24, 30, 2)
  .put('hollow', 38, 43).put('gloomwing', 46, 35).put('gloomwing', 24, 26).put('hollow', 28, 31)
  .put('brute', 34, 19).put('gloomwing', 38, 7).put('thornling', 23, 47).put('thornling', 30, 55)
  .put('mote', 12, 26, { id: 'mote_canopy' })
  .put('brazier', 40, 11, { id: 'brazier_canopy', opens: 'gate_stag' })
  .put('chest', 23, 8, { id: 'chest_bow', item: 'bow' })
  .put('lore', 33, 11, { id: 'lore_canopy' })
  .put('cache', 48, 15, { id: 'cache_can1', glint: 35 }).put('cache', 52, 55, { id: 'cache_can2', glint: 25 })
  .zone('exit', 0, 50, 1, 5, { id: 'west', to: 'rootway', at: 'high' })
  .write();

// 5. The Stag's Clearing — boss arena
new Room('clearing', 34, 20, E, { title: "The Stag's Clearing", theme: 'clearing', music: 'clearing', mapX: 200 + BROOK.w + STAND.w, mapY: 6 + BROOK.dy + STAND.dy })
  .solid(0, 16, 34, 4).solid(0, 0, 3, 11).solid(31, 0, 3, 11)
  .zone('gate', 2, 11, 1, 5, { id: 'gate_arena_w', open: true }).zone('gate', 31, 11, 1, 5, { id: 'gate_arena_e' })
  .put('stag', 24, 16)
  .zone('exit', 0, 11, 1, 5, { id: 'west', to: 'stand', at: 'east' })
  .zone('exit', 33, 11, 1, 5, { id: 'east', to: 'lane', at: 'west' })
  .write();

// 6. The Moonwell — secret, needs wall climb
new Room('moonwell', 40, 20, S, { title: 'The Moonwell', theme: 'moonwell', music: 'burrow', mapX: -40, mapY: -6 })
  .carve(4, 4, 32, 10).carve(36, 11, 4, 3).carve(8, 2, 22, 2)
  .carve(12, 14, 12, 2).water(12, 14, 12, 2).plat(16, 11, 4)
  .put('chest', 8, 14, { id: 'chest_vessel', item: 'vessel' })
  .put('lore', 6, 14, { id: 'lore_moonwell' })
  .put('chest', 18, 11, { id: 'chest_charm', item: 'first_light' }).put('chest', 32, 14, { id: 'chest_fawn', item: 'fawnstep' })
  .zone('exit', 39, 11, 1, 3, { id: 'east', to: 'glade', at: 'cliff' })
  .write();

const V = 'Fallen Village';
// 7. Lantern Row — the road in; shades fear lantern light
new Room('lane', 104, 28, E, { title: 'Lantern Row', region: V, theme: 'village', music: 'village', mapX: 264, mapY: 2 })
  .solid(0, 20, 104, 8).solid(0, 0, 3, 15)
  .house(12, 20, 11, 6, 0).house(29, 20, 9, 4, 1).solid(40, 18, 3, 2).house(45, 20, 12, 7, 2).plat(33, 12, 5)
  .carve(59, 20, 5, 3).thorns(59, 22, 5).solid(66, 19, 6, 1).house(74, 20, 10, 5, 1).house(90, 20, 9, 6, 0)
  .put('lore', 7, 20, { id: 'lore_lane' }).put('lore', 47, 13, { id: 'name_1' })
  .put('hint', 24, 20, { id: 'shade' })
  .put('lamp', 26, 20, { id: 'lamp_lane1' }).put('lantern', 70, 19, { id: 'lantern_lane' })
  .put('shade', 36, 20).put('archer', 50, 13).put('hollow', 56, 20).put('shade', 78, 20).put('archer', 94, 14).put('hollow', 88, 20)
  .put('cache', 35, 12, { id: 'cache_lane1', glint: 40 }).put('cache', 79, 15, { id: 'cache_lane2', glint: 35 })
  .zone('exit', 0, 15, 1, 5, { id: 'west', to: 'clearing', at: 'east' })
  .zone('exit', 103, 15, 1, 5, { id: 'east', to: 'mill', at: 'west' })
  .write();

// 8. Candle Square — hub that comes back to life
new Room('square', 92, 34, E, { title: 'Candle Square', region: V, theme: 'village', music: 'village', mapX: 368 + MILL.w, mapY: 0 })
  .solid(0, 22, 92, 12).solid(0, 0, 3, 17)
  .house(18, 22, 12, 6, 2).house(36, 22, 8, 4, 1)
  .carve(48, 22, 3, 12)
  .carve(58, 23, 10, 4).carve(61, 22, 3, 1).plat(64, 25, 3)
  .solid(72, 8, 20, 9).plat(64, 17, 6).plat(58, 13, 5).plat(66, 9, 4)
  .put('shrine', 9, 22, { id: 'shrine_square' }).put('orla', 23, 22).put('tam', 40, 22)
  .put('villager', 14, 22, { look: 0 }).put('villager', 31, 22, { look: 1 }).put('villager', 55, 22, { look: 2 })
  .put('hint', 53, 22, { id: 'well' }).put('hint', 63, 22, { id: 'crack' }).put('hint', 70, 22, { id: 'climb' })
  .zone('floor', 61, 22, 3, 1, { id: 'floor_square' })
  .put('chest', 66, 27, { id: 'chest_clapper', item: 'clapper' }).put('lore', 59, 27, { id: 'lore_cache' })
  .put('lore', 76, 22, { id: 'lore_chapel' })
  .zone('gate', 80, 17, 1, 5, { id: 'gate_chapel' })
  .zone('exit', 0, 17, 1, 5, { id: 'west', to: 'mill', at: 'east' })
  .zone('exit', 91, 17, 1, 5, { id: 'east', to: 'crypt', at: 'west' })
  .zone('exit', 91, 3, 1, 5, { id: 'high', to: 'roofs', at: 'west' })
  .zone('exit', 48, 33, 3, 1, { id: 'well', to: 'cellars', at: 'top', sx: 52, sy: 22 })
  .write();

// 9. The Undercroft — flooded cellars where lamps matter most
new Room('cellars', 74, 42, S, { title: 'The Undercroft', region: V, theme: 'cellar', music: 'burrow', mapX: 402 + MILL.w, mapY: 36 })
  .carve(12, 0, 4, 12).carve(8, 10, 34, 7).carve(18, 8, 14, 2)
  .carve(1, 13, 7, 4)
  .carve(36, 17, 4, 7).carve(24, 23, 46, 9).carve(40, 21, 20, 2)
  .water(27, 32, 7, 1).carve(47, 32, 5, 2).thorns(47, 33, 5).plat(48, 29, 3)
  .plat(12, 13, 4).plat(36, 20, 4).plat(33, 28, 4).plat(38, 24, 3)
  .zone('wall', 6, 13, 2, 4, { id: 'wall_cellars' })
  .put('chest', 3, 17, { id: 'chest_staff', item: 'staff' })
  .put('lamp', 22, 17, { id: 'lamp_c1' }).put('lamp', 43, 32, { id: 'lamp_c2' }).put('lamp', 56, 32, { id: 'lamp_c3' })
  .put('shrine', 18, 17, { id: 'shrine_cellars' })
  .put('shade', 28, 17).put('shade', 38, 32).put('mourner', 54, 28).put('shade', 60, 32).put('hollow', 32, 17)
  .put('lore', 40, 17, { id: 'name_2' }).put('lore', 26, 32, { id: 'lore_cellars' })
  .put('chest', 25, 32, { id: 'chest_pallcoat', item: 'pallcoat' })
  .put('lantern', 66, 32, { id: 'lantern_cellars' })
  .put('cache', 58, 32, { id: 'cache_cel1', glint: 45 })
  .zone('exit', 12, 0, 4, 1, { id: 'top', to: 'square', at: 'well', sx: 13.5, sy: 13 })
  .write();

// 10. Crooked Roofs — archers' ground, wall climbing
new Room('roofs', 62, 46, E, { title: 'Crooked Roofs', region: V, theme: 'roofs', music: 'village', mapX: 460 + MILL.w, mapY: -34 })
  .solid(0, 42, 62, 4).solid(0, 0, 3, 37).solid(59, 0, 3, 46)
  .house(8, 42, 9, 6, 0).solid(20, 34, 6, 8).house(29, 42, 10, 7, 2).solid(42, 27, 7, 15).plat(52, 31, 6)
  .plat(34, 23, 6).solid(18, 19, 10, 3).solid(18, 22, 2, 6).plat(8, 24, 7).plat(6, 15, 7).plat(30, 14, 5)
  .solid(38, 10, 14, 3).solid(38, 13, 3, 6).thorns(44, 26, 3)
  .put('archer', 23, 34).put('hollow', 14, 42).put('archer', 55, 31).put('shade', 52, 42).put('mourner', 24, 15).put('archer', 48, 10).put('gloomwing', 32, 8)
  .put('lamp', 55, 42, { id: 'lamp_r1' })
  .put('chest', 9, 15, { id: 'chest_spear', item: 'spear' }).put('chest', 56, 42, { id: 'chest_gravewalkers', item: 'gravewalkers' })
  .put('lantern', 45, 10, { id: 'lantern_roofs' })
  .put('lore', 40, 10, { id: 'name_3' }).put('lore', 11, 24, { id: 'name_4' })
  .put('cache', 36, 23, { id: 'cache_roof1', glint: 50 })
  .zone('exit', 0, 37, 1, 5, { id: 'west', to: 'square', at: 'high' })
  .write();

// 11. Chapel of the Unrung Bell — boss arena
new Room('chapel', 36, 21, E, { title: 'Chapel of the Unrung Bell', region: V, theme: 'chapel', music: 'clearing', mapX: 460 + MILL.w + CRYPT.w, mapY: 5 + CRYPT.dy })
  .solid(0, 17, 36, 4).solid(0, 0, 3, 12).solid(33, 0, 3, 12)
  .zone('gate', 2, 12, 1, 5, { id: 'gate_nave_w', open: true }).zone('gate', 33, 12, 1, 5, { id: 'gate_nave_e' })
  .put('bell', 9, 13).put('bell', 26, 13)
  .put('guardian', 25, 17)
  .zone('exit', 0, 12, 1, 5, { id: 'west', to: 'crypt', at: 'east' })
  .zone('exit', 35, 12, 1, 5, { id: 'east', to: 'throat', at: 'west' })
  .write();

const C = 'Ancient Caves';
// 12. The Throat — a long way down
new Room('throat', 60, 50, S, { title: 'The Throat', region: C, theme: 'deep', music: 'caves', mapX: 497, mapY: 7 })
  .carve(0, 8, 14, 7).carve(14, 8, 12, 38).carve(26, 38, 34, 8).carve(30, 32, 14, 6).carve(4, 24, 10, 5)
  .plat(14, 18, 5).plat(21, 21, 5).plat(14, 25, 5).plat(21, 28, 5).plat(14, 32, 5).plat(21, 35, 5).plat(14, 39, 5).plat(21, 42, 5)
  .plat(34, 37, 7).solid(48, 44, 5, 2)
  .put('lore', 6, 15, { id: 'lore_throat' }).put('hint', 34, 46, { id: 'cap' })
  .put('cap', 37, 46).put('chest', 37, 37, { id: 'chest_deephelm', item: 'deephelm' }).put('chest', 6, 29, { id: 'chest_vessel2', item: 'vessel' })
  .put('spore', 10, 15).put('gloomwing', 20, 24).put('spore', 23, 35).put('burrower', 44, 46).put('burrower', 55, 46)
  .put('cache', 10, 29, { id: 'cache_thr1', glint: 60 })
  .zone('exit', 0, 10, 1, 5, { id: 'west', to: 'chapel', at: 'east' })
  .zone('exit', 59, 41, 1, 5, { id: 'east', to: 'seam', at: 'west' })
  .write();

// 13. Crystal Gallery — hub
new Room('gallery', 100, 36, S, { title: 'Crystal Gallery', region: C, theme: 'deep', music: 'caves', mapX: 558 + SEAM.w, mapY: 27 + SEAM.dy })
  .carve(0, 10, 100, 16).solid(20, 24, 8, 2).carve(36, 26, 6, 4).thorns(36, 29, 6).plat(38, 24, 2)
  .solid(56, 22, 9, 4).plat(46, 23, 6).plat(50, 19, 5).carve(66, 26, 5, 10).plat(66, 26, 5).plat(67, 29, 3).plat(67, 32, 3)
  .plat(74, 17, 8).carve(80, 26, 11, 6).plat(80, 29, 3)
  .solid(94, 10, 6, 11)
  .put('shrine', 9, 26, { id: 'shrine_gallery' }).put('perrin', 15, 26)
  .put('hint', 32, 26, { id: 'crystal' }).put('hint', 64, 22, { id: 'drop' }).put('hint', 78, 26, { id: 'blight' })
  .put('burrower', 31, 26).put('spore', 60, 22).put('gloomwing', 50, 16).put('burrower', 74, 26).put('gloomwing', 86, 16)
  .put('cap', 73, 26).put('glyph', 79, 17, { id: 'crystal_gallery', look: 'crystal' })
  .zone('blight', 84, 28, 3, 4, {}).put('chest', 89, 32, { id: 'chest_echo', item: 'echoband' })
  .put('cache', 52, 19, { id: 'cache_gal1', glint: 55 }).put('lore', 91, 26, { id: 'lore_gallery' })
  .zone('gate', 95, 21, 1, 5, { id: 'gate_maw' })
  .zone('exit', 0, 21, 1, 5, { id: 'west', to: 'seam', at: 'east' })
  .zone('exit', 99, 21, 1, 5, { id: 'east', to: 'gullet', at: 'west' })
  .zone('exit', 66, 35, 5, 1, { id: 'low', to: 'nest', at: 'top', sx: 62, sy: 22 })
  .write();

// 14. The Nest — burrowers' ground
new Room('nest', 70, 40, S, { title: 'The Nest', region: C, theme: 'deep', music: 'caves', mapX: 614 + SEAM.w, mapY: 64 + SEAM.dy })
  .carve(10, 0, 5, 12).carve(4, 12, 60, 9).carve(40, 21, 8, 6).carve(18, 27, 48, 8)
  .plat(10, 18, 5).plat(10, 15, 5).plat(10, 12, 5).plat(10, 9, 5).plat(10, 6, 5).plat(10, 3, 5)
  .plat(40, 21, 8).plat(41, 24, 5).plat(41, 27, 5).plat(41, 30, 5).plat(41, 33, 5)
  .carve(28, 35, 7, 2).thorns(28, 36, 7).plat(30, 33, 3)
  .put('burrower', 26, 21).put('spore', 34, 21).put('burrower', 55, 21).put('spore', 52, 35).put('brute', 58, 35).put('gloomwing', 38, 30)
  .put('glyph', 63, 35, { id: 'crystal_nest', look: 'crystal' }).put('chest', 20, 35, { id: 'chest_deepmail', item: 'deepmail' })
  .put('chest', 61, 21, { id: 'chest_quake', item: 'tremorboots' }).put('lore', 7, 21, { id: 'lore_nest' })
  .zone('exit', 10, 0, 5, 1, { id: 'top', to: 'gallery', at: 'low', sx: 17, sy: 21 })
  .write();

// 15. The Maw — boss arena
new Room('maw', 36, 22, S, { title: 'The Maw', region: C, theme: 'maw', music: 'clearing', mapX: 659 + SEAM.w + GULLET.w, mapY: 35 + SEAM.dy + GULLET.dy })
  .carve(3, 2, 30, 16).carve(0, 13, 3, 5).carve(33, 13, 3, 5)
  .zone('gate', 2, 13, 1, 5, { id: 'gate_arena_maw_w', open: true }).zone('gate', 33, 13, 1, 5, { id: 'gate_arena_maw_e' })
  .put('devourer', 24, 18)
  .zone('exit', 0, 13, 1, 5, { id: 'west', to: 'gullet', at: 'east' })
  .zone('exit', 35, 13, 1, 5, { id: 'east', to: 'court', at: 'west' })
  .write();

const R = 'Forgotten Ruins';
// 16. Court of Echoes — timed gate
new Room('court', 104, 32, E, { title: 'Court of Echoes', region: R, theme: 'ruins', music: 'ruins', mapX: 698, mapY: 29 })
  .solid(0, 24, 104, 8).solid(0, 0, 3, 19).solid(16, 22, 3, 2).plat(22, 20, 6).solid(32, 19, 4, 5).plat(40, 17, 6)
  .carve(50, 24, 8, 4).thorns(50, 27, 8).plat(53, 22, 2).solid(62, 21, 11, 3).solid(80, 0, 10, 19)
  .put('lore', 8, 24, { id: 'lore_court' }).put('hint', 66, 21, { id: 'timed' })
  .put('knight', 28, 24).put('watcher', 44, 14).put('archer', 34, 19).put('watcher', 68, 14).put('knight', 96, 24)
  .put('glyph', 71, 21, { id: 'bell_court1', opens: 'door_court', time: 7 }).put('glyph', 92, 24, { id: 'bell_court2', opens: 'door_court', time: 7 })
  .zone('gate', 84, 19, 1, 5, { id: 'door_court' })
  .put('cache', 43, 17, { id: 'cache_court1', glint: 65 }).put('lore', 24, 20, { id: 'tablet_1' })
  .zone('exit', 0, 19, 1, 5, { id: 'west', to: 'maw', at: 'east' })
  .zone('exit', 103, 19, 1, 5, { id: 'east', to: 'weigh', at: 'west' })
  .write();

// 17. The Sunken Atrium — hub
new Room('atrium', 90, 34, S, { title: 'The Sunken Atrium', region: R, theme: 'ruins', music: 'ruins', mapX: 803 + WEIGH.w, mapY: 27 })
  .carve(0, 8, 90, 18).carve(40, 26, 4, 8).plat(40, 26, 4).plat(41, 29, 2)
  .solid(24, 23, 4, 3).plat(50, 23, 6).plat(58, 20, 6).plat(66, 18, 6).solid(76, 15, 14, 3)
  .put('shrine', 8, 26, { id: 'shrine_atrium' }).put('ilse', 14, 26).put('hint', 38, 26, { id: 'drop' }).put('lore', 74, 26, { id: 'lore_atrium' })
  .put('watcher', 32, 14).put('knight', 56, 26).put('watcher', 66, 12)
  .put('cache', 26, 23, { id: 'cache_atr1', glint: 50 })
  .zone('gate', 80, 18, 1, 8, { id: 'gate_sanctum' })
  .zone('exit', 0, 21, 1, 5, { id: 'west', to: 'weigh', at: 'east' })
  .zone('exit', 89, 21, 1, 5, { id: 'east', to: 'approach', at: 'west' })
  .zone('exit', 89, 10, 1, 5, { id: 'high', to: 'archive', at: 'west' })
  .zone('exit', 40, 33, 4, 1, { id: 'low', to: 'cistern', at: 'top', sx: 46, sy: 26 })
  .write();

// 18. The Archive — vertical climb between shelves
new Room('archive', 62, 44, S, { title: 'The Archive', region: R, theme: 'archive', music: 'ruins', mapX: 894 + WEIGH.w, mapY: 2 })
  .carve(0, 35, 3, 5).carve(3, 4, 56, 36)
  .plat(8, 37, 8).plat(18, 34, 7).plat(28, 31, 8).plat(40, 28, 8).plat(28, 25, 7).plat(16, 22, 8).plat(6, 19, 7).plat(16, 16, 7).plat(26, 13, 12).plat(44, 16, 8)
  .put('watcher', 24, 28).put('mourner', 34, 31).put('knight', 44, 40).put('watcher', 12, 14).put('archer', 20, 22)
  .put('glyph', 34, 13, { id: 'seal_archive', look: 'seal' }).put('lore', 48, 16, { id: 'tablet_2' })
  .put('chest', 55, 40, { id: 'chest_monocle', item: 'monocle' }).put('cache', 9, 19, { id: 'cache_arc1', glint: 60 })
  .zone('exit', 0, 35, 1, 5, { id: 'west', to: 'atrium', at: 'high' })
  .write();

// 19. The Cistern — bars that only a shadow passes
new Room('cistern', 70, 30, S, { title: 'The Cistern', region: R, theme: 'archive', music: 'ruins', mapX: 833 + WEIGH.w, mapY: 62 })
  .carve(12, 0, 4, 10).carve(12, 10, 54, 10).carve(2, 15, 10, 5)
  .plat(12, 17, 4).plat(12, 14, 4).plat(12, 11, 4).plat(12, 8, 4).plat(12, 5, 4).plat(12, 2, 4)
  .water(30, 20, 10, 2).plat(33, 17, 4).solid(46, 18, 5, 2)
  .zone('bars', 9, 15, 2, 5, { id: 'bars_cistern' }).put('chest', 5, 20, { id: 'chest_plate', item: 'keeperplate' }).put('hint', 14, 20, { id: 'bars' })
  .put('knight', 28, 20).put('shade', 44, 20).put('watcher', 54, 14).put('knight', 58, 20)
  .put('glyph', 63, 20, { id: 'seal_cistern', look: 'seal' }).put('lore', 48, 18, { id: 'tablet_3' })
  .zone('exit', 12, 0, 4, 1, { id: 'top', to: 'atrium', at: 'low', sx: 18, sy: 20 })
  .write();

// 20. The Sanctum — boss arena
new Room('sanctum', 36, 22, E, { title: 'The Sanctum', region: R, theme: 'sanctum', music: 'clearing', mapX: 960 + WEIGH.w + APPROACH.w, mapY: 35 + APPROACH.dy })
  .solid(0, 18, 36, 4).solid(0, 0, 3, 13).solid(33, 0, 3, 13)
  .zone('gate', 2, 13, 1, 5, { id: 'gate_arena_core_w', open: true }).zone('gate', 33, 13, 1, 5, { id: 'gate_arena_core_e' })
  .put('sentinel', 22, 18)
  .zone('exit', 0, 13, 1, 5, { id: 'west', to: 'approach', at: 'east' })
  .zone('exit', 35, 13, 1, 5, { id: 'east', to: 'causeway', at: 'west' })
  .write();

const G = 'Shadow Gate';
// 21. The Dim Causeway — islands and bridges that blink
new Room('causeway', 110, 34, E, { title: 'The Dim Causeway', region: G, theme: 'dusk', music: 'dusk', mapX: 1000, mapY: 31 })
  .solid(0, 33, 110, 1).thorns(0, 32, 110).solid(0, 0, 3, 17)
  .solid(0, 22, 18, 11).solid(26, 22, 10, 11).solid(44, 20, 14, 13).solid(68, 22, 12, 11).solid(90, 22, 20, 11)
  .zone('veil', 20, 21, 4, 1, { phase: 0 }).zone('veil', 38, 21, 4, 1, { phase: 1 }).zone('veil', 60, 20, 3, 1, { phase: 0 }).zone('veil', 64, 21, 3, 1, { phase: 1 }).zone('veil', 82, 21, 3, 1, { phase: 0 }).zone('veil', 86, 21, 3, 1, { phase: 1 })
  .plat(46, 17, 4).zone('veil', 52, 14, 4, 1, { phase: 0 }).plat(46, 11, 6)
  .put('hint', 15, 22, { id: 'veil' }).put('lore', 7, 22, { id: 'lore_causeway' })
  .put('stalker', 30, 22).put('stalker', 52, 20).put('voidmage', 74, 22).put('stalker', 98, 22).put('gloomwing', 62, 14)
  .put('glyph', 48, 11, { id: 'sigil_causeway', look: 'sigil' }).put('cache', 77, 22, { id: 'cache_cau1', glint: 80 })
  .zone('exit', 0, 17, 1, 5, { id: 'west', to: 'sanctum', at: 'east' })
  .zone('exit', 109, 17, 1, 5, { id: 'east', to: 'moorings', at: 'west' })
  .write();

// 22. The Threshold — last shrine before the gate
new Room('threshold', 84, 32, S, { title: 'The Threshold', region: G, theme: 'dusk', music: 'dusk', mapX: 1111 + MOORINGS.w, mapY: 29 + MOORINGS.dy })
  .carve(0, 8, 84, 16).solid(28, 22, 5, 2).plat(44, 21, 6).plat(52, 18, 6).plat(60, 16, 6).solid(70, 13, 14, 3)
  .put('shrine', 9, 24, { id: 'shrine_threshold' }).put('last', 18, 24).put('lore', 66, 24, { id: 'lore_threshold' })
  .put('stalker', 38, 24).put('voidmage', 54, 24).put('stalker', 62, 24)
  .put('chest', 30, 22, { id: 'chest_voidgrip', item: 'voidgrip' })
  .zone('gate', 74, 16, 1, 8, { id: 'gate_shadow' })
  .zone('exit', 0, 19, 1, 5, { id: 'west', to: 'moorings', at: 'east' })
  .zone('exit', 83, 19, 1, 5, { id: 'east', to: 'nave', at: 'west' })
  .zone('exit', 83, 8, 1, 5, { id: 'high', to: 'spire', at: 'west' })
  .write();

// 23. The Leaning Spire — climb through solid and blinking floors
new Room('spire', 40, 56, S, { title: 'The Leaning Spire', region: G, theme: 'dusk', music: 'dusk', mapX: 1196 + MOORINGS.w, mapY: -14 + MOORINGS.dy })
  .carve(0, 47, 3, 5).carve(3, 4, 34, 48)
  .plat(6, 49, 8).plat(16, 46, 6).zone('veil', 25, 43, 6, 1, { phase: 0 }).plat(28, 40, 8).plat(18, 37, 6).zone('veil', 8, 34, 6, 1, { phase: 1 }).plat(4, 31, 6).plat(14, 28, 7).zone('veil', 24, 25, 5, 1, { phase: 0 })
  .plat(28, 22, 8).plat(18, 19, 6).zone('veil', 8, 16, 6, 1, { phase: 1 }).plat(4, 13, 7).plat(15, 10, 12)
  .put('voidmage', 32, 40).put('gloomwing', 20, 30).put('shade', 18, 28).put('stalker', 32, 22).put('voidmage', 24, 10)
  .put('glyph', 20, 10, { id: 'sigil_spire', look: 'sigil' }).put('chest', 31, 52, { id: 'chest_vessel3', item: 'vessel' }).put('cache', 6, 31, { id: 'cache_spi1', glint: 90 }).put('lore', 6, 13, { id: 'lore_spire' })
  .zone('exit', 0, 47, 1, 5, { id: 'west', to: 'threshold', at: 'high' })
  .write();

// 24. The Shadow Gate — boss arena
new Room('gatehouse', 36, 22, E, { title: 'The Shadow Gate', region: G, theme: 'eclipse', music: 'clearing', mapX: 1240 + MOORINGS.w + NAVE.w, mapY: 35 + MOORINGS.dy + NAVE.dy })
  .solid(0, 18, 36, 4).solid(0, 0, 3, 13).solid(33, 0, 3, 13)
  .zone('gate', 2, 13, 1, 5, { id: 'gate_arena_dusk_w', open: true }).zone('gate', 33, 13, 1, 5, { id: 'gate_arena_dusk_e' })
  .put('warden', 24, 18)
  .zone('exit', 0, 13, 1, 5, { id: 'west', to: 'nave', at: 'east' })
  .zone('exit', 35, 13, 1, 5, { id: 'east', to: 'valley_a', at: 'west' })
  .write();
console.log('maps written');
