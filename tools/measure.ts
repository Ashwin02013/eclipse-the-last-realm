// Measures every area with the real player physics: the fastest possible run along the road the story requires,
// and what stands on it. A floor, not a play time: nobody fights, reads, explores or gets lost.
import { PlayerMotor } from '../src/entities/player/PlayerMotor';
import { ROOMS, makeGrid, exitSpawn, type RoomObject } from '../src/systems/world/Rooms';
import { Cell } from '../src/systems/physics/Grid';
import { overlap } from '../src/utils/math';
import { ENVS } from '../src/data/realm';
import { ENEMIES } from '../src/data/enemies';

const DT = 1 / 60, HOLD = 6;
const clone = (m: PlayerMotor) => { const n = Object.assign(new PlayerMotor(0, 0), m); n.body = Object.assign(Object.create(Object.getPrototypeOf(m.body)), m.body); n.events = []; return n; };
const name = (o: RoomObject) => String(o.props.id ?? o.props.who ?? o.type), memo = new Map<string, number>();
/** Fewest seconds from one object to another inside a room. */
export function leg(room: string, from: string, to: string, wall: boolean): number {
  const key = `${room}|${from}|${to}|${wall}`; if (memo.has(key)) return memo.get(key)!; const r = ROOMS[room], grid = makeGrid(r), at = r.objects.find((o) => name(o) === from), s = at && at.type !== 'exit' ? at : exitSpawn(r, from), t = r.objects.find((o) => name(o) === to)!, env = ENVS.find((e) => room.startsWith(`${e.id}_`))?.phys, doors = r.objects.filter((o) => o.type === 'portal');
  for (const o of r.objects) { if (o.type === 'crumble' || o.type === 'veil') for (let x = o.x / 48; x < (o.x + o.w) / 48; x++) grid.set(x, o.y / 48, Cell.OneWay); if (o.type === 'lift') for (let y = Math.min(0, Number(o.props.dy ?? 0)); y <= Math.max(0, Number(o.props.dy ?? 0)); y++) for (let x = Math.min(0, Number(o.props.dx ?? 0)); x < Math.max(0, Number(o.props.dx ?? 0)) + o.w / 48; x++) if (grid.at(o.x / 48 + x, o.y / 48 + y) === Cell.Empty) grid.set(o.x / 48 + x, o.y / 48 + y, Cell.OneWay); }
  const box = t.w ? t : { x: t.x - 30, y: t.y - 60, w: 60, h: 60 }, seen = new Set<string>(), Q = wall ? 40 : 24, V = wall ? 450 : 300; let q = [new PlayerMotor(s.x, s.y - 1)]; Object.assign(q[0].env, { ice: env?.ice ?? 0, wind: env?.wind ?? 0, grav: env?.grav ?? 1 }); let n = 0, out = NaN;
  outer: while (q.length) { n++; const next: PlayerMotor[] = []; for (const m of q) for (const x of [-1, 0, 1]) for (const act of [0, 1, 2, 3]) { if (act === 2 && !x) continue; const c = clone(m); let dead = false;
    for (let i = 0; i < HOLD && !dead; i++) { c.step(grid, { x, y: act === 3 ? 1 : wall && x ? -1 : 0, jumpPressed: (act === 1 || act === 3) && !i, jumpHeld: act === 1 || c.jumping, dodgePressed: act === 2 && !i }, { double: true, wall, breath: false }, DT); const b = c.body; for (const v of r.objects) if (v.type === 'vent' && Math.abs(b.x - v.x) < 38 && b.y > v.y - 330 && b.y < v.y + 6) { b.vy = Math.max(-760, b.vy - 6400 * DT); b.grounded = false; c.usedDouble = c.usedDash = false; } if (grid.atPx(b.x, b.y - 10) === Cell.Thorns) dead = true; else if (overlap(b.rect(), box)) { out = n * HOLD * DT; break outer; } }
    if (dead) continue; for (const d of doors) if (c.body.grounded && Math.abs(c.body.x - d.x) < 40 && Math.abs(c.body.y - d.y) < 60 && !seen.has(`d${d.props.id}`)) { seen.add(`d${d.props.id}`); const k = Number(d.props.id), z = doors.find((o) => Number(o.props.id) === (k % 2 ? k + 1 : k - 1))!, m2 = clone(c); m2.body.x = z.x; m2.body.y = z.y; next.push(m2); }
    const b = c.body, k = `${Math.round(b.x / Q)},${Math.round(b.y / Q)},${b.grounded ? 'g' : Math.round(b.vy / V)},${Math.round(b.vx / 330)},${+c.usedDouble}${+c.usedDash}${c.dodge[0]}${c.wall}`; if (!seen.has(k)) { seen.add(k); next.push(c); } } q = next; }
  memo.set(key, out); return out;
}
/** Doors to take from one room to the next. */
function route(a: string, b: string, block: Set<string>): RoomObject[] { const seen = new Set([a]); let q: [string, RoomObject[]][] = [[a, []]]; while (q.length) { const nx: typeof q = []; for (const [r, p] of q) { if (r === b) return p; for (const o of ROOMS[r].objects) if (o.type === 'exit' && !seen.has(String(o.props.to)) && !block.has(String(o.props.to))) { seen.add(String(o.props.to)); nx.push([String(o.props.to), [...p, o]]); } } q = nx; } throw new Error(`no way ${a} ${b}`); }
/** What a room asks for before its own doors open, in the order it stands on the road. */
const chores = (room: string) => ROOMS[room].objects.filter((o) => o.props.main).sort((a, b) => Number(a.props.main) - Number(b.props.main)).map(name);
type Stop = [room: string, id: string];
const HAND: [string, string, string, Stop[]][] = [
  ['Whispering Woods', 'glade', 'start', [['glade', 'ember'], ['glade', 'brazier_glade'], ['burrow', 'brazier_burrow'], ['canopy', 'brazier_canopy'], ['clearing', 'east']]],
  ['Fallen Village', 'lane', 'west', [['lane', 'lantern_lane'], ['cellars', 'lantern_cellars'], ['roofs', 'lantern_roofs'], ['chapel', 'east']]],
  ['Ancient Caves', 'throat', 'west', [['gallery', 'crystal_gallery'], ['nest', 'crystal_nest'], ['maw', 'east']]],
  ['Forgotten Ruins', 'court', 'west', [['archive', 'seal_archive'], ['cistern', 'seal_cistern'], ['sanctum', 'east']]],
  ['Shadow Gate', 'causeway', 'west', [['causeway', 'sigil_causeway'], ['spire', 'sigil_spire'], ['gatehouse', 'east']]],
];
const all = [...HAND, ...ENVS.map((e): (typeof HAND)[number] => [e.name, `${e.id}_a`, 'west', [[`${e.id}_a`, `${e.id}_g1`], [`${e.id}_c`, `${e.id}_g2`], [`${e.id}_d`, e.id === 'realm' ? 'keeper' : 'east']]])], only = process.argv[2] && new RegExp(process.argv[2]);
let T = 0, F = 0, R = 0; console.log('area | rooms | tiles wide | fastest road s | foes placed | chests, urns, motes | works | shrines');
for (const [area, r0, from0, stops] of all) {
  if (only && !only.test(area)) continue; const rooms = Object.values(ROOMS).filter((r) => r.region === area), wall = area !== 'Whispering Woods'; let room = r0, from = from0, t = 0; const done = new Set<string>(), parts: string[] = [];
  const go = (to: string) => { if (from === to) return; const s = leg(room, from, to, wall); if (Number.isNaN(s)) parts.push(`NO WAY ${room} ${from}>${to}`); t += s; from = to; }, work = () => { if (done.has(room)) return; done.add(room); for (const id of chores(room)) go(id); };
  for (const [R2, id] of stops) { const block = new Set<string>(); for (const e of route(room, R2, block)) { work(); go(String(e.props.id)); room = String(e.props.to); from = String(e.props.at); } if (id === 'east' || id === 'keeper') work(); go(id); }
  const O = rooms.flatMap((r) => r.objects), foes = O.filter((o) => ENEMIES[o.type.split('+')[0]] && o.type !== 'keeper'), n = (...k: string[]) => O.filter((o) => k.includes(o.type)).length;
  T += t; F += foes.length; R += rooms.length; console.log([area, rooms.length, rooms.reduce((a, r) => a + r.w, 0), t.toFixed(0), foes.length, n('chest', 'cache', 'mote'), n('glyph', 'brazier', 'lantern', 'chime', 'key', 'wall', 'floor', 'bars', 'ambush', 'elite'), n('shrine')].join(' | '), parts.join('; '));
}
console.log(`total | ${R} | | ${T.toFixed(0)} | ${F}`);
