import type Phaser from 'phaser';
import { DEPTH, TILE } from '../../core/GameConfig';
import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import type { Foe, Hit, HitResult, World } from '../../core/World';
import type { Light } from '../../effects/Lighting';
import { audio } from '../../systems/audio/Audio';
import type { Mover } from '../../systems/physics/Grid';
import type { RoomObject } from '../../systems/world/Rooms';
import { overlap, rnd, type Rect } from '../../utils/math';
import { Fixture, Target, type Prop } from './Props';

/** Platform that travels between two places and waits at each. */
export class Lift implements Prop, Mover {
  x: number; y: number; w: number; py: number; private g; private t = 0; private x0: number; private y0: number; private dx: number; private dy: number; private run: number;
  constructor(private world: World, o: RoomObject) {
    this.w = o.w; this.x0 = this.x = o.x + o.w / 2; this.y0 = this.y = this.py = o.y; this.dx = Number(o.props.dx) * TILE; this.dy = Number(o.props.dy) * TILE; this.run = Math.max(1.6, Math.hypot(this.dx, this.dy) / 150); this.g = world.scene.add.graphics().setDepth(DEPTH.prop); world.grid.movers.push(this);
  }
  step(dt: number) {
    const W = 1.3, C = 2 * (this.run + W); this.t = (this.t + dt) % C; const p = this.t < W ? 0 : this.t < W + this.run ? (this.t - W) / this.run : this.t < 2 * W + this.run ? 1 : 1 - (this.t - 2 * W - this.run) / this.run, s = p * p * (3 - 2 * p); this.py = this.y; this.x = this.x0 + this.dx * s; this.y = this.y0 + this.dy * s;
    const { g, x, y, w } = this, l = x - w / 2; g.clear().lineStyle(2, 0xffe0a0, 0.12).lineBetween(this.x0, this.y0 + 8, this.x0 + this.dx, this.y0 + this.dy + 8).fillStyle(0x15151f, 1).fillRoundedRect(l, y, w, 18, 6).fillStyle(0x6a6878, 1).fillRoundedRect(l + 3, y + 2, w - 6, 7, 3).fillStyle(0xffd890, 0.95).fillRect(l + 8, y, w - 16, 2.5).fillStyle(0xffd890, 0.8).fillCircle(x, y + 12, 3.4).lineStyle(1.5, 0x3a3a4a, 1).strokeRoundedRect(l, y, w, 18, 6);
    this.world.light.flash(x, y + 8, 120, 0xffd890, 0.55);
  }
  destroy() { this.world.grid.movers.splice(this.world.grid.movers.indexOf(this), 1); this.g.destroy(); }
}

