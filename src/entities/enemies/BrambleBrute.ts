import { DEPTH } from '../../core/GameConfig';
import type { Hit, HitResult, World } from '../../core/World';
import { audio } from '../../systems/audio/Audio';
import { overlap } from '../../utils/math';
import { Humanoid, idlePose, keyed, pose, runPose, swingPose, type Pose } from '../Humanoid';
import { BRUTE_LOOK } from '../looks';
import { Enemy } from './Enemy';

type S = 'sleep' | 'wake' | 'stalk' | 'slamUp' | 'slam' | 'sweepUp' | 'sweep' | 'rushUp' | 'rush' | 'rest' | 'leapUp' | 'leap' | 'thornsUp' | 'thorns' | 'rage' | 'throwUp';
/** Armoured giant: shrugs off light blows until its poise breaks. It punishes standing behind it, leaps on anyone who keeps away, and loses its temper at half health. */
export class BrambleBrute extends Enemy<S> {
  private rig: Humanoid; private anim = 0; private angry = false; private behind = 0; private again = false; private aim = 0; private threw = false;
  /** Windups are shorter once it is angry. */
  private get k() { return this.angry ? 0.8 : 1; }
  constructor(w: World, x: number, y: number) { super('brute', w, x, y, 'sleep'); this.armour = 0.7; this.rig = new Humanoid(w.scene, BRUTE_LOOK, 'br', 'wp_club', DEPTH.enemy - 1); }
  protected think(dt: number) {
    const b = this.body, d = Math.abs(this.dx), { fx, shots } = this.w;
    // Hiding behind its back is not safe for long.
    this.behind = d < 120 && Math.sign(this.dx) !== this.facing && Math.abs(this.dy) < 110 ? this.behind + dt : Math.max(0, this.behind - dt * 2);
    if (this.behind > 0.75 && (this.st === 'stalk' || this.st === 'rest')) { this.behind = 0; audio.play('rattle', 0.9, 0.7); this.go('thornsUp'); }
    switch (this.st) {
      case 'rage': this.walk(0, dt); this.facePlayer(); if (Math.random() < 0.5) fx.burst('ember', b.x + (Math.random() - 0.5) * 80, b.y - Math.random() * 120, 1, 0xff5030); if (this.stT > 0.8) { this.armour = 0.7; this.cooldown = 0; this.go('leapUp'); } break;
      case 'thornsUp': this.walk(0, dt); if (this.stT > 0.5 * this.k) { audio.play('spike'); fx.burst('shard', b.x, b.cy, 22, 0x6a8a4a); fx.ring(b.x, b.cy, 150, 0xa0d060, 260); this.go('thorns'); } break;
      case 'thorns': this.walk(0, dt); if (this.stT < 0.16) this.strike({ x: b.x - 125, y: b.y - 135, w: 250, h: 140 }, this.def.damage * 0.6, 480, false); if (this.stT > 0.4) this.go('rest'); break;
      case 'leapUp': this.walk(0, dt); this.facePlayer(); if (this.stT > 0.55 * this.k) { let far = Math.max(-430, Math.min(430, this.dx)); for (let i = 0; i < 8 && !this.w.grid.solidPx(b.x + far, b.y + 6); i++) far *= 0.8; /* never off its ledge */ this.aim = far / 0.78; b.vx = this.aim; b.vy = -620; b.grounded = false; audio.play('swingHeavy', 1, 0.7); fx.burst('dust', b.x, b.y, 12, 0xb8c8a8); this.go('leap'); } break;
      case 'leap': b.vx = this.aim; if (this.stT > 0.12 && b.grounded) { b.vx = 0; audio.play('slam', 1, 0.85); fx.shake(16); fx.burst('shard', b.x, b.y, 18, 0x4a4438); fx.burst('dust', b.x, b.y, 16, 0xb8c8a8); this.strike({ x: b.x - 85, y: b.y - 90, w: 170, h: 92 }, this.def.damage, 460, false); for (const s of [-1, 1]) shots.wave(b.x + s * 50, b.y, s, 420, this.def.damage * 0.6, 0.8); this.go('rest'); } else if (this.stT > 2) this.go('rest'); break;
      case 'throwUp': this.walk(0, dt); this.facePlayer(); if (!this.threw && this.stT > 0.5) { this.threw = true; audio.play('swing', 1, 0.7); for (const s of [0.72, 1, 1.28]) shots.lob(b.x + this.facing * 30, b.y - 110, (this.dx / 1.02) * s, -470, this.def.damage * 0.5); } if (this.stT > 0.85) this.go('rest'); break;
      case 'sleep': this.walk(0, dt); if ((this.aware && this.dist < 330) || this.hp < this.maxHp) { this.notice(); audio.play('roar'); fx.shake(6); this.go('wake'); } break;
      case 'wake': this.walk(0, dt); this.facePlayer(); if (this.stT > 0.9) this.go('stalk'); break;
      case 'stalk': this.facePlayer(); this.walk(d > 80 ? this.facing * this.def.chase : 0, dt); if (this.cooldown <= 0 && this.aware && Math.abs(this.dy) < 200) { const far = Math.random(); if (d > 170 && d < 440 && far < 0.4) { audio.play('roar', 0.6, 1.2); this.go('leapUp'); } else if (this.angry && d > 200 && d < 560 && far < 0.65) { this.threw = false; audio.play('roar', 0.5, 1.5); this.go('throwUp'); } else if (d < 120 && this.bold(0.5)) { this.again = this.bold(this.angry ? 0.75 : 0.45); audio.play('roar', 0.5, 1.3); this.go('sweepUp'); } else if (d < 200) { audio.play('roar', 0.6, 1.1); this.go('slamUp'); } else if (d < 460) { audio.play('roar', 0.7); this.go('rushUp'); } } break;
      case 'slamUp': this.walk(0, dt); if (this.stT < 0.35) this.facePlayer(); if (this.stT > 0.72 * this.k) this.go('slam'); break;
      case 'slam': if (this.stT > 0.07 && this.stT < 0.07 + dt * 1.5) { audio.play('slam'); fx.shake(14); const x = b.x + this.facing * 96; fx.burst('shard', x, b.y, 14, 0x4a4438); fx.burst('dust', x, b.y, 12, 0xb8c8a8); shots.wave(x, b.y, 1, 400, this.def.damage * 0.6, 0.75); shots.wave(x, b.y, -1, 400, this.def.damage * 0.6, 0.75); } if (this.stT > 0.05 && this.stT < 0.18) this.strike(this.ahead(20, -110, 130, 110), this.def.damage, 460, false); if (this.stT > 0.3) this.go('rest'); break;
      case 'sweepUp': this.walk(0, dt); if (this.stT > 0.5 * this.k) { audio.play('swingHeavy'); b.vx = this.facing * 240; this.go('sweep'); } break;
      case 'sweep': this.walk(0, dt); if (this.stT > 0.03 && this.stT < 0.2) this.strike(this.ahead(-20, -120, 170, 96), this.def.damage * 0.85, 520); if (this.stT > 0.4) { if (this.again && d < 210) { this.again = false; this.facePlayer(); this.go('sweepUp'); this.stT = 0.16; } else this.go('rest'); } break;
      case 'rushUp': this.walk(0, dt); this.facePlayer(); if (Math.random() < 0.2) fx.burst('dust', b.x - this.facing * 30, b.y, 1, 0xb8c8a8); if (this.stT > 0.65 * this.k) this.go('rush'); break;
      case 'rush': b.vx = this.facing * 430; if (!b.floorAhead(this.w.grid, this.facing, 30)) { b.vx = 0; this.go('rest'); } if (!this.struck && overlap(b.rect(4), this.p.hurtRect())) this.strike(b.rect(4), this.def.damage * 0.8, 520); if (b.hitWall) { audio.play('slam'); fx.shake(12); this.stagger = 2; this.go('rest'); } else if (this.stT > 0.95) this.go('rest'); if (Math.random() < 0.3) fx.burst('dust', b.x, b.y, 2, 0xb8c8a8); break;
      case 'rest': this.walk(0, dt); if (this.stT > (this.angry ? 0.62 : 0.85)) { this.cooldown = (0.35 + Math.random() * 0.5) * this.k; this.go('stalk'); } break;
    }
  }
  /** Once thrown off balance it plants its feet, so heavy weapons cannot keep it helpless. At half health it shakes off everything and rages. */
  private steady = 0; private sore = 0;
  takeHit(h: Hit): HitResult {
    const was = this.hp, r = super.takeHit(this.steady > this.t ? { ...h, poise: h.poise * 0.3 } : h);
    if (r === 'hit' && this.alive && !this.angry && this.hp < this.maxHp * 0.5) { this.angry = true; this.stagger = 0; this.spend(); this.poise = this.def.poise; this.steady = this.t + 5; this.armour = 0.3; audio.play('roar', 1, 0.8); this.w.fx.shake(12); this.w.fx.ring(this.body.x, this.body.cy, 260, 0xff5040, 600); this.w.fx.number(this.body.x, this.body.y - this.body.h - 40, 'Enraged', '#ff8060'); this.go('rage'); }
    // Anyone who only stands and swings is thrown back: the harder they hit, the sooner.
    else if (r === 'hit' && this.alive && this.stagger <= 0 && h.kind !== 'flame') { this.sore += was - this.hp; if (this.sore > 84 && ['stalk', 'rest', 'sweepUp', 'slamUp', 'wake'].includes(this.st)) { this.sore = 0; audio.play('rattle', 0.9, 0.7); this.go('thornsUp'); } }
    return r;
  }
  protected onStagger() { this.steady = this.t + 8; this.sore = 0; this.stagger = Math.min(this.stagger, 1.7); this.go('rest'); }
  private target(dt: number): [Pose, number] {
    const S = this.st;
    if (!this.alive) return [keyed([[0, pose({ t: -20 })], [0.5, pose({ t: 40, lf: 80, kf: 110, lb: 20, kb: 100, y: 12 })], [1.1, pose({ t: 14, rot: 80, y: 24 })]], this.dieT), 9];
    if (this.stagger > 0) return [pose({ t: 34, h: 24, af: 44, ef: 30, ab: 26, eb: 10, w: 16, lf: 60, kf: 90, lb: 0, kb: 80, y: 9 + Math.sin(this.t * 5) }), 12];
    if (S === 'sleep') return [idlePose(this.t * 0.5, pose({ t: 44, h: 34, af: 40, ef: 40, ab: 34, w: 10, lf: 76, kf: 100, lb: 30, kb: 100, y: 12 })), 6];
    if (S === 'wake') return [pose({ t: -18, h: -26, af: -50, ab: 60, lf: 14, lb: -14 }), 8];
    if (S === 'rage') return [pose({ t: -26, h: -34, af: 130 + Math.sin(this.t * 40) * 6, ef: 40, ab: 120, eb: 40, lf: 22, lb: -22 }), 14];
    if (S === 'thornsUp') return [pose({ t: 46, h: 30, af: 60, ef: 90, ab: 50, eb: 90, w: 10, lf: 60, kf: 90, lb: 10, kb: 80, y: 12 + Math.sin(this.t * 60) }), 14]; if (S === 'thorns') return [pose({ t: -14, h: -20, af: 100, ab: -70, lf: 24, lb: -24 }), 40];
    if (S === 'leapUp') return [pose({ t: 40, h: -10, af: -30, ab: -40, lf: 74, kf: 110, lb: 30, kb: 100, y: 16 }), 14]; if (S === 'leap') return [pose({ t: this.body.vy < 0 ? -10 : 24, h: -10, af: 190, ef: 16, w: 10, ab: 176, eb: 20, lf: 60, kf: 80, lb: 10, kb: 70 }), 16];
    if (S === 'throwUp') return [swingPose('down', Math.min(0.9, this.stT * 1.25), 0.5, 0.75), 20];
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
    if (this.alive) { const up = this.st === 'slamUp' || this.st === 'sweepUp' || this.st === 'rushUp' || this.st === 'leapUp' || this.st === 'thornsUp' || this.st === 'throwUp'; this.w.fx.light.flash(b.x + this.facing * 10, b.y - 96, up ? 230 : 140, this.stagger > 0 ? 0xffd080 : this.angry ? 0xff5040 : 0xd080ff, up ? 0.95 : 0.6); }
  }
  destroy() { super.destroy(); this.rig.destroy(); }
}
