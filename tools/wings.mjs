// Shared by both map scripts. Lays a room out from a line of segments, and builds the larger
// rooms added in 1.3.0, which stack two or three such lines on top of each other.
//   d5   sealed door, opened by everything in the room that points at it    n5   the same door, opened by a key
//   j5   door on a timer, opened by @tbell                                  a18  ground that shuts and sends waves (fights)
//   x6   spears that come up on a beat                                      y6   a swinging blade
//   m12  pit crossed by a moving platform                                   q8   cracked floor with a hollow under it
//   @lever @bowl @key @c0..@c3 (chimes: sun, moon, star, eye) @mural @tbell @shrine2
import { Room, E, S } from './room.mjs';

export const rand = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
export const width = (spec) => spec.split(/\s+/).filter((t) => t && !'@^'.includes(t[0])).reduce((n, t) => n + (t[0] === 'u' ? Number(t.split('.')[1]) : parseInt(t.replace(/^[a-z]/, ''), 10)), 0);

export function lay(r, spec, G, e, cave, x0 = 0, cx0 = null) {
  let x = x0, put = 0, cx = 0, top = G, ledge = null, veil = 0;
  for (const t of spec.trim().split(/\s+/)) {
    if (t[0] === '@' || t[0] === '^') {
      const [kind, id = ''] = t.slice(1).split(':'), [bx, py] = t[0] === '^' && ledge ? ledge : [cx, top], px = cx0 && t[0] === '@' ? bx + [0, -2, 2][put++ % 3] : bx;
      if (cx0 && special(r, cx0, kind, id, px, py, x, G)) continue;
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
    cx = x + Math.floor(N / 2); top = G; ledge = null; put = 0; const pit = () => { r.carve(x, G, N, 3); r.thorns(x, G + 2, N); };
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
    if (cx0) works(r, cx0, k, x, N, cx, G);
    x += N;
  }
  return x;
}
/** First row, looking up from below the ground line, with open air above it. */
export function floorAt(r, x) { let y = r.shaftTop; while (r.c[(y - 1) * r.w + x] === S) y--; return y; }
/** Uneven roof so a cave never reads as a corridor. */
export function roof(r, G, high, seed) { const q = rand(seed); for (let x = 3; x < r.w - 6;) { const w = 3 + Math.floor(q() * 7), d = Math.floor(q() * 4); if (d) r.solid(x, G - high, Math.min(w, r.w - 4 - x), d); x += w + 1 + Math.floor(q() * 5); } }


/** Pieces that belong to the room's own puzzle. */
function special(r, c, kind, id, px, py, x, G) {
  const n = () => (c.main = (c.main ?? 0) + 1), door = `${c.id}_door`;
  if (kind === 'lever') r.put('glyph', px, py, { id: `${c.id}_lever${n()}`, look: 'lever', opens: door, main: c.main, ...(id === 'lid' ? { lid: `${c.id}_lid` } : {}) });
  else if (kind === 'bowl') r.put('brazier', px, py, { id: `${c.id}_bowl${n()}`, opens: door, main: c.main, ...(id === 'lid' ? { lid: `${c.id}_lid` } : {}) });
  else if (kind === 'key') r.put('key', px, py, { id: `${c.id}_key`, opens: door, main: n() });
  else if (/^c[0-3]$/.test(kind)) r.put('chime', px, py, { id: `${c.id}_${kind}`, sym: Number(kind[1]), tune: c.tune, opens: door, main: 10 + c.tune.indexOf(kind[1]) });
  else if (kind === 'mural') r.put('mural', px, py, { id: `${c.id}_mural`, tune: c.tune });
  else if (kind === 'tbell') r.put('glyph', px, py, { id: `${c.id}_tbell${r.objs.length}`, opens: `${c.id}_tdoor`, time: c.time ?? 7 });
  else if (kind === 'shrine2') r.put('shrine', px, py, { id: `shrine_${c.id}` });
  else if (kind === 'lore') r.put('lore', px, py, { id: `lore_${c.id}` });
  else if (kind === 'cache') r.put('cache', px, py, { id: `cache_${c.id}_${x}_${G}`, glint: c.glint });
  else if (kind === 'lamp') r.put('lamp', px, py, { id: `lamp_${c.id}_${x}_${G}` });
  else return false;
  return true;
}
function works(r, c, k, x, N, cx, G) {
  const wall = (q) => r.solid(q, c.top, 1, G - 5 - c.top);
  if (k === 'd' || k === 'n' || k === 'j') { r.solid(cx - 1, c.top, 3, G - 5 - c.top); r.zone('gate', cx, G - 5, 1, 5, k === 'j' ? { id: `${c.id}_tdoor` } : { id: `${c.id}_door`, ...(k === 'n' ? { key: `${c.id}_key` } : {}) }); }
  if (k === 'x') r.zone('spears', x + 1, G - 1, N - 2, 1, { phase: (c.beat = (c.beat ?? 0) + 1) % 2 });
  if (k === 'y') r.put('blade', cx, G - 11, { len: 9, phase: (c.swing = (c.swing ?? 0) + 1) % 3 });
  if (k === 'm') { r.carve(x, G, N, 3); r.thorns(x, G + 2, N); r.zone('lift', x, G - 1, 3, 1, { dx: N - 3, dy: 0 }); }
  if (k === 'q') { r.zone('floor', cx - 1, G, 2, 1, { id: `floor_${c.id}` }).carve(cx - 1, G, 2, 1).carve(cx - 3, G + 1, 7, 3).put('chest', cx + 2, G + 4, { id: `chest_${c.id}`, item: c.gift }); }
  if (k === 'a') { const i = (c.fight = (c.fight ?? 0) + 1), f = c.fights[i - 1], id = `${c.id}_ring${i}`; wall(x); wall(x + N - 1); r.zone('gate', x, G - 5, 1, 5, { id: `gate_arena_${id}_l`, open: true }).zone('gate', x + N - 1, G - 5, 1, 5, { id: `gate_arena_${id}_r`, open: true }).zone('ambush', x + 2, G - 5, N - 4, 5, { id, waves: f.waves.join(';'), name: f.name ?? '', title: f.title ?? '', main: 5 + i }); }
}

const LH = 17, M = 10, POCKET = 9;
/**
 * A room of one to three lines. Lines are written in the order they are walked, except in a hub, where they are top, middle, bottom.
 * road: one line. down / up: the road folds back on itself. hub: the way out is on the middle line and is opened from the other two.
 */
export function wing(id, o, props, prev, next) {
  const { shape, lanes } = o, seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 99991, n = lanes.length, hub = shape === 'hub', rows = shape === 'up' ? [...lanes].reverse() : lanes, inner = Math.max(...lanes.map(width)), L = o.secret ? POCKET : 0, MR = hub ? 22 : M, W = L + M + inner + MR, H = n * LH + 10, G = (i) => 14 + i * LH;
  const c = { id, tune: o.tune, fights: o.fights ?? [], gift: o.gift ?? 'hoard', glint: o.glint ?? 40, time: o.time }, r = new Room(id, W, H, S, props), first = hub ? 1 : shape === 'up' ? n - 1 : 0, last = hub ? 1 : shape === 'up' ? 0 : n - 1;
  rows.forEach((_, i) => { r.carve(L + 3, G(i) - 12, (hub && i !== 1 ? L + M + inner + 11 : W - 3) - L - 3, 12); roof(r, G(i), 12, seed + i * 13); });
  // Way through the slab between two lines. Boughs all the way, or a platform that travels.
  const join = (i, x, lift) => { const g = G(i), low = G(i + 1); r.carve(x, g, 6, 5).carve(x, low - 12, 6, 4).plat(x, g, 6); if (lift) { r.carve(x + 2, g, 3, 1); r.zone('lift', x + 2, g, 3, 1, { dx: 0, dy: LH - 1 }); } else for (let y = low - 3, k = 0; y > g; y -= 3, k++) r.plat(x + (k % 2 ? 3 : 0), y, 3); };
  if (hub) {
    join(0, L + 4, o.lift === 1); join(1, L + 4, o.lift === 2); const R = L + M + inner;
    r.carve(R + 6, G(0), 3, 5).carve(R + 6, G(1) - 12, 3, 4); // drop back down beside the door
    r.carve(R + 1, G(1) + 1, 3, 4).carve(R + 1, G(2) - 12, 3, 4); for (let y = G(2) - 3; y > G(1) + 1; y -= 3) r.plat(R + 1, y, 3); r.zone('gate', R + 1, G(1), 3, 1, { id: `${id}_lid` });
    r.solid(R + 12, G(1) - 12, 3, 7).zone('gate', R + 13, G(1) - 5, 1, 5, { id: `${id}_door` });
  } else for (let i = 0; i < n - 1; i++) { const step = shape === 'up' ? n - 2 - i : i; join(i, step % 2 ? L + 4 : W - M + 1, o.lift === step + 1); }
  const order = rows.map((_, i) => i); if (shape === 'up') order.reverse();
  order.forEach((i) => { const spec = rows[i]; c.top = G(i) - 12; lay(r, spec, G(i), id, true, L + M, c); });
  r.carve(0, G(first) - 5, L + 3, 5).zone('exit', 0, G(first) - 5, 1, 5, { id: 'west', to: prev[0], at: prev[1] });
  const east = !hub && n === 2; r.carve(east ? 0 : W - 3, G(last) - 5, 3 + (east ? L : 0), 5).zone('exit', east ? 0 : W - 1, G(last) - 5, 1, 5, { id: 'east', to: next[0], at: next[1] });
  if (o.secret) { const i = hub ? 2 : shape === 'up' ? 0 : n - 1, g = G(i); r.carve(2, g - 4, 7, 4).carve(9, g - 4, 3, 4).zone('wall', 9, g - 4, 3, 4, { id: `wall_${id}` }).put('chest', 4, g, { id: `chest_${id}`, item: c.gift }).put('cache', 7, g, { id: `cache_${id}_pocket`, glint: c.glint }); }
  return { room: r, W, H, west: G(first), east: G(last) };
}
