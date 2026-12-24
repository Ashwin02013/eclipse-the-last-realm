import Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import { run } from '../../core/RunState';
import { objective } from '../../ui/MapView';
import { Cell, type Grid } from '../physics/Grid';
import { ROOMS, type RoomDef, type RoomObject } from '../world/Rooms';
import { Steps } from './Steps';

/** Blocks walked away from the best spot so far before the arrows speak, and walked back before they rest. */
const AWAY = 7, BACK = 3;

const same = (o: RoomObject, g: { type: string; id: string }) => o.type === g.type && (!g.id || o.props.id === g.id);
/** How many rooms lie between two, without passing through a third. */
function rooms(from: string, to: string, not: string): number { const seen = new Set([not, from]); let q = [from]; for (let n = 0; q.length; n++) { if (q.includes(to)) return n; q = q.flatMap((id) => ROOMS[id].objects.filter((o) => o.type === 'exit').map((o) => String(o.props.to))).filter((id) => ROOMS[id] && !seen.has(id) && !!seen.add(id)); } return 99; }

/** Red arrows that turn a player round who is walking away from the next goal. */
export class Trail {
  private g: Phaser.GameObjects.Graphics; private steps: Steps | null = null; private key = ''; private best = 1e9; private worst = 0; private wait = 0; private a = 0; private k = 0; private t = 0; private angle: number | null = null;
  on = false;
  constructor(scene: Phaser.Scene, private room: RoomDef, private grid: Grid) { this.g = scene.add.graphics().setDepth(DEPTH.text); }
  /** Finds the road again when the goal changes or a gate opens. */
  private plan(px: number, py: number) {
    const goal = objective(); let shut = 0; for (let i = 0; i < this.grid.cells.length; i++) if (this.grid.cells[i] === Cell.Solid && this.room.cells[i] !== Cell.Solid) shut = (shut * 31 + i) | 0;
    const key = goal ? `${goal.room}.${goal.type}.${goal.id}.${shut}.${run.data.abilities.wall}` : ''; if (key === this.key) return; this.key = key; this.steps = null; this.on = false; this.best = 1e9; if (!goal) return;
    const here = goal.room === this.room.id, marks = here ? this.room.objects.filter((o) => same(o, goal)).slice(0, 1) : this.room.objects.filter((o) => o.type === 'exit').map((o) => [o, rooms(String(o.props.to), goal.room, this.room.id)] as const).filter(([, n]) => n < 99).sort((p, q) => p[1] - q[1]).map(([o]) => o);
    // Ways that are open now come first. Failing that, the gate that has yet to open is the way.
    for (const cells of [this.grid.cells, this.room.cells]) for (const o of marks) { const s = new Steps(this.room, cells, o); if (s.left(px, py) !== null) { this.steps = s; return; } }
  }
  /** Called while the player is free to walk. */
  step(dt: number, px: number, py: number, ground: boolean, quiet: boolean) {
    if (quiet) { this.on = false; this.best = 1e9; return; } if (!ground) return; this.wait -= dt; if (this.wait > 0) return; this.wait = 0.12; if ((this.t += 0.12) > 1 || !this.key) { this.t = 0; this.plan(px, py); }
    const n = this.steps?.left(px, py) ?? null; if (n === null) return; if (n < this.best) this.best = n;
    if (!this.on) { if (n >= this.best + AWAY) { this.on = true; this.worst = n; } } else { this.worst = Math.max(this.worst, n); if (n <= this.worst - BACK) { this.on = false; this.best = n; } }
    if (this.on) this.angle = this.steps!.way(px, py) ?? this.angle;
  }
  draw(dt: number, x: number, y: number) {
    const g = this.g; g.clear(); this.a += ((this.on && this.angle !== null ? 1 : 0) - this.a) * Math.min(1, dt * 9); if (this.a < 0.02 || this.angle === null) return; this.k += dt * 1.5; const c = Math.cos(this.angle), s = Math.sin(this.angle), cy = y - 46;
    for (let i = 0; i < 3; i++) {
      const wave = (this.k - i * 0.22) % 1, r = 78 + i * 34 + Math.sin(this.k * Math.PI * 2) * 5, al = this.a * (0.5 + 0.5 * Math.max(0, Math.sin(wave * Math.PI))), z = 17 + i * 3, P = (u: number, v: number) => new Phaser.Math.Vector2(x + c * (r + u) - s * v, cy + s * (r + u) + c * v), pts = [P(-z * 0.5, -z), P(z * 0.15, -z), P(z, 0), P(z * 0.15, z), P(-z * 0.5, z), P(z * 0.35, 0)];
      g.lineStyle(7, 0x1a0406, al * 0.85).strokePoints(pts, true, true).fillStyle(0xff3030, al).fillPoints(pts, true, true).lineStyle(1.5, 0xffb0a0, al * 0.8).strokePoints(pts, true, true);
    }
  }
  /** For tests: steps left and the way, whether or not the arrows are showing. */
  look(px: number, py: number) { this.key = ''; this.plan(px, py); return { left: this.steps?.left(px, py) ?? null, way: this.steps?.way(px, py) ?? null }; }
}
