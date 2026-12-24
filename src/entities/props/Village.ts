import { FOLK } from '../../data/realm';
import type Phaser from 'phaser';
import { DEPTH, TILE } from '../../core/GameConfig';
import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import type { Hit, HitResult, World } from '../../core/World';
import type { Light } from '../../effects/Lighting';
import { audio } from '../../systems/audio/Audio';
import { Cell } from '../../systems/physics/Grid';
import type { RoomObject } from '../../systems/world/Rooms';
import { blob, curve, linear, paint, poly, radial } from '../../utils/canvas';
import { rnd, seeded } from '../../utils/math';
import { Humanoid, idlePose, pose, type Look } from '../Humanoid';
import { WREN_LOOK } from '../looks';
import { Fixture, Target, type Prop } from './Props';

export function makeVillageTextures(s: Phaser.Scene) {
  paint(s, 'pr_lantern', 70, 170, (g) => {
    g.translate(30, 166); g.strokeStyle = '#2b2a33'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 4); g.lineTo(0, -138); g.quadraticCurveTo(2, -158, 22, -152); g.stroke(); g.strokeStyle = '#7d7888'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(2, 0); g.lineTo(2, -136); g.stroke();
    g.fillStyle = '#2b2a33'; poly(g, [-14, 4, -9, -12, 9, -12, 14, 4]); g.fill(); g.strokeStyle = '#8a8494'; g.lineWidth = 2; g.beginPath(); g.moveTo(22, -152); g.lineTo(22, -140); g.stroke();
    g.fillStyle = 'rgba(200,220,220,0.16)'; poly(g, [12, -134, 32, -134, 29, -106, 15, -106]); g.fill(); g.strokeStyle = '#a89a78'; g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#4a4438'; poly(g, [8, -134, 22, -145, 36, -134]); g.fill(); g.fillRect(12, -106, 20, 4);
  }, 2);
  paint(s, 'pr_lamp', 36, 56, (g) => { g.translate(18, 53); g.fillStyle = '#33303a'; poly(g, [-11, 3, -8, -5, 8, -5, 11, 3]); g.fill(); g.fillStyle = 'rgba(200,220,220,0.16)'; poly(g, [-9, -5, -11, -30, 11, -30, 9, -5]); g.fill(); g.strokeStyle = '#a89a78'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#4a4438'; poly(g, [-14, -30, 0, -41, 14, -30]); g.fill(); g.strokeStyle = '#7d7888'; g.beginPath(); g.arc(0, -43, 6, Math.PI, 0); g.stroke(); }, 2);
  paint(s, 'pr_bell', 110, 120, (g) => { g.translate(55, 8); g.strokeStyle = '#2b2026'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 14); g.stroke(); const gr = g.createLinearGradient(-44, 0, 44, 0); gr.addColorStop(0, '#4a3624'); gr.addColorStop(0.35, '#e0b468'); gr.addColorStop(0.6, '#8a6436'); gr.addColorStop(1, '#2e2018'); g.fillStyle = gr; g.beginPath(); g.moveTo(-13, 14); g.quadraticCurveTo(-30, 26, -30, 58); g.quadraticCurveTo(-32, 82, -46, 92); g.lineTo(46, 92); g.quadraticCurveTo(32, 82, 30, 58); g.quadraticCurveTo(30, 26, 13, 14); g.fill(); g.strokeStyle = 'rgba(255,230,180,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-33, 78); g.lineTo(33, 78); g.moveTo(-30, 50); g.lineTo(30, 50); g.stroke(); g.fillStyle = '#3a2a20'; blob(g, 0, 97, 8); }, 2);
}

/** A crooked house front. Windows glow once the village is free. */
export class House implements Prop {
  x: number; y: number; private im; private lights: Light[] = [];
  constructor(private w: World, o: RoomObject, awake: boolean) {
    this.x = o.x + o.w / 2; this.y = o.y + o.h; const look = Number(o.props.look), key = `house_${o.w}_${o.h}_${look}_${awake ? 1 : 0}`, P = 46, W = o.w + P * 2, H = o.h + 70;
    paint(w.scene, key, W, H, (g) => {
      const r = seeded(o.w * 7 + o.h + look * 99), L = P + 12, R = P + o.w - 12, top = 70, bot = H; const [wall, beam, roof, lit] = [['#4b4a55', '#1c1a22', '#2c3148', '#6f7898'], ['#4d443e', '#1d1715', '#3a2a30', '#8a6a6a'], ['#3f4a4c', '#161c1e', '#2a2a3a', '#747a90']][look];
      g.fillStyle = linear(g, top, bot, [[0, wall], [1, beam]]); g.beginPath(); g.moveTo(L + 6, top); g.lineTo(R - 4, top); g.lineTo(R + 3, bot); g.lineTo(L - 3, bot); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.2; for (let i = 0; i < 40; i++) { const x = L + r() * (R - L), y = top + 20 + r() * (bot - top); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 14, y + (r() - 0.5) * 4); g.stroke(); }
      g.strokeStyle = beam; g.lineWidth = 9; const fl = Math.max(1, Math.round((bot - top) / 150)); g.beginPath(); g.moveTo(L + 5, top); g.lineTo(L, bot); g.moveTo(R - 4, top); g.lineTo(R, bot); for (let f = 1; f <= fl; f++) { const y = top + ((bot - top) * f) / (fl + 0.35); g.moveTo(L, y); g.lineTo(R, y + (r() - 0.5) * 7); } for (let x = L + 96; x < R - 50; x += 96) { g.moveTo(x, top); g.lineTo(x + (r() - 0.5) * 6, bot); } g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(L + 4, top + 90); g.lineTo(L + 90, top + 12); g.moveTo(R - 4, top + 90); g.lineTo(R - 90, top + 12); g.stroke();
      for (let f = 0; f < fl; f++) for (let x = L + 34; x < R - 40; x += 96) { const wx = x + r() * 10, wy = top + 34 + f * 142, on = awake ? r() < 0.75 : false; if (wy + 50 > bot - 90 && Math.abs(wx - (L + R) / 2) < 46) continue; g.fillStyle = on ? '#ffcf7a' : '#0c0f18'; g.fillRect(wx, wy, 32, 44); if (on) { g.globalCompositeOperation = 'lighter'; radial(g, wx + 16, wy + 22, 62, [[0, 'rgba(255,190,90,0.45)'], [1, 'rgba(255,170,60,0)']]); g.globalCompositeOperation = 'source-over'; } g.strokeStyle = beam; g.lineWidth = 4; g.strokeRect(wx, wy, 32, 44); g.lineWidth = 2; g.beginPath(); g.moveTo(wx + 16, wy); g.lineTo(wx + 16, wy + 44); g.moveTo(wx, wy + 20); g.lineTo(wx + 32, wy + 20); g.stroke(); if (!on && r() < 0.6) { g.strokeStyle = '#5a4a3c'; g.lineWidth = 7; g.beginPath(); g.moveTo(wx - 5, wy + 10); g.lineTo(wx + 37, wy + 30); g.moveTo(wx - 4, wy + 36); g.lineTo(wx + 36, wy + 8); g.stroke(); } }
      const dx = (L + R) / 2 - 22; g.fillStyle = '#1b1416'; g.beginPath(); g.moveTo(dx, bot); g.lineTo(dx, bot - 62); g.arc(dx + 22, bot - 62, 22, Math.PI, 0); g.lineTo(dx + 44, bot); g.fill(); g.strokeStyle = '#6a5444'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#c8a45c'; blob(g, dx + 34, bot - 40, 2.6);
      // Roof: the ridge is level with the platform you stand on.
      g.fillStyle = linear(g, top - 8, top + 46, [[0, lit], [0.25, roof], [1, beam]]); g.beginPath(); g.moveTo(P - 4, top); g.lineTo(P + o.w + 4, top); g.quadraticCurveTo(P + o.w + 16, top + 26, W - 6, top + 46); g.lineTo(6, top + 46); g.quadraticCurveTo(P - 16, top + 26, P - 4, top); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.6; for (let j = 0; j < 3; j++) for (let x = 14 + (j % 2) * 9 + (2 - j) * 11; x < W - 14 - (2 - j) * 11; x += 18) { g.beginPath(); g.arc(x, top + 9 + j * 14, 9, 0.2, Math.PI - 0.2); g.stroke(); }
      const cx = P + o.w * (look === 1 ? 0.76 : 0.2); g.fillStyle = beam; g.fillRect(cx, top - 44, 28, 48); g.fillStyle = wall; g.fillRect(cx - 4, top - 48, 36, 8);
    }, 1);
    this.im = w.scene.add.image(o.x - P, o.y - 70, key).setOrigin(0).setDepth(DEPTH.terrain - 0.5); if (awake) for (const k of [0.25, 0.75]) this.lights.push(w.light.add({ x: o.x + o.w * k, y: o.y + 70, r: 260, color: 0xffb860, a: 0.55, flicker: 0.05 }));
  }
  step() {} destroy() { this.im.destroy(); this.lights.forEach((l) => this.w.light.remove(l)); }
}

/** Street lantern or floor lamp. Flame lights it; shades inside its reach become solid. */
export class Lantern extends Target {
  static readonly REACH = 330; readonly solidTarget = true; lit: boolean; private im; private g; private core; private L; private t = rnd(0, 5); private top: number;
  constructor(w: World, x: number, y: number, readonly id: string, private big: boolean) { super(w, x, y, big ? 50 : 38, big ? 150 : 56); const s = w.scene; this.lit = run.has(id); this.im = s.add.image(x, y + 3, big ? 'pr_lantern' : 'pr_lamp').setOrigin(big ? 30 / 70 : 0.5, big ? 168 / 170 : 1).setScale(0.5 * (big ? 2 : 1.7) / (big ? 1.0 : 1.0)).setDepth(DEPTH.prop); this.im.setScale(big ? 0.5 : 0.62); this.top = big ? -119 * 1 : -20; const gx = big ? x + 22 : x; this.g = s.add.image(gx, y + this.top, 'glow').setBlendMode('ADD').setDepth(DEPTH.glow).setTint(0xffb050).setScale(1.5); this.core = s.add.image(gx, y + this.top, 'glow').setBlendMode('ADD').setDepth(DEPTH.glow).setTint(0xfff0c8).setScale(0.45); this.L = w.light.add({ x: gx, y: y + this.top, r: big ? 620 : 470, color: 0xffb868, a: 0, flicker: 0.08 }); }
  takeHit(h: Hit): HitResult { if (this.lit || h.kind !== 'flame') return 'immune'; this.lit = true; run.set(this.id); audio.play('brazier', this.big ? 1 : 0.6, this.big ? 1 : 1.3); const { fx } = this.w; fx.ring(this.L.x, this.L.y, Lantern.REACH, 0xffc070, 900); fx.burst('soul', this.L.x, this.L.y, this.big ? 50 : 24, 0xffc070); if (this.big) { fx.flash(0xffb050, 0.2, 600); bus.emit('brazier:lit', { id: this.id }); } return 'hit'; }
  step(dt: number) { this.t += dt; const k = 0.88 + 0.12 * Math.sin(this.t * 7); this.L.a = this.lit ? 0.95 : 0; this.g.setVisible(this.lit).setAlpha(0.75 * k); this.core.setVisible(this.lit).setAlpha(k); if (!this.lit) this.w.light.flash(this.L.x, this.L.y, 60, 0xb0b8d0, 0.4); }
  destroy() { this.im.destroy(); this.g.destroy(); this.core.destroy(); this.w.light.remove(this.L); }
}

export class Bell extends Target {
  readonly solidTarget = true; private im; private t = 0; private swing = 0; cool = 0; private hum;
  constructor(w: World, x: number, y: number, private onRing: (x: number) => void) { super(w, x, y + 6, 84, 92); this.im = w.scene.add.image(x, y - 100, 'pr_bell').setOrigin(0.5, 0.03).setScale(0.5).setDepth(DEPTH.prop); this.hum = w.scene.add.image(x, y - 46, 'glow').setBlendMode('ADD').setTint(0xffd890).setDepth(DEPTH.glow).setScale(1.6); }
  /** Any blow rings it, then it needs a while to settle. */
  takeHit(h: Hit): HitResult { if (this.cool > 0) return 'immune'; this.cool = 9; this.swing = 1; audio.play('bell'); const { fx } = this.w; fx.ring(this.body.x, this.body.y - 46, 460, 0xffd890, 900); fx.shake(6); fx.burst('spark', h.x, h.y, 16, 0xffe0a0); this.onRing(this.body.x); return 'hit'; }
  step(dt: number) { this.t += dt; this.cool -= dt; this.swing *= Math.exp(-dt * 0.7); const ready = this.cool <= 0; this.im.setRotation(Math.sin(this.t * 5) * 0.38 * this.swing); this.hum.setAlpha(ready ? 0.34 + 0.14 * Math.sin(this.t * 3) : 0.05); this.w.light.flash(this.body.x, this.body.y - 46, 200, 0xffd890, ready ? 0.75 : 0.2); }
  destroy() { this.im.destroy(); this.hum.destroy(); }
}

/** Floor that only the ground slam breaks. */
export class CrackedFloor extends Target {
  readonly solidTarget = true; private g; constructor(w: World, private o: RoomObject, private onBreak: () => void) { super(w, o.x + o.w / 2, o.y + 10, o.w, 20); this.fill(Cell.Solid); const g = (this.g = w.scene.add.graphics().setDepth(DEPTH.prop)), r = seeded(9); g.fillStyle(0x4a4650, 1).fillRect(o.x, o.y + 2, o.w, o.h - 2); for (let i = 0; i < o.w / 24; i++) g.fillStyle([0x5a5560, 0x46424c, 0x524d56][i % 3], 1).fillRoundedRect(o.x + i * 24 + 1, o.y + r() * 3, 22, 20, 4).fillRoundedRect(o.x + i * 24 - 9, o.y + 24, 22, 20, 4); g.lineStyle(2.4, 0xffc070, 0.75); for (let k = 0; k < 4; k++) { let x = o.x + r() * o.w, y = o.y + 3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 34; y += 10; g.lineTo(Math.max(o.x, Math.min(o.x + o.w, x)), y); } g.strokePath(); } }
  private fill(c: Cell) { const { x, y, w, h } = this.o; for (let j = y / TILE; j < (y + h) / TILE; j++) for (let i = x / TILE; i < (x + w) / TILE; i++) this.w.grid.set(i, j, c); }
  takeHit(h: Hit): HitResult { if (h.kind !== 'slam') { this.w.futile('floor'); return 'immune'; } this.alive = false; this.fill(Cell.Empty); this.g.setVisible(false); audio.play('wall'); for (let i = 0; i < 4; i++) this.w.fx.burst('shard', this.o.x + (i + 0.5) * this.o.w / 4, this.o.y + 20, 12, 0x5a5560); this.w.fx.shake(12); this.onBreak(); return 'hit'; }
  destroy() { this.g.destroy(); }
}

