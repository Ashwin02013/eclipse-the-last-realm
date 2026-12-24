import type Phaser from 'phaser';
import { DEPTH, TILE } from '../../core/GameConfig';
import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import type { Hit, HitResult, World } from '../../core/World';
import type { Light } from '../../effects/Lighting';
import { audio } from '../../systems/audio/Audio';
import { Cell } from '../../systems/physics/Grid';
import type { RoomObject } from '../../systems/world/Rooms';
import { blob, linear, paint, poly } from '../../utils/canvas';
import { overlap, rnd, type Rect } from '../../utils/math';
import { Target, type Prop } from './Props';

export function makeDepthsTextures(s: Phaser.Scene) {
  paint(s, 'pr_cap', 130, 74, (g) => { g.translate(65, 72); g.fillStyle = linear(g, -40, 0, [[0, '#c8c0f0'], [1, '#4a4478']]); g.beginPath(); g.moveTo(-14, 2); g.quadraticCurveTo(-8, -20, -12, -38); g.lineTo(12, -38); g.quadraticCurveTo(8, -20, 16, 2); g.fill(); g.fillStyle = linear(g, -66, -28, [[0, '#d8a8ff'], [0.5, '#8a54e0'], [1, '#3a1f78']]); g.beginPath(); g.moveTo(-60, -30); g.quadraticCurveTo(-46, -68, 0, -68); g.quadraticCurveTo(46, -68, 60, -30); g.quadraticCurveTo(0, -18, -60, -30); g.fill(); g.fillStyle = '#f0dcff'; for (const [x, y, r] of [[-30, -46, 6], [-6, -56, 5], [22, -50, 7], [42, -38, 4]]) blob(g, x, y, r, r * 0.6); }, 2);
  const stone = (key: string, body: (g: CanvasRenderingContext2D) => void) => paint(s, key, 100, 130, (g) => { g.translate(50, 126); body(g); }, 2);
  stone('gl_crystal', (g) => { for (const [x, a, l, w] of [[-20, -0.4, 60, 11], [18, 0.38, 70, 12], [0, 0, 112, 17], [-34, -0.75, 36, 8], [34, 0.75, 40, 8]]) { g.save(); g.translate(x * 0.6, 2); g.rotate(a); g.fillStyle = linear(g, -l, 0, [[0, '#f0ecff'], [0.4, '#a89cff'], [1, '#3a3a8a']]); poly(g, [-w, 0, -w * 0.9, -l * 0.78, 0, -l, w * 0.9, -l * 0.78, w, 0]); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; poly(g, [-w, 0, -w * 0.9, -l * 0.78, 0, -l, -w * 0.15, 0]); g.fill(); g.restore(); } });
  stone('gl_seal', (g) => { g.fillStyle = linear(g, -110, 0, [[0, '#a8a894'], [1, '#42443e']]); poly(g, [-34, 4, -28, -96, -14, -112, 14, -112, 28, -96, 34, 4]); g.fill(); g.strokeStyle = '#fff0b0'; g.lineWidth = 3; g.beginPath(); g.arc(0, -62, 19, 0, 7); g.moveTo(0, -90); g.lineTo(0, -34); g.moveTo(-24, -62); g.lineTo(24, -62); g.stroke(); });
  stone('gl_sigil', (g) => { g.strokeStyle = '#e8a0ff'; g.lineWidth = 4; g.beginPath(); g.arc(0, -62, 34, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, -62, 24, 0.4, 5.6); g.stroke(); g.fillStyle = '#12061c'; blob(g, 0, -62, 18); g.fillStyle = '#ffd0ff'; blob(g, 7, -69, 4); g.fillStyle = '#2a1840'; poly(g, [-12, 4, -5, -26, 5, -26, 12, 4]); g.fill(); });
  stone('gl_lever', (g) => { g.fillStyle = linear(g, -40, 0, [[0, '#7a7484'], [1, '#2a2630']]); poly(g, [-30, 4, -22, -34, 22, -34, 30, 4]); g.fill(); g.strokeStyle = '#c8a060'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, -30); g.lineTo(-24, -96); g.stroke(); g.fillStyle = '#ffd890'; blob(g, -25, -100, 9); g.fillStyle = '#18141e'; blob(g, 0, -32, 8); });
  stone('gl_bell', (g) => { g.fillStyle = linear(g, -90, 0, [[0, '#8c8c78'], [1, '#33352f']]); g.fillRect(-26, -88, 7, 92); g.fillRect(19, -88, 7, 92); g.fillRect(-32, -96, 64, 9); g.fillStyle = '#d8b468'; g.beginPath(); g.moveTo(-5, -84); g.quadraticCurveTo(-13, -70, -15, -48); g.lineTo(15, -48); g.quadraticCurveTo(13, -70, 5, -84); g.fill(); blob(g, 0, -45, 4); });
}

