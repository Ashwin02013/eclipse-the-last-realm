import type Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import type { World } from '../../core/World';
import { audio } from '../../systems/audio/Audio';
import { blob, linear, paint, poly } from '../../utils/canvas';
import { damp } from '../../utils/math';
import { Enemy } from './Enemy';

type S = 'drift' | 'orbit' | 'aim' | 'spit' | 'dive' | 'rise' | 'dodge';
/** Flying harrier: keeps its distance, spits, dives when you stand still, slips aside from arrows. */
export class Gloomwing extends Enemy<S> {
  private c: Phaser.GameObjects.Container; private wl: Phaser.GameObjects.Image; private wr: Phaser.GameObjects.Image; private bd: Phaser.GameObjects.Image; private side = 1; private next: 'spit' | 'dive' = 'spit'; private aim = { x: 0, y: 1 }; private roll = 0;
  constructor(w: World, x: number, y: number) {
    super('gloomwing', w, x, y - 40, 'drift'); this.gravity = 0; this.home.y = y - 40; const s = w.scene;
    paint(s, 'gw_wing', 80, 60, (g) => { g.fillStyle = linear(g, 0, 60, [[0, '#8a6ac0'], [0.4, '#3b2a5c'], [1, '#150f26']]); g.beginPath(); g.moveTo(4, 34); g.quadraticCurveTo(26, -4, 78, 4); g.quadraticCurveTo(64, 18, 66, 32); g.quadraticCurveTo(52, 26, 46, 44); g.quadraticCurveTo(34, 34, 24, 50); g.quadraticCurveTo(16, 40, 4, 40); g.fill(); g.strokeStyle = '#c4a4f0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(4, 34); g.quadraticCurveTo(26, -4, 78, 4); g.moveTo(14, 24); g.lineTo(46, 42); g.moveTo(26, 14); g.lineTo(66, 30); g.stroke(); }, 2);
    paint(s, 'gw_body', 60, 60, (g) => { g.translate(30, 30); g.fillStyle = '#2a1e40'; poly(g, [-6, 10, 0, 30, 6, 10]); g.fill(); poly(g, [-10, -8, -16, -24, -3, -14]); g.fill(); poly(g, [10, -8, 16, -24, 3, -14]); g.fill(); g.fillStyle = linear(g, -14, 16, [[0, '#5a4488'], [1, '#1c142e']]); blob(g, 0, 0, 13, 15); g.fillStyle = '#ffa0f8'; blob(g, -5, -3, 3.2, 4.4, 0.3); blob(g, 5, -3, 3.2, 4.4, -0.3); g.fillStyle = '#fff'; blob(g, -4.4, -4, 1, 1.6); blob(g, 5.4, -4, 1, 1.6); }, 2);
    this.wl = s.add.image(-6, -2, 'gw_wing').setOrigin(0.05, 0.6).setFlipX(true).setOrigin(0.95, 0.6).setScale(0.5); this.wr = s.add.image(6, -2, 'gw_wing').setOrigin(0.05, 0.6).setScale(0.5); this.bd = s.add.image(0, 0, 'gw_body').setScale(0.5);
    this.c = s.add.container(x, y, [this.wl, this.wr, this.bd]).setDepth(DEPTH.enemy);
  }
  private fly(tx: number, ty: number, sp: number, dt: number, rate = 3.5) { const b = this.body, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 60); b.vx = damp(b.vx, (dx / d) * sp * k, rate, dt); b.vy = damp(b.vy, (dy / d) * sp * k, rate, dt); }
  protected think(dt: number) {
    const b = this.body, p = this.p.body; this.facing = this.dx > 0 ? 1 : -1;
    if ((this.st === 'orbit' || this.st === 'aim') && this.cooldown < 0.8 && this.w.shots.near(b.x, b.cy, 150) && this.bold(0.03)) { b.vy = this.dy > 0 ? -430 : 430; this.roll = 6.28; this.go('dodge'); }
    switch (this.st) {
      case 'drift': this.fly(this.home.x + Math.sin(this.t * 0.7) * 90, this.home.y + Math.sin(this.t * 1.7) * 26, this.def.speed, dt); if (this.aware) { this.notice(); audio.play('screech', 0.8); this.cooldown = 0.7; this.go('orbit'); } break;
      case 'orbit': { this.fly(p.x + this.side * 210 + Math.sin(this.t * 1.3) * 40, p.y - 190 + Math.sin(this.t * 2.1) * 30, this.def.chase, dt); if (b.hitWall) this.side *= -1; if (!this.aware) this.go('drift'); if (this.cooldown <= 0 && this.dist < 380 && this.sees()) { this.next = this.bold(0.45) && Math.abs(this.dx) < 300 ? 'dive' : 'spit'; audio.play('screech', 0.7, this.next === 'dive' ? 0.8 : 1.3); this.go('aim'); } break; }
      case 'aim': b.vx = damp(b.vx, -this.facing * 50, 6, dt); b.vy = damp(b.vy, -60, 6, dt); if (this.stT > (this.next === 'dive' ? 0.55 : 0.4)) { const d = this.dist || 1; this.aim = { x: this.dx / d, y: this.dy / d }; if (this.next === 'dive') { audio.play('dash', 0.8, 0.8); this.go('dive'); } else { audio.play('flame', 0.5, 1.5); this.w.shots.spit(b.x + this.aim.x * 18, b.cy + this.aim.y * 18, this.aim.x * 330, this.aim.y * 330, this.def.damage, this); b.vx = -this.aim.x * 150; b.vy = -this.aim.y * 150; this.go('spit'); } } break;
      case 'spit': b.vx = damp(b.vx, 0, 5, dt); b.vy = damp(b.vy, 0, 5, dt); if (this.stT > 0.4) { this.cooldown = 1.7 + Math.random(); this.side = Math.random() < 0.4 ? -this.side : this.side; this.go('orbit'); } break;
      case 'dive': b.vx = this.aim.x * 640; b.vy = this.aim.y * 640; this.strike(b.rect(5), this.def.damage * 1.25, 300); if (this.stT > 0.55 || b.grounded || b.hitWall || this.struck) this.go('rise'); break;
      case 'rise': this.fly(b.x - this.facing * 60, p.y - 210, 240, dt, 4); if (this.stT > 0.9) { this.cooldown = 1.6; this.go('orbit'); } break;
      case 'dodge': b.vy = damp(b.vy, 0, 4, dt); if (this.stT > 0.35) this.go('orbit'); break;
    }
  }
  protected onStagger() { this.go('rise'); this.gravity = 0; }
  onParried() { super.onParried(); this.body.vy = 160; }
  protected draw(dt: number) {
    const b = this.body, dive = this.st === 'dive', aim = this.st === 'aim', a = this.alive ? 1 : Math.max(0, 1 - this.dieT * 1.5), f = dive ? 0.9 : aim ? -0.5 + Math.sin(this.t * 40) * 0.12 : Math.sin(this.t * (this.stagger > 0 ? 34 : 13)) * 0.62; this.roll = damp(this.roll, 0, 7, dt);
    this.wl.setRotation(-f).setScale(0.5, 0.5 * (dive ? 0.6 : 1)); this.wr.setRotation(f).setScale(0.5, 0.5 * (dive ? 0.6 : 1));
    this.c.setPosition(b.x, b.cy).setAlpha(a).setRotation(this.roll + (this.alive ? b.vx * 0.0009 : this.dieT * 6)); if (this.flashT > 0) this.c.each((o: Phaser.GameObjects.Image) => o.setTintFill(0xffffff)); else this.c.each((o: Phaser.GameObjects.Image) => (aim && this.stT > 0.15 ? o.setTint(0xffa0f0) : o.clearTint()));
    if (this.alive) this.w.fx.light.flash(b.x, b.cy, aim ? 170 : 110, 0xe080ff, aim ? 0.9 : 0.6);
  }
  destroy() { super.destroy(); this.c.destroy(); }
}
