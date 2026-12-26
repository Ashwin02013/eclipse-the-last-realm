// Proves the red arrows tell the truth: finds a real way through every room with the hero's own physics,
// then asks whether walking it would ever have set the arrows off.
import { PlayerMotor } from '../src/entities/player/PlayerMotor';
import { ROOMS, makeGrid, exitSpawn } from '../src/systems/world/Rooms';
import { Cell } from '../src/systems/physics/Grid';
import { Steps } from '../src/systems/hints/Steps';
import { newRun, run } from '../src/core/RunState';
import { ride } from '../src/systems/physics/Draft';
import { overlap } from '../src/utils/math';
import { ENVS } from '../src/data/realm';
const DT = 1 / 60, HOLD = 6, only = process.argv[2] && new RegExp(`^(${process.argv[2]})`), AWAY = Number(process.argv[3] ?? 7);
type N = { m: PlayerMotor; p: N | null };
const clone = (m: PlayerMotor) => { const n = Object.assign(new PlayerMotor(0, 0), m); n.body = Object.assign(Object.create(Object.getPrototypeOf(m.body)), m.body); n.events = []; return n; };
let routes = 0, lost: string[] = [], wrong: string[] = [];
for (const r of Object.values(ROOMS)) {
  if (only && !only.test(r.id)) continue; const early = ['glade', 'brook', 'rootway', 'burrow', 'canopy', 'stand', 'clearing'].includes(r.id), wall = !early; run.data.abilities.wall = wall;
  const grid = makeGrid(r), env = ENVS.find((e) => r.id.startsWith(`${e.id}_`))?.phys, drafts = r.objects.filter((o) => o.type === 'draft'), zones = r.objects.filter((o) => o.type === 'vent'), doors = r.objects.filter((o) => o.type === 'portal');
  for (const o of r.objects) if (o.type === 'crumble' || o.type === 'veil') for (let x = o.x / 48; x < (o.x + o.w) / 48; x++) grid.set(x, o.y / 48, Cell.OneWay);
  const goals = r.objects.filter((o) => ['exit', 'brazier', 'lantern', 'glyph', 'ember', 'keeper', 'key', 'chime'].includes(o.type)), Q = wall ? 40 : 24, V = wall ? 450 : 300, AB = { double: true, wall, breath: false };
  for (const from of r.objects.filter((o) => o.type === 'exit')) {
    const s = exitSpawn(r, String(from.props.id)); if (grid.solidPx(s.x, s.y - 20)) continue; const got = new Map<object, N>(), seen = new Set<string>(); let q: N[] = [{ m: new PlayerMotor(s.x, s.y - 1), p: null }]; Object.assign(q[0].m.env, { ice: env?.ice ?? 0, wind: env?.wind ?? 0, grav: env?.grav ?? 1 });
    while (q.length && got.size < goals.length) { const next: N[] = [];
      for (const c of q) for (const x of [-1, 0, 1]) for (const act of [0, 1, 2, 3]) { if (act === 2 && !x) continue; const n = clone(c.m); let dead = false; const node: N = { m: n, p: c };
        for (let i = 0; i < HOLD && !dead; i++) { n.step(grid, { x, y: act === 3 ? 1 : wall && x ? -1 : 0, jumpPressed: (act === 1 || act === 3) && !i, jumpHeld: act === 1 || n.jumping, dodgePressed: act === 2 && !i }, AB, DT); const b = n.body; for (const d of drafts) ride(n, d, act === 3, DT); for (const v of zones) if (Math.abs(b.x - v.x) < 38 && b.y > v.y - 330 && b.y < v.y + 6) { b.vy = Math.max(-760, b.vy - 6400 * DT); b.grounded = false; n.jumping = false; n.usedDouble = n.usedDash = false; } if (grid.atPx(b.x, b.y - 10) === Cell.Thorns) dead = true; const box = b.rect(); for (const t of goals) if (!got.has(t) && overlap(box, t.w ? t : { x: t.x - 24, y: t.y - 48, w: 48, h: 48 })) got.set(t, node); }
        if (dead) continue; for (const d of doors) if (n.body.grounded && Math.abs(n.body.x - d.x) < 40 && Math.abs(n.body.y - d.y) < 60) { const k = Number(d.props.id), to = doors.find((o) => Number(o.props.id) === (k % 2 ? k + 1 : k - 1))!, key = `door${k}`; if (!seen.has(key)) { seen.add(key); const m2 = clone(n); m2.body.x = to.x; m2.body.y = to.y; next.push({ m: m2, p: node }); } }
        const b = n.body, k = `${Math.round(b.x / Q)},${Math.round(b.y / Q)},${b.grounded ? 'g' : Math.round(b.vy / V)},${Math.round(b.vx / 330)},${+n.usedDouble}${+n.usedDash}${n.dodge[0]}${n.wall}`; if (!seen.has(k)) { seen.add(k); next.push(node); } }
      q = next; }
    for (const [t, node] of got) { if (t === from) continue; const o = t as typeof from, name = `${r.id}: ${from.props.id} to ${o.props.id ?? o.type}`, st = new Steps(r, r.cells, o); routes++; const path: PlayerMotor[] = []; for (let c: N | null = node; c; c = c.p) path.unshift(c.m);
      let best = Infinity, bad = 0, seenAny = false; for (const m of path) { if (!m.body.grounded) continue; const n = st.left(m.body.x, m.body.y); if (n === null) continue; seenAny = true; best = Math.min(best, n); bad = Math.max(bad, n - best); } if (!seenAny) lost.push(name); else if (bad >= AWAY) wrong.push(`${name} (${bad})`); }
  }
}
console.log(`${routes} real routes walked. No road found: ${lost.length} ${lost.slice(0, 25).join('; ')}\nArrows would misfire: ${wrong.length} ${wrong.slice(0, 40).join('; ')}`); process.exit(wrong.length ? 1 : 0); void newRun;
