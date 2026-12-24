import type Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import type { Hit, World } from '../../core/World';
import { audio } from '../../systems/audio/Audio';
import { Humanoid, idlePose, keyed, pose, runPose, swingPose, type Pose } from '../Humanoid';
import { HOLLOW_LOOK } from '../looks';
import { Enemy } from './Enemy';

type S = 'patrol' | 'chase' | 'guard' | 'windup' | 'slash' | 'second' | 'recover' | 'hop' | 'search' | 'return';
/** Duelist: hides behind a shield, answers mistakes, hops back from pressure, searches when you vanish. */
export class HollowSoldier extends Enemy<S> {
  private rig: Humanoid; private shield: Phaser.GameObjects.Image; private anim = 0; private pause = 0; private guardFor = 1;
  constructor(w: World, x: number, y: number) { super('hollow', w, x, y, 'patrol'); this.rig = new Humanoid(w.scene, HOLLOW_LOOK, 'ho', 'wp_rust', DEPTH.enemy); this.shield = w.scene.add.image(x, y, 'shield').setScale(0.62).setDepth(DEPTH.enemy + 0.1); }
  protected guards(h: Hit) { return (this.st === 'guard' || this.st === 'search' || (this.st === 'chase' && this.aware > 0) || (this.st === 'windup' && (this.counter || this.stT < 0.3))) && h.dir === -this.facing && h.kind !== 'plunge'; }
  /** Set while he draws back behind a raised shield to answer blows. The shield only drops as the blade falls. */
  private counter = false;
  protected armour = 0.85;
  protected think(dt: number) {
    const b = this.body, d = Math.abs(this.dx), near = Math.abs(this.dy) < 90;
    const swing = () => { audio.play('rattle', 0.6, 1.3); this.counter = false; this.go('windup'); };
    switch (this.st) {
      case 'patrol':
        if (this.pause > 0) { this.pause -= dt; this.walk(0, dt); } else { this.walk(this.facing * this.def.speed, dt); if (b.hitWall || !b.floorAhead(this.w.grid, this.facing) || (Math.abs(b.x - this.home.x) > 230 && Math.sign(b.x - this.home.x) === this.facing)) { this.facing = -this.facing as 1 | -1; this.pause = 1 + Math.random(); } }
        if (this.aware) { this.notice(); audio.play('rattle'); this.go('chase'); } break;
      case 'chase': this.facePlayer(); this.walk(this.facing * this.def.chase, dt); if (this.aware < 3) this.go('search'); else if (d < 84 && near) { if (this.cooldown <= 0) swing(); else { this.guardFor = 0.5 + Math.random() * 0.7; this.go('guard'); } } else if (this.w.shots.near(b.x, b.cy, 200)) { this.guardFor = 0.5; this.go('guard'); } break;
      case 'guard': this.facePlayer(); this.walk(d < 60 ? -this.facing * 50 : 0, dt); if (this.stT > this.guardFor || (this.p.act?.k === 'heal' && d < 120)) { if (d < 100 && near) { if (this.cooldown <= 0 || this.bold(0.6)) swing(); else this.go('hop'); } else this.go('chase'); } break;
      case 'windup': this.walk(0, dt); if (this.stT < 0.25) this.facePlayer(); if (this.stT > 0.46) { audio.play('swing', 0.9, 0.8); this.punished = 0; b.vx = this.facing * 290; this.go('slash'); } break;
      case 'slash': this.walk(0, dt); if (this.stT > 0.05 && this.stT < 0.2) this.strike(this.ahead(0, -96, 92, 96), this.def.damage, 300); if (this.stT > 0.34) { if (d < 130 && this.bold(0.55)) { this.facePlayer(); this.go('second'); } else this.go('recover'); } break;
      case 'second': this.walk(0, dt); if (this.stT > 0.2 && this.stT < 0.24) { b.vx = this.facing * 340; audio.play('swing', 0.9, 0.9); } if (this.stT > 0.25 && this.stT < 0.42) this.strike(this.ahead(0, -76, 116, 50), this.def.damage * 1.2, 380); if (this.stT > 0.6) this.go('recover'); break;
      case 'recover': this.walk(0, dt); if (this.stT > 0.55) { this.cooldown = 0.7 + Math.random() * 0.6; if (this.bold(0.35)) this.go('hop'); else this.go('chase'); } break;
      case 'hop': if (this.stT <= dt * 1.5) { this.facePlayer(); if (b.floorAhead(this.w.grid, -this.facing, 90)) { b.vx = -this.facing * 330; b.vy = -260; } } this.walk(b.grounded ? 0 : b.vx, dt, false); if (b.grounded && this.stT > 0.15) this.go('chase'); break;
      case 'search': { const tx = this.lastSeen.x - b.x; this.facing = this.stT > 1.6 && this.stT % 1.2 < 0.6 ? 1 : tx > 0 ? 1 : -1; this.walk(Math.abs(tx) > 20 && this.stT < 2 ? Math.sign(tx) * 95 : 0, dt); if (this.sees()) { this.notice(); this.go('chase'); } else if (this.stT > 3.6) this.go('return'); break; }
      case 'return': { const tx = this.home.x - b.x; this.facing = tx > 0 ? 1 : -1; this.walk(this.facing * this.def.speed, dt); if (Math.abs(tx) < 12 || this.stT > 9 || b.hitWall || !b.floorAhead(this.w.grid, this.facing)) this.go('patrol'); if (this.aware) this.go('chase'); break; }
    }
  }
  private pressure = 0; private punished = 0;
  /** Comes out of a stagger already guarding, so a chain cannot simply be repeated. */
  protected onStagger() { this.go('guard'); this.guardFor = 0.7; this.pressure = 1; }
  /** Raises the shield when struck, and answers a second blow into the shield with a quick counter. */
  protected onTouched(blocked: boolean) {
    if (!blocked) { if (this.st === 'patrol' || this.st === 'chase' || this.st === 'search' || this.st === 'return') { this.facePlayer(); this.guardFor = 0.8; this.go('guard'); }
      // Two blows are the price of a missed swing. After that the shield comes back up.
      else if ((this.st === 'recover' || this.st === 'second') && ++this.punished >= 2) { this.punished = 0; this.facePlayer(); this.guardFor = 0.5; this.cooldown = 0; this.pressure = 1; this.go('guard'); } return; }
    if (this.st === 'windup') return; if (++this.pressure >= 2 || this.bold(0.4)) { this.pressure = 0; this.cooldown = 0; audio.play('rattle', 0.7, 1.6); this.counter = true; this.go('windup'); this.stT = 0.12; }
  }
  private target(dt: number): [Pose, number] {
    if (!this.alive) return [keyed([[0, pose({ t: -24 })], [0.5, pose({ t: 10, rot: -86, y: 26, af: 60, ab: 50 })]], this.dieT), 16];
    if (this.stagger > 0) return [pose({ t: -22, h: -18, af: -30, ab: 60, lf: 24, kf: 30, lb: -12, rot: Math.sin(this.t * 26) * 3 - 6 }), 26];
    const sp = Math.abs(this.body.vx);
    if (this.st === 'windup') return [swingPose('down', Math.min(0.24, this.stT * 0.6), 0.3, 0.6), 18];
    if (this.st === 'slash') return [swingPose('down', 0.32 + this.stT * 1.7, 0.3, 0.6), 60];
    if (this.st === 'second') return [swingPose('thrust', this.stT / 0.6, 0.38, 0.7), 40];
    if (this.st === 'guard') return [pose({ t: 8, af: -30, ef: 60, w: 40, ab: 62, eb: 50, lf: 22, kf: 22, lb: -18, kb: 12, y: 3 }), 22];
    if (!this.body.grounded) return [pose({ t: -8, lf: 40, kf: 60, lb: 10, kb: 40, ab: 50 }), 20];
    if (sp > 14) { this.anim += (sp * dt) / 25; const r = runPose(this.anim, Math.min(0.45, sp / 360)); if (this.aware) { r.ab = 58; r.eb = 48; } r.t += 5; return [r, 24]; }
    return [idlePose(this.t, pose({ t: 11, h: 6, af: 4, ef: 14, w: 10 })), 10];
  }
  protected draw(dt: number) {
    const b = this.body, [p, r] = this.target(dt); this.rig.toward(p, r, dt); this.rig.apply(b.x, b.y + 1, this.facing, 56, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null);
    const a = this.alive ? 1 : Math.max(0, 1.5 - this.dieT * 1.6); this.rig.setAlpha(a);
    const c = this.rig.cur, up = this.alive && this.stagger <= 0 && (this.st === 'guard' || this.st === 'chase' || this.st === 'search' || (this.st === 'windup' && (this.counter || this.stT < 0.3))); this.shield.setVisible(this.alive).setAlpha(a).setPosition(b.x + this.facing * (up ? 25 : 8), b.y - (up ? 50 : 44) + c.y).setScale(0.62 * (up ? 0.75 : 0.9) * this.facing, 0.62).setDepth(DEPTH.enemy + (up ? 0.1 : -0.1));
    if (this.flashT > 0) this.shield.setTintFill(0xffffff); else this.shield.clearTint();
    if (this.alive) { this.w.fx.light.flash(this.rig.headPos.x, this.rig.headPos.y, 90, 0xd890ff, 0.55); if (this.st === 'windup') { this.w.fx.light.flash(this.rig.tip.x, this.rig.tip.y, 90, 0xffb0ff, 0.9); if (this.stT > 0.2 && this.stT < 0.2 + dt * 1.5) this.w.fx.sprite('glow', this.rig.tip.x, this.rig.tip.y, { sx: 0.7, tint: 0xffc0ff, ms: 200 }); } }
  }
  destroy() { super.destroy(); this.rig.destroy(); this.shield.destroy(); }
}