/** Springy fungus: throws the player far higher than a jump. */
export class Cap implements Prop {
  private im; private L: Light; private k = 0; constructor(private w: World, readonly x: number, readonly y: number) { this.im = w.scene.add.image(x, y + 3, 'pr_cap').setOrigin(0.5, 1).setScale(0.5).setDepth(DEPTH.prop); this.L = w.light.add({ x, y: y - 26, r: 210, color: 0xb888ff, a: 0.7, flicker: 0.05 }); }
  step(dt: number) { this.k *= Math.exp(-dt * 6); this.im.setScale(0.5 * (1 + this.k * 0.3), 0.5 * (1 - this.k * 0.45)); const p = this.w.player, b = p.body; if (p.alive && b.vy > 60 && Math.abs(b.x - this.x) < 38 && b.y > this.y - 36 && b.y < this.y + 4) { b.y = this.y - 36; b.vy = -1250; b.grounded = false; p.motor.jumping = false; p.motor.usedDouble = false; p.motor.usedDash = false; this.k = 1; audio.play('jump', 1, 0.6); audio.play('double', 0.7, 0.8); this.w.fx.burst('soul', this.x, this.y - 30, 20, 0xc8a0ff); this.w.fx.ring(this.x, this.y - 30, 90, 0xc8a0ff); } }
  destroy() { this.im.destroy(); this.w.light.remove(this.L); }
}

const GLOW: Record<string, number> = { crystal: 0xa8a0ff, seal: 0xffe8a0, sigil: 0xe890ff, lever: 0xffc070, bell: 0xffd890 };
/** Struck by anything. Permanent ones feed a quest; timed ones hold a door open for a while. */
export class Glyph extends Target {
  readonly solidTarget = true; lit: boolean; private im; private g; private L: Light; private t = rnd(0, 5); private left = 0; private tint: number; private tick = 0;
  constructor(w: World, x: number, y: number, readonly id: string, look: string, private time: number, private onTimed: (open: boolean) => boolean) {
    super(w, x, y, 50, 72); this.lit = !time && run.has(id); this.tint = GLOW[look] ?? 0xffffff; this.im = w.scene.add.image(x, y + 3, `gl_${look}`).setOrigin(0.5, 0.97).setScale(0.5).setDepth(DEPTH.prop); this.g = w.scene.add.image(x, y - 32, 'glow').setBlendMode('ADD').setTint(this.tint).setDepth(DEPTH.glow).setScale(1.4); this.L = w.light.add({ x, y: y - 34, r: 300, color: this.tint, a: 0.5, flicker: 0.05 });
  }
  takeHit(h: Hit): HitResult {
    if (this.time) { if (this.left > this.time - 0.4) return 'immune'; this.left = this.time; this.onTimed(true); audio.play('bell', 0.7, 1.5); this.w.fx.ring(this.body.x, this.body.y - 34, 200, this.tint, 500); this.w.fx.burst('spark', h.x, h.y, 10, this.tint); return 'hit'; }
    if (this.lit) return 'immune'; this.lit = true; run.set(this.id); const { fx } = this.w; audio.play('relic'); audio.play('parry', 0.6, 0.6); fx.ring(this.body.x, this.body.y - 34, 460, this.tint, 1000); fx.burst('soul', this.body.x, this.body.y - 34, 50, this.tint); fx.flash(this.tint, 0.25, 600); fx.shake(7); bus.emit('brazier:lit', { id: this.id }); return 'hit';
  }
  step(dt: number) {
    this.t += dt; const on = this.time ? this.left > 0 : this.lit; this.g.setAlpha((on ? 0.85 : 0.28) + 0.12 * Math.sin(this.t * (on ? 5 : 2))); this.L.a = on ? 0.95 : 0.45;
    if (this.left > 0) { this.left -= dt; this.tick -= dt; if (this.tick <= 0) { this.tick = this.left < 2 ? 0.25 : 0.6; audio.play('ui', 0.8, this.left < 2 ? 1.5 : 1.1); } if (this.left <= 0 && !this.onTimed(false)) this.left = 0.3; }
  }
  destroy() { this.im.destroy(); this.g.destroy(); this.w.light.remove(this.L); }
}

