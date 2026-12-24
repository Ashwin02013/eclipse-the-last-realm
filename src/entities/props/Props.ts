import type Phaser from 'phaser';
import { DEPTH, TILE } from '../../core/GameConfig';
import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import type { Foe, Hit, HitResult, World } from '../../core/World';
import type { Light } from '../../effects/Lighting';
import { audio } from '../../systems/audio/Audio';
import { Body } from '../../systems/physics/Body';
import { Cell } from '../../systems/physics/Grid';
import type { RoomObject } from '../../systems/world/Rooms';
import { blob, curve, linear, paint, poly } from '../../utils/canvas';
import { clamp, overlap, rnd, seeded, type Rect } from '../../utils/math';
import { Humanoid, idlePose, pose } from '../Humanoid';
import { WREN_LOOK } from '../looks';

/** Anything placed in a room that is not a fighter. */
export interface Prop { step(dt: number): void; destroy(): void; x: number; y: number; reach?: number; prompt?(): string | null; use?(): void }

export function makePropTextures(s: Phaser.Scene) {
  paint(s, 'pr_shrine', 120, 150, (g) => { g.translate(60, 146); g.fillStyle = linear(g, -140, 0, [[0, '#6d7f86'], [1, '#232e36']]); poly(g, [-44, 4, -36, -12, 36, -12, 44, 4]); g.fill(); poly(g, [-28, -12, -24, -26, 24, -26, 28, -12]); g.fill(); curve(g, [-12, -26, -15, -60, -30, -92, -26, -122, 0, -138, 26, -122, 30, -92, 15, -60, 12, -26]); g.fill(); g.globalCompositeOperation = 'destination-out'; blob(g, 0, -98, 17, 23); g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#b8ccd0'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -98, 19, 25, 0, -2.6, 0.4); g.stroke(); g.fillStyle = '#5f9a6c'; for (let i = 0; i < 9; i++) blob(g, -36 + i * 9, -12 + (i % 2) * 3, 7, 3.4); }, 2);
  paint(s, 'pr_brazier', 80, 90, (g) => { g.translate(40, 86); g.fillStyle = linear(g, -70, 0, [[0, '#6a6258'], [1, '#211e22']]); poly(g, [-18, 4, -7, -8, -5, -44, 5, -44, 7, -8, 18, 4]); g.fill(); g.beginPath(); g.moveTo(-28, -62); g.quadraticCurveTo(-20, -38, 0, -38); g.quadraticCurveTo(20, -38, 28, -62); g.fill(); g.fillStyle = '#8f8474'; g.fillRect(-31, -66, 62, 5); g.strokeStyle = '#c0a878'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-14, -52); g.lineTo(0, -44); g.lineTo(14, -52); g.stroke(); }, 2);
  paint(s, 'pr_chest', 70, 50, (g) => { g.translate(35, 47); g.fillStyle = linear(g, -40, 0, [[0, '#7a5c3c'], [1, '#33241c']]); g.fillRect(-26, -20, 52, 22); g.beginPath(); g.moveTo(-28, -20); g.quadraticCurveTo(-26, -40, 0, -40); g.quadraticCurveTo(26, -40, 28, -20); g.fill(); g.fillStyle = '#c8a45c'; g.fillRect(-28, -22, 56, 3); g.fillRect(-19, -37, 4, 39); g.fillRect(15, -37, 4, 39); blob(g, 0, -18, 5, 6); }, 2);
  paint(s, 'pr_chest_open', 70, 50, (g) => { g.translate(35, 47); g.fillStyle = '#33241c'; g.fillRect(-26, -20, 52, 22); g.fillStyle = '#5a422e'; g.beginPath(); g.moveTo(-28, -22); g.lineTo(-24, -44); g.lineTo(24, -44); g.lineTo(28, -22); g.fill(); g.fillStyle = '#120c0c'; g.fillRect(-24, -24, 48, 6); g.fillStyle = '#8a7040'; g.fillRect(-19, -20, 4, 22); g.fillRect(15, -20, 4, 22); }, 2);
  paint(s, 'pr_urn', 40, 46, (g) => { g.translate(20, 44); g.fillStyle = linear(g, -40, 0, [[0, '#8a9a94'], [1, '#2f3c42']]); curve(g, [-7, 2, -15, -12, -13, -26, -6, -31, 6, -31, 13, -26, 15, -12, 7, 2]); g.fill(); g.fillRect(-8, -38, 16, 4); g.strokeStyle = '#ffd890'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-10, -22); g.lineTo(-3, -16); g.lineTo(3, -22); g.lineTo(10, -16); g.stroke(); }, 2);
  paint(s, 'pr_stone', 64, 84, (g) => { g.translate(32, 82); g.fillStyle = linear(g, -78, 0, [[0, '#74858a'], [1, '#27333a']]); curve(g, [-22, 3, -20, -40, -17, -68, 0, -78, 17, -66, 21, -38, 23, 3]); g.fill(); g.strokeStyle = '#ffd890'; g.globalAlpha = 0.85; g.lineWidth = 1.8; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-10, -58 + i * 12); g.lineTo(-10 + 12 + (i % 2) * 8, -58 + i * 12); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#5f9a6c'; for (let i = 0; i < 6; i++) blob(g, -18 + i * 7, -2, 7, 4); }, 2);
  paint(s, 'glint', 14, 14, (g) => { g.fillStyle = '#ffdf96'; poly(g, [7, 0, 11, 7, 7, 14, 3, 7]); g.fill(); g.fillStyle = '#fff8e0'; poly(g, [7, 1, 8, 7, 7, 10, 4, 7]); g.fill(); }, 2);
  paint(s, 'tuft0', 40, 34, (g) => { for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? '#fff' : '#b8c8b8'; g.lineWidth = 2; g.beginPath(); g.moveTo(20 + (i - 3) * 2, 34); g.quadraticCurveTo(20 + (i - 3) * 4, 18, 20 + (i - 3) * 6.4, 6 + Math.abs(i - 3) * 4); g.stroke(); } }, 2);
  paint(s, 'tuft1', 50, 40, (g) => { g.strokeStyle = '#d8e8d8'; g.fillStyle = '#d8e8d8'; for (const a of [-0.9, -0.3, 0.35, 0.9]) { g.lineWidth = 1.8; const ex = 25 + Math.sin(a) * 26, ey = 38 - Math.cos(a) * 30; g.beginPath(); g.moveTo(25, 40); g.quadraticCurveTo(25 + Math.sin(a) * 6, 22, ex, ey); g.stroke(); for (let t = 0.3; t < 1; t += 0.14) blob(g, 25 + (ex - 25) * t, 40 + (ey - 40) * t, 5.4 * (1.1 - t), 1.7, a); } }, 2);
  paint(s, 'tuft2', 30, 46, (g) => { g.strokeStyle = '#c8d8c8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(15, 46); g.quadraticCurveTo(12, 24, 18, 9); g.stroke(); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) blob(g, 18 + Math.cos(i * 1.256) * 4.6, 9 + Math.sin(i * 1.256) * 4.6, 3, 2, i * 1.256); }, 2);
}

/** Interactive fixture with a sprite, a light and an optional prompt. */
export abstract class Fixture implements Prop {
  t = rnd(0, 5); objs: Phaser.GameObjects.GameObject[] = []; lights: Light[] = []; reach = 62; id: string;
  constructor(protected w: World, readonly x: number, readonly y: number, o: RoomObject) { this.id = String(o.props.id ?? ''); }
  protected img(tex: string, ox = 0, oy = 0, depth: number = DEPTH.prop, scale = 0.5) { const i = this.w.scene.add.image(this.x + ox, this.y + oy, tex).setOrigin(0.5, 1).setScale(scale).setDepth(depth); this.objs.push(i); return i; }
  protected glow(oy: number, scale: number, tint: number, a = 0.8) { const i = this.w.scene.add.image(this.x, this.y + oy, 'glow').setScale(scale).setTint(tint).setAlpha(a).setBlendMode('ADD').setDepth(DEPTH.glow); this.objs.push(i); return i; }
  protected lamp(oy: number, r: number, color: number, a: number, flicker = 0.1) { const l = this.w.light.add({ x: this.x, y: this.y + oy, r, color, a, flicker }); this.lights.push(l); return l; }
  abstract step(dt: number): void;
  destroy() { this.objs.forEach((o) => o.destroy()); this.lights.forEach((l) => this.w.light.remove(l)); }
}
export class Shrine extends Fixture {
  private flame; private lit; private L; constructor(w: World, x: number, y: number, o: RoomObject, private onUse: (s: Shrine) => void) { super(w, x, y, o); this.lit = run.has(this.id); this.img('pr_shrine', 0, 4); this.flame = this.glow(-96, 0.9, 0xffb860); this.L = this.lamp(-96, 420, 0xffc080, 0.9); }
  prompt() { return this.lit ? 'Rest' : 'Kindle the shrine'; } use() { if (!this.lit) { this.lit = true; run.set(this.id); this.w.fx.ring(this.x, this.y - 96, 300, 0xffc070, 800); this.w.fx.burst('soul', this.x, this.y - 96, 40, 0xffc070); } audio.play('shrine'); this.onUse(this); }
  step(dt: number) { this.t += dt; const k = this.lit ? 1 : 0.22; this.flame.setAlpha(k * (0.8 + 0.2 * Math.sin(this.t * 6))).setScale(0.85 + 0.08 * Math.sin(this.t * 9)); this.L.a = 0.9 * k; if (this.lit && Math.random() < 0.1) this.w.fx.burst('ember', this.x + rnd(-8, 8), this.y - 96, 1, 0xffb050); }
}
export class LoreStone extends Fixture { private g; constructor(w: World, x: number, y: number, o: RoomObject, private onUse: (id: string) => void) { super(w, x, y, o); this.img('pr_stone', 0, 4); this.g = this.glow(-44, 0.7, 0xffd890, 0.3); this.lamp(-44, 150, 0xffd890, 0.5); } prompt() { return 'Read'; } use() { audio.play('confirm', 0.6); this.onUse(this.id); } step(dt: number) { this.t += dt; this.g.setAlpha((run.has(this.id) ? 0.12 : 0.34) + 0.08 * Math.sin(this.t * 2)); } }
export class Chest extends Fixture {
  private im; private g; private open; constructor(w: World, x: number, y: number, private o: RoomObject, private onGain: (item: string) => void) { super(w, x, y, o); this.open = run.has(this.id); this.im = this.img(this.open ? 'pr_chest_open' : 'pr_chest', 0, 2); this.g = this.glow(-22, 0.8, 0xffd080, this.open ? 0 : 0.4); this.lamp(-20, 170, 0xffd080, this.open ? 0.2 : 0.6); }
  prompt() { return this.open ? null : 'Open'; } use() { if (this.open) return; this.open = true; run.set(this.id); audio.play('chest'); this.im.setTexture('pr_chest_open'); this.w.fx.burst('soul', this.x, this.y - 24, 30, 0xffd080); this.w.fx.ring(this.x, this.y - 24, 160, 0xffd080, 500); this.g.setAlpha(0); this.onGain(String(this.o.props.item)); }
  step(dt: number) { this.t += dt; if (!this.open) this.g.setAlpha(0.35 + 0.15 * Math.sin(this.t * 3)); }
}
/** Floating ability orb or the First Ember. */
export class Orb extends Fixture {
  private g; private core; private taken = false; private L; constructor(w: World, x: number, y: number, o: RoomObject, private color: number, private label: string, private onGain: (id: string) => void) { super(w, x, y, o); this.g = this.glow(-46, 1.5, color); this.core = this.glow(-46, 0.4, 0xffffff, 1); this.L = this.lamp(-46, 380, color, 0.95); }
  prompt() { return this.taken ? null : this.label; } use() { if (this.taken) return; this.taken = true; const { fx } = this.w; audio.play('relic'); fx.flash(this.color, 0.5, 900); fx.ring(this.x, this.y - 46, 360, this.color, 900); fx.burst('soul', this.x, this.y - 46, 60, this.color); this.g.setVisible(false); this.core.setVisible(false); this.L.a = 0; this.onGain(this.id); }
  step(dt: number) { this.t += dt; const y = this.y - 46 + Math.sin(this.t * 1.8) * 7; this.g.setY(y).setScale(1.5 + 0.12 * Math.sin(this.t * 4)); this.core.setY(y); if (!this.taken && Math.random() < 0.25) this.w.fx.burst('ember', this.x + rnd(-16, 16), y + rnd(-10, 16), 1, this.color); }
}
export class Mote extends Fixture {
  private g; private h; private dead = false; constructor(w: World, x: number, y: number, o: RoomObject) { super(w, x, y, o); this.g = this.glow(0, 0.5, 0xffe08a, 1); this.h = this.glow(0, 1.2, 0xffb84a, 0.4); this.lamp(-20, 200, 0xffd070, 0.8); }
  step(dt: number) { this.t += dt; if (this.dead) return; const x = this.x + Math.sin(this.t * 1.3) * 16, y = this.y - 22 + Math.sin(this.t * 2.1) * 9; this.g.setPosition(x, y); this.h.setPosition(x, y); if (overlap(this.w.player.body.rect(), { x: x - 20, y: y - 20, w: 40, h: 40 })) { this.dead = true; run.set(this.id); audio.play('relic', 0.6, 1.4); this.w.fx.burst('soul', x, y, 30, 0xffe08a); this.w.fx.ring(x, y, 140, 0xffe08a, 500); this.destroy(); bus.emit('mote:found', { id: this.id }); } }
}
export class Wren extends Fixture {
  private rig; constructor(w: World, x: number, y: number, o: RoomObject, private onUse: () => void) { super(w, x, y, o); this.rig = new Humanoid(w.scene, WREN_LOOK, 'wr', 'wp_lantern', DEPTH.npc); this.lamp(-44, 320, 0xffb860, 0.8, 0.12); this.reach = 78; }
  prompt() { return 'Speak with Wren'; } use() { this.onUse(); }
  step(dt: number) { this.t += dt; const dx = this.w.player.body.x - this.x, f = Math.abs(dx) < 260 ? (dx > 0 ? 1 : -1) : 1; this.rig.toward(idlePose(this.t, pose({ t: 3, h: Math.abs(dx) < 200 ? 0 : 10, af: 62, ef: 32, w: -94 + Math.sin(this.t * 1.7) * 7, ab: 6, eb: 20, lf: 5, lb: -5, kf: 2, kb: 2 })), 8, dt); this.rig.apply(this.x, this.y + 1, f, 10, dt); this.lights[0].x = this.rig.hand.x; }
  destroy() { super.destroy(); this.rig.destroy(); }
}

/** Things the player can strike: they share the enemy interface so every weapon and spell reaches them. */
export abstract class Target implements Foe {
  body: Body; alive = true; constructor(protected w: World, x: number, y: number, bw: number, bh: number) { this.body = new Body(x, y, bw, bh); }
  hurtRects(): Rect[] { return this.alive ? [this.body.rect()] : []; } abstract takeHit(h: Hit): HitResult; onParried() {} ignite() {} step(_dt: number) {} render(_dt: number) {} abstract destroy(): void;
}
export class Brazier extends Target {
  readonly solidTarget = true; private im; private fl: Phaser.GameObjects.Image[] = []; private L; private t = 0; lit: boolean;
  constructor(w: World, x: number, y: number, readonly id: string) { super(w, x, y, 56, 74); const s = w.scene; this.lit = run.has(id); this.im = s.add.image(x, y + 4, 'pr_brazier').setOrigin(0.5, 1).setScale(0.5).setDepth(DEPTH.prop); for (let i = 0; i < 3; i++) this.fl.push(s.add.image(x, y - 74, 'glow').setBlendMode('ADD').setDepth(DEPTH.glow).setTint([0xff7a2a, 0xffb050, 0xfff0c0][i])); this.L = w.light.add({ x, y: y - 76, r: 480, color: 0xffa850, a: 0, flicker: 0.18 }); }
  takeHit(h: Hit): HitResult { if (this.lit || h.kind !== 'flame') { if (h.kind === 'melee') this.w.fx.burst('spark', h.x, h.y, 5, 0xd8c8a0); if (!this.lit) this.w.futile('brazier'); return 'immune'; } this.lit = true; run.set(this.id); audio.play('brazier'); const { fx } = this.w; fx.ring(this.body.x, this.body.y - 76, 420, 0xffb050, 900); fx.burst('ember', this.body.x, this.body.y - 76, 60, 0xffa040); fx.flash(0xffb050, 0.25, 600); fx.shake(5); bus.emit('brazier:lit', { id: this.id }); return 'hit'; }
  step(dt: number) { this.t += dt; this.L.a = this.lit ? 1 : 0; if (this.lit && Math.random() < 0.3) this.w.fx.burst('ember', this.body.x + rnd(-16, 16), this.body.y - 78, 1, 0xffa040); }
  render() { this.fl.forEach((f, i) => f.setVisible(this.lit).setPosition(this.body.x + Math.sin(this.t * (9 + i * 4) + i) * 3, this.body.y - 76 - i * 5).setScale([1.3, 0.8, 0.36][i] * (1 + 0.12 * Math.sin(this.t * 13 + i * 2)), [1.7, 1.15, 0.6][i] * (1 + 0.12 * Math.sin(this.t * 17 + i)))); }
  destroy() { this.im.destroy(); this.fl.forEach((f) => f.destroy()); this.w.light.remove(this.L); }
}
export class Urn extends Target {
  private im; constructor(w: World, x: number, y: number, private id: string, private n: number) { super(w, x, y, 34, 40); this.im = w.scene.add.image(x, y + 2, 'pr_urn').setOrigin(0.5, 1).setScale(0.5).setDepth(DEPTH.prop); }
  takeHit(): HitResult { this.alive = false; run.set(this.id); this.im.setVisible(false); audio.play('wall', 0.6, 1.5); this.w.fx.burst('shard', this.body.x, this.body.y - 20, 16, 0x8a9a94); this.w.dropGlints(this.body.x, this.body.y - 20, this.n); return 'hit'; }
  step() { if (this.alive) this.w.light.flash(this.body.x, this.body.y - 20, 90, 0xffd890, 0.5); } destroy() { this.im.destroy(); }
}
export class CrackedWall extends Target {
  private g; private hp = 3; private shake = 0;
  constructor(w: World, private o: RoomObject, private onBreak: () => void) { super(w, o.x + o.w / 2, o.y + o.h, o.w + 14, o.h); this.fill(Cell.Solid); this.g = w.scene.add.graphics().setDepth(DEPTH.prop); this.draw(); }
  private fill(c: Cell) { const { x, y, w, h } = this.o; for (let j = y / TILE; j < (y + h) / TILE; j++) for (let i = x / TILE; i < (x + w) / TILE; i++) this.w.grid.set(i, j, c); }
  private draw() { const g = this.g, { x, y, w, h } = this.o, r = seeded(5); g.clear(); for (let j = 0; j < h / 24; j++) for (let i = 0; i < 2; i++) { g.fillStyle([0x2c3b44, 0x35474f, 0x25323b][Math.floor(r() * 3)], 1).fillRoundedRect(x + i * (w / 2) + (j % 2 ? 3 : -3), y + j * 24, w / 2 + 3, 23, 6); } g.lineStyle(2.4, 0x5fc4c0, 0.75); for (let k = 0; k < 5 - this.hp + 2; k++) { let px = x + w * (0.2 + r() * 0.6), py = y + r() * h * 0.5; g.beginPath(); g.moveTo(px, py); for (let s = 0; s < 4; s++) { px += rnd(-14, 14); py += rnd(8, 26); g.lineTo(clamp(px, x, x + w), Math.min(py, y + h)); } g.strokePath(); } }
  takeHit(h: Hit): HitResult { if (h.kind === 'arrow') return 'immune'; this.hp -= h.guardBreak ? 2 : 1; this.shake = 0.2; audio.play('wall', 0.7); this.w.fx.burst('shard', h.x, h.y, 8, 0x4a5c66); if (this.hp > 0) this.draw(); else { this.alive = false; this.fill(Cell.Empty); this.g.setVisible(false); audio.play('slam'); this.w.fx.shake(10); for (let i = 0; i < 4; i++) { this.w.fx.burst('shard', this.body.x, this.o.y + i * 48, 10, 0x4a5c66); this.w.fx.burst('dust', this.body.x, this.o.y + i * 48, 5, 0x9ab0b8); } this.onBreak(); } return 'hit'; }
  step(dt: number) { this.shake -= dt; this.g.x = this.shake > 0 ? Math.sin(this.shake * 90) * 3 : 0; } destroy() { this.g.destroy(); }
}

export class Gate implements Prop {
  x: number; y: number; private g; private k: number; private want: number; private t = 0;
  constructor(private w: World, private o: RoomObject, open: boolean) { this.x = o.x + o.w / 2; this.y = o.y + o.h; this.k = this.want = open ? 0 : 1; this.g = w.scene.add.graphics().setDepth(DEPTH.prop + 1); this.fill(!open); }
  private fill(s: boolean) { const { x, y, w, h } = this.o; for (let j = y / TILE; j < (y + h) / TILE; j++) for (let i = x / TILE; i < (x + w) / TILE; i++) this.w.grid.set(i, j, s ? Cell.Solid : Cell.Empty); }
  get shut() { return this.want === 1; }
  open() { if (!this.want) return; this.want = 0; this.fill(false); audio.play('gate'); this.w.fx.shake(5); } close() { if (this.want) return; this.want = 1; this.fill(true); audio.play('gate'); this.w.fx.shake(5); }
  step(dt: number) {
    this.t += dt; this.k += clamp(this.want - this.k, -dt * 1.1, dt * 3); const g = this.g, { x, y, w, h } = this.o, r = seeded(Math.floor(x)); g.clear(); if (this.k <= 0.01) return;
    for (let i = 0; i < 7; i++) { const top = i % 2 === 0, len = h * (0.56 + r() * 0.5) * this.k, bx = x + ((i + 0.5) / 7) * w * 1.3 - w * 0.15, pts: { x: number; y: number }[] = [], ph = r() * 6, n = 9; for (let s = 0; s <= n; s++) pts.push({ x: bx + Math.sin(s * 0.9 + ph + Math.sin(this.t + i) * 0.1) * 13, y: top ? y - 6 + (len * s) / n : y + h + 6 - (len * s) / n }); g.lineStyle(10 - i * 0.6, 0x0c0a14, 1).strokePoints(pts as Phaser.Math.Vector2[]); g.lineStyle(3, 0x6a3f7a, 0.9).strokePoints(pts as Phaser.Math.Vector2[]); g.fillStyle(0xc070d0, 0.9); for (let s = 1; s < n; s += 2) { const p = pts[s], d = s % 4 === 1 ? 1 : -1; g.fillTriangle(p.x, p.y - 5, p.x, p.y + 5, p.x + d * 14, p.y - 4); } }
    this.w.light.flash(this.x, y + h / 2, 190, 0xb060d0, 0.45 * this.k);
  }
  destroy() { this.g.destroy(); }
}

/** Currency shards: spill, bounce, then fly to the player. */
export class Glints {
  private live: { im: Phaser.GameObjects.Image; b: Body; t: number; v: number }[] = []; private pool: Phaser.GameObjects.Image[] = [];
  constructor(private w: World) {}
  drop(x: number, y: number, n: number) { const c = Math.min(14, Math.max(1, Math.round(n / 3))); let left = n; for (let i = 0; i < c; i++) { const v = i === c - 1 ? left : Math.floor(n / c); left -= v; const im = this.pool.pop() ?? this.w.scene.add.image(0, 0, 'glint').setScale(0.5).setDepth(DEPTH.glow); im.setVisible(true); const b = new Body(x, y, 8, 8); b.vx = rnd(-190, 190); b.vy = rnd(-420, -180); this.live.push({ im, b, t: 0, v }); } }
  step(dt: number) { const p = this.w.player.body; this.live = this.live.filter((g) => { g.t += dt; const b = g.b, dx = p.x - b.x, dy = p.cy - b.y, d = Math.hypot(dx, dy); if (g.t > 0.55 && (d < 230 || g.t > 6)) { const s = 460 + g.t * 260; b.x += (dx / d) * s * dt; b.y += (dy / d) * s * dt; } else { b.vy += 1500 * dt; const vy = b.vy; b.move(this.w.grid, dt); if (b.grounded) { b.vy = -vy * 0.42; b.vx *= 0.7; } } g.im.setPosition(b.x, b.y - 5).setScale(0.5 * Math.abs(Math.cos(g.t * 6 + g.v)) + 0.08, 0.5); this.w.light.flash(b.x, b.y, 40, 0xffd890, 0.6); if (g.t > 0.3 && d < 26) { run.data.glints += g.v; audio.play('glint', 0.8); g.im.setVisible(false); this.pool.push(g.im); return false; } return true; }); }
  /** Bank anything still on the ground before leaving a room. */
  collectAll() { this.live.forEach((g) => (run.data.glints += g.v)); this.destroy(); } destroy() { this.live.forEach((g) => g.im.destroy()); this.pool.forEach((i) => i.destroy()); this.live = []; this.pool = []; }
}
