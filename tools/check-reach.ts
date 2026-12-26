// Proves every room can be completed: searches real player physics from each entrance and
// lists which exits, pickups and braziers are reachable with a given set of abilities.
import { PlayerMotor } from '../src/entities/player/PlayerMotor';
import { ROOMS, makeGrid, exitSpawn } from '../src/systems/world/Rooms';
import { Cell } from '../src/systems/physics/Grid';
import { ride } from '../src/systems/physics/Draft';
import { overlap } from '../src/utils/math';
import { ENVS } from '../src/data/realm';

/** TAP=1 plays like a thumb on glass: every jump is a tenth of a second long. */
const TAP = !!process.env.TAP;
const DT = 1 / 60, HOLD = 6;
const clone = (m: PlayerMotor) => { const n = Object.assign(new PlayerMotor(0, 0), m); n.body = Object.assign(Object.create(Object.getPrototypeOf(m.body)), m.body); n.events = []; return n; };
type Case = [room: string, from: string, ab: { double: boolean; wall: boolean }, openGates: boolean, must: string[], mustNot: string[]];
// The second leap is there from the start; HIGH=1 checks the stronger one, to be sure nothing can be skipped with it.
const breath = !!process.env.HIGH, N = { double: true, wall: false, breath }, D = N, A = { double: true, wall: true, breath };
const only = process.argv[2] && new RegExp(`^(${process.argv[2]})`);
const cases: Case[] = ([
  ['glade', 'start', N, false, ['ember', 'brazier_glade', 'mote_glade'], ['east', 'cliff']],
  ['glade', 'start', N, true, ['east'], ['cliff']],
  ['glade', 'east', D, true, ['mote_glade'], ['cliff']],
  ['glade', 'east', A, true, ['cliff', 'mote_glade'], []],
  ['rootway', 'west', N, false, ['low', 'high', 'shrine_rootway', 'lore_gate', 'cache_root1', 'cache_root2'], ['east']],
  ['rootway', 'low', N, false, ['west', 'shrine_rootway'], []],
  ['rootway', 'low', D, false, ['west', 'high'], ['east']],
  ['rootway', 'high', D, true, ['west', 'east', 'low'], []],
  ['burrow', 'west', N, false, ['shrine_burrow', 'orb_double', 'west'], ['chest_greatsword']],
  ['burrow', 'orb_double', D, true, ['brazier_burrow', 'mote_burrow', 'west', 'chest_greatsword'], []],
  ['canopy', 'west', D, false, ['brazier_canopy', 'chest_bow', 'mote_canopy', 'cache_can1', 'cache_can2', 'west'], []],
  ['clearing', 'west', D, false, ['west'], ['east']],
  ['clearing', 'west', D, true, ['east', 'west'], []],
  ['moonwell', 'east', A, true, ['chest_vessel', 'chest_charm', 'lore_moonwell', 'east'], []],
  ['lane', 'west', A, false, ['east', 'lantern_lane', 'name_1', 'cache_lane1', 'cache_lane2', 'lore_lane'], []],
  ['square', 'west', A, false, ['shrine_square', 'high', 'well'], ['east', 'chest_clapper']],
  ['square', 'high', A, true, ['west', 'east', 'chest_clapper', 'well'], []],
  ['square', 'chest_clapper', D, true, ['west'], []],
  ['cellars', 'top', A, false, ['top', 'lantern_cellars', 'name_2', 'chest_pallcoat', 'cache_cel1'], ['chest_staff']],
  ['cellars', 'lantern_cellars', A, true, ['top', 'chest_staff', 'lore_cellars'], []],
  ['roofs', 'west', A, false, ['lantern_roofs', 'chest_spear', 'chest_gravewalkers', 'name_3', 'name_4', 'cache_roof1', 'west'], []],
  ['chapel', 'west', A, true, ['west', 'east'], []],
  ['throat', 'west', A, true, ['east', 'chest_deephelm', 'chest_vessel2', 'cache_thr1', 'lore_throat'], []], ['throat', 'east', A, true, ['west'], []],
  ['gallery', 'west', A, false, ['shrine_gallery', 'low', 'chest_echo', 'lore_gallery', 'cache_gal1'], ['east']], ['gallery', 'low', A, true, ['west', 'east'], []],
  ['nest', 'top', A, true, ['crystal_nest', 'chest_deepmail', 'chest_quake', 'lore_nest', 'top'], []], ['nest', 'crystal_nest', A, true, ['top'], []], ['maw', 'west', A, true, ['west', 'east'], []],
  ['court', 'west', A, true, ['east', 'tablet_1', 'cache_court1', 'bell_court1'], []], ['court', 'west', A, false, ['bell_court1'], ['east']], ['court', 'east', A, false, ['bell_court2'], ['west']],
  ['atrium', 'west', A, false, ['shrine_atrium', 'high', 'low', 'lore_atrium'], ['east']], ['atrium', 'high', A, true, ['west', 'east'], []],
  ['archive', 'west', A, true, ['seal_archive', 'tablet_2', 'chest_monocle', 'cache_arc1', 'west'], []], ['cistern', 'top', A, true, ['seal_cistern', 'tablet_3', 'top'], []], ['cistern', 'seal_cistern', A, true, ['top'], []], ['sanctum', 'west', A, true, ['west', 'east'], []],
  ['causeway', 'west', A, true, ['east', 'sigil_causeway', 'cache_cau1'], []], ['causeway', 'east', A, true, ['west'], []], ['threshold', 'west', A, false, ['shrine_threshold', 'high', 'chest_voidgrip'], ['east']], ['threshold', 'high', A, true, ['west', 'east'], []],
  ['spire', 'west', A, true, ['sigil_spire', 'chest_vessel3', 'lore_spire', 'west'], []], ['gatehouse', 'west', A, true, ['west', 'east'], []],
] as Case[]).filter((c) => !only || only.test(c[0]));
// Chapters 2 to 5: from every way in, everything placed in the room must be reachable.
const KINDS = ['exit', 'cache', 'chest', 'shrine', 'lore', 'glyph', 'folk', 'keeper'];
for (const e of ENVS) for (const s of 'abcd') { const id = `${e.id}_${s}`, r = ROOMS[id]; if (only && !only.test(id)) continue; const all = r.objects.filter((o) => KINDS.includes(o.type)).map((o) => String(o.props.id ?? o.props.who ?? o.type)); for (const x of r.objects.filter((o) => o.type === 'exit')) cases.push([id, String(x.props.id), A, true, all, []]); }
let bad = 0;
for (const [room, from, ab, open, must, mustNot] of cases) {
  const r = ROOMS[room], grid = makeGrid(r);
  if (!open) for (const o of r.objects) if ((o.type === 'gate' && !o.props.open) || o.type === 'wall' || o.type === 'floor')
    for (let y = o.y / 48; y < (o.y + o.h) / 48; y++) for (let x = o.x / 48; x < (o.x + o.w) / 48; x++) grid.set(x, y, Cell.Solid);
  const at = r.objects.find((o) => o.props.id === from || o.type === from);
  const s = at && at.type !== 'exit' ? at : exitSpawn(r, from);
  const targets = r.objects.filter((o) => ['exit', 'mote', 'cache', 'chest', 'orb', 'brazier', 'shrine', 'lore', 'lantern', 'glyph', 'ember', 'folk', 'keeper'].includes(o.type));
  const env = ENVS.find((e) => room.startsWith(`${e.id}_`))?.phys, drafts = r.objects.filter((o) => o.type === 'draft'), zones = r.objects.filter((o) => o.type === 'vent'), caps = env || room.includes('_') ? r.objects.filter((o) => o.type === 'cap') : [], doors = r.objects.filter((o) => o.type === 'portal');
  if (room.includes('_') && !/_[ef]$/.test(room)) for (const o of r.objects) if (o.type === 'lift') { const dx = Number(o.props.dx), dy = Number(o.props.dy); for (let y = Math.min(0, dy); y <= Math.max(0, dy); y++) for (let x = 0; x < o.w / 48 + dx; x++) if (grid.at(o.x / 48 + x, o.y / 48 + y) === Cell.Empty) grid.set(o.x / 48 + x, o.y / 48 + y, Cell.OneWay); }
  if (TAP || room.includes('_')) for (const o of r.objects) if (o.type === 'crumble' || o.type === 'veil') for (let x = o.x / 48; x < (o.x + o.w) / 48; x++) grid.set(x, o.y / 48, Cell.OneWay);
  // Wall climbing multiplies the states, so those searches use a coarser net.
  const Q = ab.wall ? 40 : 24, V = ab.wall ? 450 : 300;
  const seen = new Set<string>(), got = new Set<string>();
  let q = [new PlayerMotor(s.x, s.y - 1)]; Object.assign(q[0].env, { ice: env?.ice ?? 0, wind: env?.wind ?? 0, grav: env?.grav ?? 1 });
  if (grid.solidPx(s.x, s.y - 20)) { console.log(`FAIL ${room} from ${from}: starts inside rock`); bad++; continue; }
  while (q.length && (mustNot.length || must.some((t) => !got.has(t)))) {
    const next: PlayerMotor[] = [];
    for (const m of q) for (const x of [-1, 0, 1]) for (const act of [0, 1, 2, 3]) {
      if (act === 2 && x === 0) continue;
      const n = clone(m); let dead = false;
      const press = act === 1 || act === 3, up = press && (n.body.grounded || n.coyote > 0 || !n.usedDouble || n.wall !== 0) ? HOLD : 0;
      for (let i = 0; i < HOLD && !dead; i++) {
        n.step(grid, { x, y: act === 3 ? 1 : ab.wall && x ? -1 : 0, jumpPressed: (act === 1 || act === 3) && i === 0, jumpHeld: TAP ? i < up : act === 1 || n.jumping, dodgePressed: act === 2 && i === 0 }, ab, DT);
        const b = n.body; for (const d of drafts) ride(n, d, act === 3, DT); for (const v of zones) if (Math.abs(b.x - v.x) < 38 && b.y > v.y - 330 && b.y < v.y + 6) { b.vy = Math.max(-760, b.vy - 6400 * DT); b.grounded = false; n.jumping = false; n.usedDouble = n.usedDash = false; }
        if (grid.atPx(b.x, b.y - 10) === Cell.Thorns) dead = true;
        const box = b.rect();
        for (const t of targets) { const id = String(t.props.id ?? t.props.who ?? t.type); if (!got.has(id) && overlap(box, t.w ? t : { x: t.x - 24, y: t.y - 48, w: 48, h: 48 })) got.add(id); }
      }
      if (dead) continue;
      for (const d of doors) if (n.body.grounded && Math.abs(n.body.x - d.x) < 40 && Math.abs(n.body.y - d.y) < 60) { const k = Number(d.props.id), to = doors.find((o) => Number(o.props.id) === (k % 2 ? k + 1 : k - 1))!, key = `door${k}`; if (!seen.has(key)) { seen.add(key); const m2 = clone(n); m2.body.x = to.x; m2.body.y = to.y; next.push(m2); } }
      const b = n.body, k = `${Math.round(b.x / Q)},${Math.round(b.y / Q)},${b.grounded ? 'g' : Math.round(b.vy / V)},${Math.round(b.vx / 330)},${+n.usedDouble}${+n.usedDash}${n.dodge[0]}${n.wall}`;
      if (!seen.has(k)) { seen.add(k); next.push(n); }
    }
    q = next;
  }
  if (process.env.DBG) { const cells = new Set([...seen].map((k) => { const [x, y] = k.split(',').map(Number); return Math.floor(x / 2) + ',' + Math.floor(y / 2); })); for (let y = 0; y < r.h; y++) console.log(Array.from({ length: r.w }, (_, x) => cells.has(x + ',' + y) ? '*' : '.#=^~'[grid.at(x, y)]).join('')); }
  const miss = must.filter((t) => !got.has(t)), extra = mustNot.filter((t) => got.has(t));
  if (miss.length || extra.length) bad++;
  if (miss.length || extra.length || !room.includes('_')) console.log(`${miss.length || extra.length ? 'FAIL' : ' ok '} ${room} from ${from} (${ab.double ? 'double ' : ''}${ab.wall ? 'wall ' : ''}${open ? 'open' : 'closed'})`, miss.length ? `UNREACHABLE: ${miss}` : '', extra.length ? `TOO EARLY: ${extra}` : '', `[${seen.size} states]`);
}
console.log(`${cases.length} routes checked, ${bad} failed`);
process.exit(bad ? 1 : 0);