const coat = (a: string, b: string, line: string): Pick<Look, 'drawTorso' | 'drawSkirt'> => ({
  drawTorso(g) { g.fillStyle = linear(g, -28, 6, [[0, a], [1, b]]); curve(g, [-10, 6, -10, -12, -10, -24, -3, -29, 5, -28, 10, -22, 10, -8, 11, 6]); g.fill(); g.strokeStyle = line; g.lineWidth = 1.4; g.beginPath(); g.moveTo(9, -22); g.lineTo(10, 3); g.stroke(); },
  drawSkirt(g) { g.fillStyle = linear(g, -4, 30, [[0, a], [1, b]]); g.beginPath(); g.moveTo(-11, -5); g.quadraticCurveTo(-15, 14, -14, 26); g.lineTo(12, 26); g.quadraticCurveTo(13, 10, 11, -5); g.fill(); },
});
const face = (skin: string, hair: string, lit: string, beard = false, bun = false): Look['drawHead'] => (g) => {
  g.fillStyle = skin; curve(g, [-5, 1, -7, -8, -4, -17, 5, -18, 9, -11, 7, -3, 3, 1]); g.fill(); g.fillStyle = '#1b1014'; blob(g, 5, -8.5, 1.2, 2); g.fillStyle = hair; if (beard) { curve(g, [-4, -5, 3, -4, 9, -6, 8, 5, 3, 12, -3, 6]); g.fill(); }
  curve(g, [-7, -3, -11, -10, -8, -22, 1, -26, 10, -20, 9, -14, 2, -16, -3, -10]); g.fill(); if (bun) blob(g, -11, -18, 6); g.strokeStyle = lit; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-8, -18); g.quadraticCurveTo(-2, -26, 8, -20); g.stroke();
};
const LOOKS: Record<string, Look> = {
  orla: { ...WREN_LOOK, scale: 1.04, limb: 1.25, arm: '#8a5a44', armLit: '#d8a080', leg: '#2c2830', legLit: '#6a6470', ...coat('#6a5a58', '#33292c', '#e8a050'), drawHead: face('#8a5a44', '#b8b0b0', '#f0f0f0', false, true) },
  tam: { ...WREN_LOOK, scale: 0.92, arm: '#4a5060', armLit: '#98a0b4', leg: '#2c3038', legLit: '#6a7080', ...coat('#4c5468', '#262b38', '#98a4bc'), drawHead: face('#c49a80', '#d8d4cc', '#ffffff', true) },
  perrin: { ...WREN_LOOK, scale: 0.9, arm: '#3a5a6a', armLit: '#90c0d0', leg: '#2a2c38', legLit: '#6a7090', ...coat('#446a7c', '#22343e', '#a0d8e8'), drawHead: face('#b08468', '#2c2430', '#6a5a78', true) },
  ilse: { ...WREN_LOOK, scale: 0.98, arm: '#6a3a44', armLit: '#d090a0', ...coat('#7c4450', '#3c2028', '#f0b0b8'), drawHead: face('#d8b49c', '#8a4a34', '#d08a60', false, true) },
  last: { ...WREN_LOOK, scale: 0.76, arm: '#241a38', armLit: '#8a78c0', leg: '#1c142c', legLit: '#6a5a98', ...coat('#33264e', '#120c1e', '#a890e0'), drawHead: face('#4a3c68', '#1a1228', '#8a78c0') },
  v0: { ...WREN_LOOK, scale: 0.94, arm: '#5a6a4a', armLit: '#a8bc8a', ...coat('#64764e', '#333f2a', '#b8cc90'), drawHead: face('#c49a80', '#5a3a2c', '#a87858') },
  v1: { ...WREN_LOOK, scale: 0.9, arm: '#6a4a6a', armLit: '#c090c0', ...coat('#7a567a', '#3c2a40', '#d8a8d8'), drawHead: face('#6e4634', '#1c1418', '#5a4048', false, true) },
  v2: { ...WREN_LOOK, scale: 0.68, arm: '#a8683a', armLit: '#f0b070', ...coat('#c07a40', '#6a3e26', '#ffd090'), drawHead: face('#d8ac8c', '#a85a2c', '#f0a060') },
};
for (const [id, f] of Object.entries(FOLK)) LOOKS[id] = { ...WREN_LOOK, scale: f.scale ?? 0.96, arm: f.coat[0], armLit: f.coat[2], leg: f.coat[1], legLit: f.coat[0], ...coat(...f.coat), drawHead: face(f.skin, f.hair, f.coat[2], f.beard) };
/** Townsfolk. */
export class Npc extends Fixture {
  private smith = false;
  private rig; private ph = rnd(0, 6);
  constructor(w: World, x: number, y: number, o: RoomObject, private who: string, private name: string, private onUse: () => void) { super(w, x, y, o); this.smith = who === 'orla' || !!FOLK[who]?.smith; this.rig = new Humanoid(w.scene, LOOKS[who], `np_${who}`, who === 'tam' ? 'wp_staff' : this.smith ? 'wp_club' : 'wp_lantern', DEPTH.npc); this.rig.showWeapon(who === 'v2' || this.smith); this.lamp(-44, who === 'orla' ? 340 : 220, 0xffb870, who === 'orla' ? 0.85 : 0.5, 0.1); this.reach = 66; }
  prompt() { return `Speak with ${this.name}`; } use() { this.onUse(); }
  step(dt: number) { this.t += dt; const dx = this.w.player.body.x - this.x, near = Math.abs(dx) < 220, work = this.smith && !near, k = Math.sin(this.t * 4); const p = work ? pose({ t: 14, af: 100 + k * 50, ef: 40, w: 40, ab: 40, eb: 40, lf: 10, lb: -8 }) : this.smith ? pose({ t: 2, af: 10, ef: 20, w: 30, ab: 20, eb: 60 }) : this.who === 'tam' ? pose({ t: 16, h: -8, af: 30, ef: 40, ab: 26, eb: 60, lf: 6, lb: -4 }) : pose({ t: 3, af: 20, ef: 50, w: -70, ab: 10, eb: 20, lf: 4, lb: -4 }); this.rig.toward(idlePose(this.t + this.ph, p), work ? 14 : 7, dt); this.rig.apply(this.x, this.y + 1, near ? (dx > 0 ? 1 : -1) : 1, 40, dt); if (work && Math.random() < 0.03) this.w.fx.burst('spark', this.x + 34, this.y - 34, 5, 0xffb050); }
  destroy() { super.destroy(); this.rig.destroy(); }
}