const cells = (o: RoomObject, f: (x: number, y: number) => void) => { for (let y = o.y / TILE; y < (o.y + o.h) / TILE; y++) for (let x = o.x / TILE; x < (o.x + o.w) / TILE; x++) f(x, y); };
/** Solid to the body, open to a shadowstep. */
export class Bars implements Prop {
  x: number; y: number; private g; private t = 0; constructor(private w: World, private o: RoomObject) { this.x = o.x + o.w / 2; this.y = o.y + o.h; cells(o, (x, y) => { w.grid.set(x, y, Cell.Solid); w.grid.phase.add(y * w.grid.w + x); }); const g = (this.g = w.scene.add.graphics().setDepth(DEPTH.prop)); for (let i = 0; i < o.w / 16; i++) { const x = o.x + 8 + i * 16; g.lineStyle(7, 0x14161e, 1).lineBetween(x, o.y - 4, x, o.y + o.h + 4).lineStyle(2, 0x8a90a8, 0.8).lineBetween(x - 2, o.y - 4, x - 2, o.y + o.h + 4); } g.lineStyle(6, 0x20232e, 1); for (const k of [0.2, 0.8]) g.lineBetween(o.x - 3, o.y + o.h * k, o.x + o.w + 3, o.y + o.h * k); }
  step(dt: number) { this.t += dt; this.w.light.flash(this.x, this.y - this.o.h / 2, 150, 0xa890ff, 0.4 + 0.1 * Math.sin(this.t * 2)); } destroy() { this.g.destroy(); }
}
/** A bridge that exists for half of every cycle. It flickers before it goes. */
export class Veil implements Prop {
  x: number; y: number; private g; private solid = false; constructor(private w: World, private o: RoomObject) { this.x = o.x + o.w / 2; this.y = o.y; this.g = w.scene.add.graphics().setDepth(DEPTH.prop); }
  step() {
    const C = 5, t = (this.w.time + Number(this.o.props.phase) * (C / 2)) % C, on = t < 3, warn = t > 2.3 && on; if (on !== this.solid) { this.solid = on; cells(this.o, (x, y) => this.w.grid.set(x, y, on ? Cell.OneWay : Cell.Empty)); if (Math.abs(this.w.player.body.x - this.x) < 500) audio.play(on ? 'double' : 'whisper', 0.3, on ? 0.7 : 1.4); if (on) this.w.fx.burst('ember', this.x, this.y + 6, 8, 0xd890ff); }
    const g = this.g, { x, y, w } = this.o, a = on ? (warn ? 0.45 + 0.45 * Math.sin(t * 50) : Math.min(1, t * 5)) : 0.1; g.clear().fillStyle(0x1a0c2a, a).fillRoundedRect(x, y, w, 16, 8).fillStyle(0xe0a0ff, a).fillRect(x + 5, y, w - 10, 3).lineStyle(1.5, 0xb070ff, Math.max(0.22, a * 0.7)).strokeRoundedRect(x, y, w, 16, 8); if (on) this.w.light.flash(this.x, y, w, 0xd080ff, 0.6 * a);
  }
  destroy() { this.g.destroy(); }
}
/** Poisoned air. The Ember Ward keeps it off. */
export class Blight implements Prop {
  x: number; y: number; private r: Rect; private t = 0; constructor(private w: World, o: RoomObject) { this.x = o.x + o.w / 2; this.y = o.y + o.h; this.r = { x: o.x, y: o.y, w: o.w, h: o.h }; }
  step(dt: number) { const { fx, light, player } = this.w, r = this.r; if (Math.random() < 0.4) fx.burst('dust', r.x + rnd(0, r.w), r.y + rnd(0, r.h), 1, 0xb858c8); light.flash(this.x, this.y - r.h / 2, r.w * 1.1, 0xc050d0, 0.5); this.t -= dt; if (this.t <= 0 && !player.warded && overlap(r, player.hurtRect())) { this.t = 0.6; player.scald(12); } } destroy() { /* drawn with shared particles */ }
}
