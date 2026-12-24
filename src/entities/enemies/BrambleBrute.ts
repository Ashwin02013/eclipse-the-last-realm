import { DEPTH } from '../../core/GameConfig';
import type { World } from '../../core/World';
import { audio } from '../../systems/audio/Audio';
import { overlap } from '../../utils/math';
import { Humanoid, idlePose, keyed, pose, runPose, swingPose, type Pose } from '../Humanoid';
import { BRUTE_LOOK } from '../looks';
import { Enemy } from './Enemy';

type S = 'sleep' | 'wake' | 'stalk' | 'slamUp' | 'slam' | 'sweepUp' | 'sweep' | 'rushUp' | 'rush' | 'rest';
/** Armoured giant: shrugs off light blows until its poise breaks. Tired after every big swing. */
export class BrambleBrute extends Enemy<S> {
  private rig: Humanoid; private anim = 0;
  constructor(w: World, x: number, y: number) { super('brute', w, x, y, 'sleep'); this.armour = 0.7; this.rig = new Humanoid(w.scene, BRUTE_LOOK, 'br', 'wp_club', DEPTH.enemy - 1); }
  protected think(dt: number) {
    const b = this.body, d = Math.abs(this.dx), { fx, shots } = this.w;
    switch (this.st) {
      case 'sleep': this.walk(0, dt); if ((this.aware && this.dist < 330) || this.hp < this.maxHp) { this.notice(); audio.play('roar'); fx.shake(6); this.go('wake'); } break;
      case 'wake': this.walk(0, dt); this.facePlayer(); if (this.stT > 0.9) this.go('stalk'); break;
      case 'stalk': this.facePlayer(); this.walk(d > 80 ? this.facing * this.def.chase : 0, dt); if (this.cooldown <= 0 && this.aware && Math.abs(this.dy) < 200) { if (d < 120 && this.bold(0.5)) { audio.play('roar', 0.5, 1.3); this.go('sweepUp'); } else if (d < 200) { audio.play('roar', 0.6, 1.1); this.go('slamUp'); } else if (d < 460) { audio.play('roar', 0.7); this.go('rushUp'); } } break;
      case 'slamUp': this.walk(0, dt); if (this.stT < 0.35) this.facePlayer(); if (this.stT > 0.72) this.go('slam'); break;
      case 'slam': if (this.stT > 0.07 && this.stT < 0.07 + dt * 1.5) { audio.play('slam'); fx.shake(14); const x = b.x + this.facing * 96; fx.burst('shard', x, b.y, 14, 0x4a4438); fx.burst('dust', x, b.y, 12, 0xb8c8a8); shots.wave(x, b.y, 1, 400, this.def.damage * 0.6, 0.75); shots.wave(x, b.y, -1, 400, this.def.damage * 0.6, 0.75); } if (this.stT > 0.05 && this.stT < 0.18) this.strike(this.ahead(20, -110, 130, 110), this.def.damage, 460, false); if (this.stT > 0.3) this.go('rest'); break;
      case 'sweepUp': this.walk(0, dt); if (this.stT > 0.5) { audio.play('swingHeavy'); b.vx = this.facing * 240; this.go('sweep'); } break;
      case 'sweep': this.walk(0, dt); if (this.stT > 0.03 && this.stT < 0.2) this.strike(this.ahead(-20, -120, 170, 96), this.def.damage * 0.85, 520); if (this.stT > 0.4) this.go('rest'); break;
      case 'rushUp': this.walk(0, dt); this.facePlayer(); if (Math.random() < 0.2) fx.burst('dust', b.x - this.facing * 30, b.y, 1, 0xb8c8a8); if (this.stT > 0.65) this.go('rush'); break;
      case 'rush': b.vx = this.facing * 430; if (!b.floorAhead(this.w.grid, this.facing, 30)) { b.vx = 0; this.go('rest'); } if (!this.struck && overlap(b.rect(4), this.p.hurtRect())) this.strike(b.rect(4), this.def.damage * 0.8, 520); if (b.hitWall) { audio.play('slam'); fx.shake(12); this.stagger = 2; this.go('rest'); } else if (this.stT > 0.95) this.go('rest'); if (Math.random() < 0.3) fx.burst('dust', b.x, b.y, 2, 0xb8c8a8); break;
      case 'rest': this.walk(0, dt); if (this.stT > 1.05) { this.cooldown = 0.5 + Math.random() * 0.7; this.go('stalk'); } break;
    }
  }
  protected onStagger() { this.go('rest'); }
  private target(dt: number): [Pose, number] {
    const S = this.st;
    if (!this.alive) return [keyed([[0, pose({ t: -20 })], [0.5, pose({ t: 40, lf: 80, kf: 110, lb: 20, kb: 100, y: 12 })], [1.1, pose({ t: 14, rot: 80, y: 24 })]], this.dieT), 9];
    if (this.stagger > 0) return [pose({ t: 34, h: 24, af: 44, ef: 30, ab: 26, eb: 10, w: 16, lf: 60, kf: 90, lb: 0, kb: 80, y: 9 + Math.sin(this.t * 5) }), 12];
    if (S === 'sleep') return [idlePose(this.t * 0.5, pose({ t: 44, h: 34, af: 40, ef: 40, ab: 34, w: 10, lf: 76, kf: 100, lb: 30, kb: 100, y: 12 })), 6];
    if (S === 'wake') return [pose({ t: -18, h: -26, af: -50, ab: 60, lf: 14, lb: -14 }), 8];
    if (S === 'slamUp') return [pose({ t: -22, h: 10, af: 196, ef: 24, w: 10, ab: 176, eb: 30, lf: 26, kf: 16, lb: -20, kb: 10, rot: Math.sin(this.t * 50) * Math.min(1.4, this.stT * 2) }), 11];
    if (S === 'slam') return [pose({ t: 40, h: -16, af: 56, ef: 0, w: -6, ab: 48, eb: 0, lf: 52, kf: 56, lb: -30, kb: 20, y: 9 }), 46];
    if (S === 'sweepUp') return [swingPose('thrust', 0.1, 0.4, 0.7), 12]; if (S === 'sweep') return [swingPose('up', 0.4 + this.stT * 1.4, 0.4, 0.75), 30];
    if (S === 'rushUp') return [pose({ t: 32, h: -30, af: -40, ab: -30, lf: 40, kf: 50, lb: -30, y: 6 + Math.sin(this.t * 40) }), 12];
    const sp = Math.abs(this.body.vx); if (S === 'rush') { this.anim += (sp * dt) / 38; return [{ ...runPose(this.anim, 0.8), t: 38 }, 26]; }
    if (S === 'rest') return [idlePose(this.t * 2.4, pose({ t: 28, h: 14, af: 34, ef: 30, ab: 20, w: 20, lf: 26, kf: 30, lb: -10, kb: 20, y: 5 })), 8];
    if (sp > 8) { this.anim += (sp * dt) / 34; return [{ ...runPose(this.anim, 0.28), t: 16 }, 16]; } return [idlePose(this.t, pose({ t: 14, af: 16, ab: 16, w: 40 })), 8];
  }
  protected draw(dt: number) {
    const b = this.body, [p, r] = this.target(dt); this.rig.toward(p, r, dt); this.rig.apply(b.x, b.y + 1, this.facing, 52, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null); this.rig.setAlpha(this.alive ? 1 : Math.max(0, 2 - this.dieT * 1.3));
    if (this.alive) { const up = this.st === 'slamUp' || this.st === 'sweepUp' || this.st === 'rushUp'; this.w.fx.light.flash(b.x + this.facing * 10, b.y - 96, up ? 230 : 140, this.stagger > 0 ? 0xffd080 : 0xd080ff, up ? 0.95 : 0.6); }
  }
  destroy() { super.destroy(); this.rig.destroy(); }
}