/** Points that rise from the ground on a beat. They tremble first. */
export class Spears implements Prop {
  x: number; y: number; private g; private hitT = 0; private up = 0; constructor(private w: World, private o: RoomObject, private dmg: number, private tint: number) { this.x = o.x + o.w / 2; this.y = o.y + o.h; this.g = w.scene.add.graphics().setDepth(DEPTH.prop); }
  step(dt: number) {
    const C = 2.8, t = (this.w.time + Number(this.o.props.phase) * (C / 2)) % C, on = t > 1.75, warn = t > 1.25 && !on, { x, y, w, h } = this.o, b = y + h; this.hitT -= dt; const was = this.up; this.up += ((on ? 1 : warn ? 0.16 : 0) - this.up) * Math.min(1, dt * (on ? 26 : 12)); if (on && was < 0.3 && this.up >= 0.3 && Math.abs(this.w.player.body.x - this.x) < 560) audio.play('spike', 0.35, 1.3);
    this.g.clear().fillStyle(0x08080e, 0.9).fillRect(x, b - 3, w, 5); const n = Math.round(w / 20); for (let i = 0; i < n; i++) { const sx = x + ((i + 0.5) / n) * w + (warn ? Math.sin(t * 90 + i) * 1.6 : 0), top = b - 6 - this.up * 58 - (i % 2) * 6 * this.up; this.g.fillStyle(0x6a6e80, 1).fillTriangle(sx - 6, b, sx + 6, b, sx, top).fillStyle(this.tint, on ? 0.95 : 0.4).fillTriangle(sx - 2.5, b - 12 * this.up, sx + 2.5, b - 12 * this.up, sx, top); }
    if (warn) this.w.light.flash(this.x, b, w, this.tint, 0.5); if (this.up > 0.6 && this.hitT <= 0 && overlap({ x: x + 6, y: b - 50, w: w - 12, h: 50 }, this.w.player.hurtRect())) { this.hitT = 0.6; this.w.player.takeBlow({ dmg: this.dmg, x: this.x, knock: 260, parryable: false }); }
  }
  destroy() { this.g.destroy(); }
}
/** Heavy blade on a chain. */
export class Blade implements Prop {
  private g; private t: number; private L: number; private last = 0; constructor(private w: World, readonly x: number, readonly y: number, o: RoomObject, private dmg: number) { this.L = Number(o.props.len) * TILE; this.t = Number(o.props.phase) * 2.1; this.g = w.scene.add.graphics().setDepth(DEPTH.prop + 1); }
  step(dt: number) {
    this.t += dt * 2.05; const a = Math.sin(this.t) * 0.92, bx = this.x + Math.sin(a) * this.L, by = this.y + Math.cos(a) * this.L, g = this.g, s = Math.sign(Math.cos(this.t)); if (s !== this.last) { this.last = s; if (Math.abs(this.w.player.body.x - this.x) < 520) audio.play('swingHeavy', 0.22, 0.6); }
    g.clear().lineStyle(5, 0x14141c, 1).lineBetween(this.x, this.y, bx, by).lineStyle(1.6, 0x8a8a9a, 0.8).lineBetween(this.x, this.y, bx, by).fillStyle(0x20202c, 1).fillCircle(this.x, this.y, 9); const u = { x: Math.cos(a), y: -Math.sin(a) }, v = { x: Math.sin(a), y: Math.cos(a) }, P = (i: number, j: number) => ({ x: bx + u.x * i + v.x * j, y: by + u.y * i + v.y * j }), poly = (p: { x: number; y: number }[], c: number) => g.fillStyle(c, 1).fillPoints(p as Phaser.Math.Vector2[], true);
    poly([P(-34, -10), P(-20, -20), P(20, -20), P(34, -10), P(26, 16), P(0, 28), P(-26, 16)], 0x3a3c4c); poly([P(-34, -6), P(-26, 16), P(0, 28), P(26, 16), P(34, -6), P(20, 12), P(0, 19), P(-20, 12)], 0xd8dcec); this.w.light.flash(bx, by, 110, 0xd8dcec, 0.5);
    const r: Rect = { x: bx - 26, y: by - 16, w: 52, h: 38 }; if (overlap(r, this.w.player.hurtRect())) this.w.player.takeBlow({ dmg: this.dmg, x: bx, knock: 420, parryable: false });
  }
  destroy() { this.g.destroy(); }
}

