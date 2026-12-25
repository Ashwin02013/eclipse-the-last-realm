// Proves the rooms with their own puzzles: from the way in, everything a door asks for can be reached while it is shut,
// the way out cannot be reached early, and nothing in the room is out of reach. Then again from the far side.
import { PlayerMotor } from '../src/entities/player/PlayerMotor';
import { ROOMS, makeGrid, exitSpawn, type RoomObject } from '../src/systems/world/Rooms';
import { Cell, type Grid } from '../src/systems/physics/Grid';
import { overlap } from '../src/utils/math';
import { ENVS } from '../src/data/realm';
const DT = 1 / 60, HOLD = 6, name = (o: RoomObject) => String(o.props.id ?? o.props.who ?? o.type), high = !!process.env.HIGH, TAP = !!process.env.TAP;
const clone = (m: PlayerMotor) => { const n = Object.assign(new PlayerMotor(0, 0), m); n.body = Object.assign(Object.create(Object.getPrototypeOf(m.body)), m.body); n.events = []; return n; };
const T = ['exit', 'cache', 'chest', 'shrine', 'lore', 'glyph', 'brazier', 'key', 'chime', 'mural', 'ambush'];
const only = process.argv[2] && new RegExp(process.argv[2]); let bad = 0, n = 0;
function search(id: string, from: string, shut: Set<string>, wall: boolean, all: boolean) {
  const r = ROOMS[id], grid: Grid = makeGrid(r), s = exitSpawn(r, from), env = ENVS.find((e) => id.startsWith(`${e.id}_`))?.phys, vents = r.objects.filter((o) => o.type === 'vent'), caps = r.objects.filter((o) => o.type === 'cap'), fill = (o: RoomObject, c: Cell) => { for (let y = o.y / 48; y < (o.y + o.h) / 48; y++) for (let x = o.x / 48; x < (o.x + o.w) / 48; x++) grid.set(x, y, c); };
  for (const o of r.objects) { if (o.type === 'gate' && shut.has(name(o))) fill(o, Cell.Solid); if (o.type === 'crumble' || o.type === 'veil') fill({ ...o, h: 48 }, Cell.OneWay); if (o.type === 'lift') { const dx = Number(o.props.dx), dy = Number(o.props.dy); for (let y = 0; y <= dy; y++) for (let x = 0; x < o.w / 48 + dx; x++) if (grid.at(o.x / 48 + x, o.y / 48 + y) === Cell.Empty) grid.set(o.x / 48 + x, o.y / 48 + y, Cell.OneWay); } }
  const goals = r.objects.filter((o) => T.includes(o.type)), got = new Set<string>(), seen = new Set<string>(), Q = wall ? 40 : 24, V = wall ? 450 : 300; let q = [new PlayerMotor(s.x, s.y - 1)]; Object.assign(q[0].env, { ice: env?.ice ?? 0, wind: env?.wind ?? 0, grav: env?.grav ?? 1 }); if (grid.solidPx(s.x, s.y - 20)) throw new Error('starts in rock');
  while (q.length && (!all || got.size < goals.length)) { const next: PlayerMotor[] = []; for (const m of q) for (const x of [-1, 0, 1]) for (const act of [0, 1, 2, 3]) { if (act === 2 && !x) continue; const c = clone(m); let dead = false;
    const up = (act === 1 || act === 3) && (c.body.grounded || c.coyote > 0 || !c.usedDouble || c.wall !== 0) ? HOLD : 0;
    for (let i = 0; i < HOLD && !dead; i++) { c.step(grid, { x, y: act === 3 ? 1 : wall && x ? -1 : 0, jumpPressed: (act === 1 || act === 3) && !i, jumpHeld: TAP ? i < up : act === 1 || c.jumping, dodgePressed: act === 2 && !i }, { double: true, wall, breath: high }, DT); const b = c.body; for (const v of vents) if (Math.abs(b.x - v.x) < 38 && b.y > v.y - 330 && b.y < v.y + 6) { b.vy = Math.max(-760, b.vy - 6400 * DT); b.grounded = false; c.jumping = false; c.usedDouble = c.usedDash = false; } for (const v of caps) if (b.vy > 60 && Math.abs(b.x - v.x) < 38 && b.y > v.y - 36 && b.y < v.y + 4) { const k = clone(c); k.body.y = v.y - 36; k.body.vy = -1250; k.usedDouble = k.usedDash = false; next.push(k); }
      if (grid.atPx(b.x, b.y - 10) === Cell.Thorns) dead = true; const box = b.rect(); for (const t of goals) if (!got.has(name(t)) && overlap(box, t.w ? t : { x: t.x - 24, y: t.y - 48, w: 48, h: 48 })) got.add(name(t)); }
    if (dead) continue; const b = c.body, k = `${Math.round(b.x / Q)},${Math.round(b.y / Q)},${b.grounded ? 'g' : Math.round(b.vy / V)},${Math.round(b.vx / 330)},${+c.usedDouble}${+c.usedDash}${c.dodge[0]}${c.wall}`; if (!seen.has(k)) { seen.add(k); next.push(c); } } q = next; }
  if (process.env.DBG) { const cells = new Set([...seen].map((k) => { const [x, y] = k.split(',').map(Number); return `${Math.floor((x * Q) / 48)},${Math.floor((y * Q) / 48)}`; })); for (let y = 0; y < r.h; y++) console.log(Array.from({ length: r.w }, (_, x) => cells.has(`${x},${y}`) ? '*' : '.#=^~'[grid.at(x, y)]).join('')); }
  return got;
}
for (const r of Object.values(ROOMS)) {
  const door = `${r.id}_door`, wing = r.objects.some((o) => o.type === 'ambush' || o.props.main); if (!wing || (only && !only.test(r.id))) continue; n++;
  const wall = !['brook', 'stand'].includes(r.id), out: string[] = [], goals = r.objects.filter((o) => T.includes(o.type)).map(name), shut = new Set(r.objects.filter((o) => o.type === 'gate' && !o.props.open).map(name)); let got = new Set<string>();
  for (let step = 0; step < 6; step++) {
    const g = search(r.id, 'west', shut, wall, false); got = new Set([...got, ...g]); let moved = false; const open = (id: string) => { if (shut.delete(id)) moved = true; };
    for (const o of r.objects) { if (o.props.time && got.has(name(o))) open(String(o.props.opens)); if (o.props.lid && got.has(name(o))) open(String(o.props.lid)); }
    const want = r.objects.filter((o) => o.props.opens === door); if (want.length && want.every((o) => got.has(name(o)))) open(door); if (shut.has(door) && got.has('east')) out.push('CAN SKIP THE DOOR'); if (!moved) break;
  }
  if (shut.size) out.push(`never opened: ${[...shut]}`); const miss = goals.filter((g) => !got.has(g)); if (miss.length) out.push(`out of reach: ${miss}`);
  const back = search(r.id, 'east', new Set(), wall, true), lost = goals.filter((g) => !back.has(g)); if (lost.length) out.push(`from the east: ${lost}`);
  if (out.length) { bad++; console.log('FAIL', r.id, out.join(' | ')); } else console.log(' ok ', r.id);
}
console.log(`${n} rooms, ${bad} failed`); process.exit(bad ? 1 : 0);
