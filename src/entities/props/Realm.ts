import { DEPTH, TILE } from '../../core/GameConfig';
import type { World } from '../../core/World';
import type { Light } from '../../effects/Lighting';
import { audio } from '../../systems/audio/Audio';
import { Cell } from '../../systems/physics/Grid';
import type { RoomObject } from '../../systems/world/Rooms';
import { rnd } from '../../utils/math';
import type { Prop } from './Props';

/** Cracked vent: breathes out every few seconds and carries whoever stands in it. */
export class Vent implements Prop {
  private t: number; private g; private L: Light; constructor(private w: World, readonly x: number, readonly y: number, private tint: number) { this.t = rnd(0, 3); this.g = w.scene.add.graphics().setDepth(DEPTH.prop); this.L = w.light.add({ x, y: y - 40, r: 200, color: tint, a: 0.5 }); }
  step(dt: number) {
    this.t = (this.t + dt) % 3.4; const on = this.t < 1.7, warn = this.t > 2.9, b = this.w.player.body, { fx } = this.w; this.L.a = on ? 0.9 : warn ? 0.7 : 0.35; this.g.clear().fillStyle(0x0c0a10, 1).fillEllipse(this.x, this.y, 74, 14).lineStyle(2, this.tint, 0.8).strokeEllipse(this.x, this.y, 74, 14);
    if (on) { for (let i = 0; i < 4; i++) this.g.fillStyle(this.tint, 0.1).fillTriangle(this.x - 28 + i * 3, this.y, this.x + 28 - i * 3, this.y, this.x + Math.sin(this.t * 9 + i) * 26, this.y - 330 + i * 46); if (Math.random() < 0.6) fx.sprite('p_spark', this.x + rnd(-24, 24), this.y - rnd(0, 60), { rot: -Math.PI / 2, sx: 1.6, sy: 0.7, tint: this.tint, ms: 420, to: { y: this.y - 330 } }); if (Math.abs(b.x - this.x) < 38 && b.y > this.y - 330 && b.y < this.y + 6) { b.vy = Math.max(-760, b.vy - 6400 * dt); b.grounded = false; this.w.player.motor.jumping = false; this.w.player.motor.usedDouble = false; this.w.player.motor.usedDash = false; } if (this.t < dt * 1.5 && Math.abs(b.x - this.x) < 600) audio.play('flame', 0.4, 0.6); }
    else if (warn && Math.random() < 0.5) fx.burst('dust', this.x + rnd(-24, 24), this.y, 1, this.tint);
  }
  destroy() { this.g.destroy(); this.w.light.remove(this.L); }
}
/** Holds for a moment, falls, and grows back. */
export class Crumble implements Prop {
  x: number; y: number; private g; private st: 'whole' | 'shake' | 'gone' = 'whole'; private t = 0; constructor(private w: World, private o: RoomObject, private col: number, private lit: number) { this.x = o.x + o.w / 2; this.y = o.y; this.g = w.scene.add.graphics().setDepth(DEPTH.prop); this.fill(Cell.OneWay); this.draw(1); }
  private fill(c: Cell) { for (let x = this.o.x / TILE; x < (this.o.x + this.o.w) / TILE; x++) this.w.grid.set(x, this.o.y / TILE, c); }
  private draw(a: number) { const { x, y, w } = this.o; this.g.clear().fillStyle(0x08080c, a).fillRoundedRect(x + 1, y, w - 2, 20, 6).fillStyle(this.col, a).fillRoundedRect(x + 3, y + 3, w - 6, 9, 4).fillStyle(this.lit, a).fillRect(x + 6, y, w - 12, 3).lineStyle(1.6, 0x000000, 0.6 * a).lineBetween(x + w * 0.3, y + 2, x + w * 0.42, y + 17).lineBetween(x + w * 0.66, y + 2, x + w * 0.58, y + 16); }
  step(dt: number) { const b = this.w.player.body, { fx } = this.w; this.t += dt; if (this.st === 'whole') { if (b.grounded && Math.abs(b.y - this.y) < 3 && b.x > this.o.x - 12 && b.x < this.o.x + this.o.w + 12) { this.st = 'shake'; this.t = 0; audio.play('wall', 0.35, 1.5); } } else if (this.st === 'shake') { this.g.x = Math.sin(this.t * 80) * 2.4; if (Math.random() < 0.3) fx.burst('dust', this.x + rnd(-0.5, 0.5) * this.o.w, this.y + 16, 1, this.lit); if (this.t > 0.55) { this.st = 'gone'; this.t = 0; this.fill(Cell.Empty); this.g.clear(); this.g.x = 0; fx.burst('shard', this.x, this.y + 8, 12, this.col); audio.play('wall', 0.5, 1.2); } } else if (this.t > 2.6) { this.st = 'whole'; this.fill(Cell.OneWay); this.draw(1); fx.burst('ember', this.x, this.y, 6, this.lit); } }
  destroy() { this.g.destroy(); }
}
/** Hangs until you pass beneath. */
export class Icicle implements Prop {
  private im; private cd = 0; private wobble = 0; constructor(private w: World, readonly x: number, readonly y: number) { this.im = w.scene.add.image(x, y, 'sh_shard').setOrigin(0.5, 0).setScale(0.62).setDepth(DEPTH.prop).setTint(0xc0f0ff); }
  step(dt: number) { const b = this.w.player.body; this.cd -= dt; this.im.setAlpha(this.cd > 0 ? Math.max(0, 1 - this.cd / 2.4) * 0.9 : 1).setRotation(this.wobble > 0 ? Math.sin(this.wobble * 70) * 0.12 : 0); if (this.wobble > 0) { this.wobble -= dt; if (this.wobble <= 0) { let y = this.y + 60; for (let i = 0; i < 26 && !this.w.grid.solidPx(this.x, y); i++) y += TILE / 2; this.w.shots.icicle(this.x, this.y + 30, Math.min(y, this.y + 700), 15); this.cd = 5; audio.play('arrow', 0.5, 1.5); } } else if (this.cd <= 0 && Math.abs(b.x - this.x) < 62 && b.y > this.y) { this.wobble = 0.36; audio.play('ui', 0.6, 1.6); } }
  destroy() { this.im.destroy(); }
}
/** Two of them make a door: 1 leads to 2, 3 leads to 4. */
export class Portal implements Prop {
  twin: Portal | null = null; reach = 46; private g; private t = 0; private L: Light; constructor(private w: World, readonly x: number, readonly y: number, readonly id: number, private tint: number) { this.g = w.scene.add.graphics().setDepth(DEPTH.prop); this.L = w.light.add({ x, y: y - 50, r: 230, color: tint, a: 0.8, flicker: 0.08 }); }
  prompt() { return this.twin ? 'Step through' : null; }
  use() { if (!this.twin) return; const { fx, player } = this.w, q = this.twin; audio.play('dash', 0.8, 0.6); audio.play('relic', 0.3, 1.5); fx.burst('soul', this.x, this.y - 44, 24, this.tint); player.place(q.x, q.y, player.facing); fx.flash(this.tint, 0.3, 350); fx.burst('soul', q.x, q.y - 44, 24, this.tint); fx.ring(q.x, q.y - 44, 120, this.tint); }
  step(dt: number) { this.t += dt; const g = this.g; g.clear().fillStyle(0x05040c, 0.9).fillEllipse(this.x, this.y - 50, 58, 98); for (let i = 0; i < 4; i++) g.lineStyle(3 - i * 0.5, this.tint, 0.85 - i * 0.18).strokeEllipse(this.x + Math.sin(this.t * 1.6 + i) * 2, this.y - 50, (58 - i * 13) * (1 + 0.04 * Math.sin(this.t * 3 + i)), (98 - i * 21) * (1 + 0.04 * Math.cos(this.t * 3 + i))); if (Math.random() < 0.15) this.w.fx.burst('ember', this.x + rnd(-24, 24), this.y - rnd(10, 90), 1, this.tint); }
  destroy() { this.g.destroy(); this.w.light.remove(this.L); }
}
/** Where the last keeper stood. Touching it lets the ending be chosen, or chosen again. */
export class Sundial implements Prop {
  reach = 70; private g; private t = 0; private L: Light; constructor(private w: World, readonly x: number, readonly y: number, private onUse: () => void) { this.g = w.scene.add.graphics().setDepth(DEPTH.prop); this.L = w.light.add({ x, y: y - 60, r: 420, color: 0xffe0a0, a: 1, flicker: 0.05 }); }
  prompt() { return 'Face the sun'; } use() { this.onUse(); }
  step(dt: number) { this.t += dt; const g = this.g, { x, y } = this; g.clear().fillStyle(0x2c2030, 1).fillRect(x - 13, y - 34, 26, 34).fillStyle(0x4c3848, 1).fillEllipse(x, y - 36, 104, 22).lineStyle(2, 0xffe0a0, 0.9).strokeEllipse(x, y - 38, 92, 16).fillStyle(0xffe8b8, 1).fillTriangle(x - 5, y - 38, x + 7, y - 38, x + 5, y - 74); for (let i = 0; i < 5; i++) { const a = this.t * 0.5 + i * 1.257; g.fillStyle(0xffd890, 0.9).fillCircle(x + Math.cos(a) * 40, y - 92 + Math.sin(a) * 10, 3.4); } if (Math.random() < 0.2) this.w.fx.burst('soul', x + rnd(-40, 40), y - 40, 1, 0xffe0a0); }
  destroy() { this.g.destroy(); this.w.light.remove(this.L); }
}