export const SIGNS = ['Sun', 'Moon', 'Star', 'Eye'];
const SIGN_TINT = [0xffc860, 0xa8c8ff, 0xffa0e0, 0x90ffc8];
/** Draws one of the four signs. */
function sign(g: Phaser.GameObjects.Graphics, k: number, x: number, y: number, r: number, a = 1) {
  const c = SIGN_TINT[k]; g.lineStyle(2.4, c, a); if (k === 0) { g.fillStyle(c, a).fillCircle(x, y, r * 0.5); for (let i = 0; i < 8; i++) { const q = (i / 8) * 6.283; g.lineBetween(x + Math.cos(q) * r * 0.7, y + Math.sin(q) * r * 0.7, x + Math.cos(q) * r, y + Math.sin(q) * r); } }
  else if (k === 1) { g.beginPath(); g.arc(x, y, r * 0.85, 0.7, 5.6); g.strokePath(); g.beginPath(); g.arc(x + r * 0.42, y, r * 0.62, 1.1, 5.2); g.strokePath(); }
  else if (k === 2) { const p = Array.from({ length: 10 }, (_, i) => { const q = -1.571 + (i / 10) * 6.283, d = i % 2 ? r * 0.42 : r; return { x: x + Math.cos(q) * d, y: y + Math.sin(q) * d }; }); g.fillStyle(c, a).fillPoints(p as Phaser.Math.Vector2[], true); }
  else { g.strokeEllipse(x, y, r * 2, r * 1.1); g.fillStyle(c, a).fillCircle(x, y, r * 0.32); }
}
/** One of a set struck in order. The scene keeps the tune. */
export class Chime extends Target {
  readonly solidTarget = true; readonly sym: number; on: boolean; private g; private L: Light; private ring = 0; private t = rnd(0, 6);
  constructor(w: World, x: number, y: number, o: RoomObject, private strike: (c: Chime) => void) { super(w, x, y, 50, 84); this.sym = Number(o.props.sym); this.on = run.has(String(o.props.opens)); this.g = w.scene.add.graphics().setDepth(DEPTH.prop); this.L = w.light.add({ x, y: y - 56, r: 220, color: SIGN_TINT[this.sym], a: 0.5, flicker: 0.05 }); }
  takeHit(h: Hit): HitResult { if (this.on || this.ring > 0.7) return 'immune'; this.ring = 1; this.w.fx.burst('spark', h.x, h.y, 8, SIGN_TINT[this.sym]); audio.play('bell', 0.5, [1, 1.25, 1.5, 1.8][this.sym]); this.strike(this); return 'hit'; }
  step(dt: number) { this.t += dt; this.ring = Math.max(0, this.ring - dt * 1.6); this.L.a = this.on ? 0.95 : 0.4 + this.ring * 0.5; }
  render() { const { x, y } = this.body, sw = Math.sin(this.t * 14) * 5 * this.ring, g = this.g; g.clear().fillStyle(0x1c1a26, 1).fillRect(x - 24, y - 92, 5, 92).fillRect(x + 19, y - 92, 5, 92).fillRoundedRect(x - 30, y - 98, 60, 9, 3).fillStyle(0x4a4658, 1).fillRect(x - 24, y - 92, 1.6, 92).fillStyle(0x2c2a3a, 1).fillCircle(x + sw, y - 54, 25).lineStyle(2, SIGN_TINT[this.sym], this.on ? 1 : 0.5).strokeCircle(x + sw, y - 54, 25).lineStyle(2, 0x4a4658, 1).lineBetween(x + sw * 0.2, y - 90, x + sw, y - 78); sign(g, this.sym, x + sw, y - 54, 15, this.on ? 1 : 0.7 + this.ring * 0.3); }
  destroy() { this.g.destroy(); this.w.light.remove(this.L); }
}
/** Carved slab that gives the order away. */
export class Mural extends Fixture {
  private g; readonly tune: number[]; constructor(w: World, x: number, y: number, o: RoomObject, private onUse: (tune: number[]) => void) { super(w, x, y, o); this.tune = [...String(o.props.tune)].map(Number); this.reach = 90; this.g = w.scene.add.graphics().setDepth(DEPTH.prop); this.objs.push(this.g); this.lamp(-60, 230, 0xffe0b0, 0.7); const W = 50 * this.tune.length + 16, g = this.g; g.fillStyle(0x14121c, 1).fillRoundedRect(x - W / 2 - 5, y - 112, W + 10, 112, 8).fillStyle(0x3a3648, 1).fillRoundedRect(x - W / 2, y - 107, W, 98, 6).lineStyle(1.6, 0xb8a890, 0.7).strokeRoundedRect(x - W / 2 + 5, y - 102, W - 10, 88, 4); this.tune.forEach((k, i) => { const sx = x + (i - (this.tune.length - 1) / 2) * 50; sign(g, k, sx, y - 64, 15); g.fillStyle(0xd8c8a8, 0.9); for (let j = 0; j <= i; j++) g.fillCircle(sx + (j - i / 2) * 7, y - 30, 2.2); }); }
  prompt() { return 'Study the carving'; } use() { audio.play('confirm', 0.6); this.onUse(this.tune); } step(dt: number) { this.t += dt; }
}
export class Key extends Fixture {
  private g; private L; private gone = false; constructor(w: World, x: number, y: number, o: RoomObject, private onTake: (id: string) => void) { super(w, x, y, o); this.g = w.scene.add.graphics().setDepth(DEPTH.glow); this.objs.push(this.g); this.L = this.lamp(-34, 230, 0xffd070, 0.85); }
  step(dt: number) { if (this.gone) return; this.t += dt; const y = this.y - 34 + Math.sin(this.t * 2.2) * 6, k = Math.cos(this.t * 1.6), g = this.g, x = this.x; g.clear().lineStyle(4, 0xffd070, 1).strokeEllipse(x, y - 10, 18 * Math.abs(k) + 4, 18).lineBetween(x, y - 1, x, y + 20).lineBetween(x, y + 19, x + 9 * k, y + 19).lineBetween(x, y + 12, x + 7 * k, y + 12); if (Math.random() < 0.12) this.w.fx.burst('ember', x + rnd(-12, 12), y, 1, 0xffd890); if (overlap(this.w.player.body.rect(), { x: x - 24, y: y - 30, w: 48, h: 64 })) { this.gone = true; g.clear(); this.L.a = 0; audio.play('relic', 0.7, 1.3); this.w.fx.ring(x, y, 160, 0xffd070, 500); this.onTake(this.id); } }
}
/** What a key fits. It stands where the gate stands. */
export class Lock extends Fixture {
  private done = false; constructor(w: World, x: number, y: number, o: RoomObject, private key: string, private onOpen: () => void) { super(w, x, y, o); this.reach = 84; this.done = run.has(this.id); }
  prompt() { return this.done ? null : run.has(this.key) ? 'Turn the key' : 'Locked'; }
  use() { if (this.done) return; if (!run.has(this.key)) { audio.play('block', 0.6, 0.7); bus.emit('toast', { text: 'It is locked', sub: 'The key is somewhere in this place' }); return; } this.done = true; audio.play('chest', 0.8); this.onOpen(); } step() { /* the gate draws itself */ }
}

/** Ground that closes behind you and sends what it has. */
export class Ambush implements Prop {
  x: number; y: number; private st: 'wait' | 'gap' | 'on' | 'done' = 'wait'; private t = 0; private wave = 0; private live: Foe[] = []; private waves: string[][]; private L: Light;
  constructor(private w: World, private o: RoomObject, private act: { shut(): void; spawn(kind: string, x: number, y: number, name: string): Foe; won(): void }) { this.x = o.x + o.w / 2; this.y = o.y + o.h; this.waves = String(o.props.waves).split(';').map((q) => q.split(',')); if (run.has(String(o.props.id))) this.st = 'done'; this.L = w.light.add({ x: this.x, y: this.y - 60, r: 420, color: 0xff5070, a: this.st === 'done' ? 0 : 0.35, flicker: 0.15 }); }
  get active() { return this.st === 'gap' || this.st === 'on'; }
  step(dt: number) {
    const b = this.w.player.body, o = this.o; this.t += dt;
    if (this.st === 'wait') { if (Math.random() < 0.12) this.w.fx.burst('ember', o.x + rnd(0, o.w), this.y - 4, 1, 0xff5070); if (this.w.player.alive && b.x > o.x + 26 && b.x < o.x + o.w - 26 && b.y > o.y && b.y < this.y + 4) { this.st = 'gap'; this.t = -0.5; this.act.shut(); audio.play('warn', 0.8, 0.7); this.w.fx.shake(7); } return; }
    if (this.st === 'gap' && this.t > 0.35) { this.st = 'on'; const ks = this.waves[this.wave]; this.live = ks.map((k, i) => { let x = o.x + o.w * ((i + 1) / (ks.length + 1)); if (Math.abs(x - b.x) < 110) x = b.x + (b.x < this.x ? 1 : -1) * 170; x = Math.min(o.x + o.w - 40, Math.max(o.x + 40, x)); this.w.fx.burst('soul', x, this.y - 40, 26, 0xff6080); this.w.fx.ring(x, this.y - 40, 130, 0xff6080, 500); return this.act.spawn(k, x, /gloomwing|watcher/.test(k) ? this.y - 150 : this.y, String(o.props.name ?? '')); }); audio.play('screech', 0.5, 0.8); return; }
    if (this.st === 'on' && this.live.every((f) => !f.alive)) { this.wave++; this.t = -0.4; if (this.wave < this.waves.length) this.st = 'gap'; else { this.st = 'done'; this.L.a = 0; this.act.won(); } }
  }
  destroy() { this.w.light.remove(this.L); }
}
