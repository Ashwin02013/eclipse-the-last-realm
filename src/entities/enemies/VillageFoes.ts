import { DEPTH } from '../../core/GameConfig';
import type { Hit, HitResult, World } from '../../core/World';
import { audio } from '../../systems/audio/Audio';
import { blob, curve, linear, poly, radial } from '../../utils/canvas';
import { clamp, damp, rnd } from '../../utils/math';
import { Humanoid, idlePose, keyed, pose, runPose, SWINGS, swingPose, type Look, type Pose } from '../Humanoid';
import { HOLLOW_LOOK } from '../looks';
import { Enemy } from './Enemy';

const SHADE_LOOK: Look = {
  ...HOLLOW_LOOK, scale: 1.02, limb: 0.8, leg: '#0c0e1a', legLit: '#5a6aa0', arm: '#10131f', armLit: '#7a8cc8', hand: '#aab8f0',
  drawTorso(g) { g.fillStyle = linear(g, -32, 6, [[0, '#232a48'], [1, '#080a14']]); curve(g, [-8, 6, -8, -12, -13, -24, -6, -32, 6, -32, 12, -24, 8, -10, 8, 6]); g.fill(); g.strokeStyle = '#8a9ce0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(11, -24); g.quadraticCurveTo(8, -8, 7, 4); g.stroke(); },
  drawHead(g) { g.fillStyle = linear(g, -30, 4, [[0, '#2a3258'], [1, '#0a0c18']]); curve(g, [-9, 4, -13, -10, -7, -26, 4, -27, 12, -14, 9, 1]); g.fill(); g.fillStyle = '#04050a'; curve(g, [-1, -2, 0, -15, 7, -18, 10, -9, 7, 0]); g.fill(); g.fillStyle = '#d8e4ff'; blob(g, 5.6, -10, 2.4, 1.3, 0.3); },
  drawSkirt(g) { g.fillStyle = linear(g, -4, 34, [[0, '#161b30'], [1, 'rgba(10,12,24,0)']]); g.beginPath(); g.moveTo(-10, -4); for (let i = 0; i <= 6; i++) g.lineTo(-17 + i * 5, i % 2 ? 36 : 22); g.lineTo(9, -4); g.fill(); },
};
type SS = 'drift' | 'stalk' | 'fade' | 'windup' | 'slash' | 'recoil';
/** Cannot be cut in the dark. Lamplight, flame, a parry or its own attack makes it solid. */
export class Shade extends Enemy<SS> {
  private rig: Humanoid; private anim = 0; private revealed = 0; private vis = 0.35; private told = false;
  constructor(w: World, x: number, y: number) { super('shade', w, x, y, 'drift'); this.rig = new Humanoid(w.scene, SHADE_LOOK, 'sh', 'wp_twins', DEPTH.enemy); this.rig.setWeapon('wp_twins', true); }
  private get solid() { return this.revealed > 0 || this.stagger > 0 || this.st === 'slash' || this.w.lit(this.body.x, this.body.cy); }
  takeHit(h: Hit): HitResult {
    if (h.kind === 'flame' || h.kind === 'slam') this.revealed = 3.5;
    if (!this.solid) { this.w.fx.burst('dust', h.x, h.y, 5, 0x7a8cc8); audio.play('whisper', 0.8, 1.4); this.aware = 4; this.w.futile('shade'); if (!this.told) { this.told = true; this.w.fx.number(this.body.x, this.body.y - 100, 'No light', '#a8b8f0'); } if (this.st === 'stalk' && Math.random() < 0.5) this.go('fade'); return 'immune'; }
    return super.takeHit(h);
  }
  protected think(dt: number) {
    const b = this.body, d = Math.abs(this.dx), lit = this.w.lit(b.x, b.cy); this.revealed -= dt;
    switch (this.st) {
      case 'drift': this.walk(this.facing * this.def.speed, dt); if (b.hitWall || !b.floorAhead(this.w.grid, this.facing) || (Math.abs(b.x - this.home.x) > 170 && Math.sign(b.x - this.home.x) === this.facing)) this.facing = -this.facing as 1 | -1; if (this.aware) { this.notice(); audio.play('whisper'); this.go('stalk'); } break;
      case 'stalk': this.facePlayer(); this.walk(this.facing * this.def.chase * (lit ? 0.6 : 1), dt); if (!this.aware) this.go('drift'); if (d < 88 && Math.abs(this.dy) < 80 && this.cooldown <= 0) { audio.play('whisper', 1, 0.8); this.go('windup'); } else if (!lit && d > 130 && d < 330 && this.cooldown <= 0 && this.bold(0.02)) this.go('fade'); break;
      case 'fade': this.walk(0, dt); if (this.stT > 0.45) { const side = this.p.facing, tx = this.p.body.x - side * 66, ty = this.p.body.y; if (this.p.body.grounded && !this.w.grid.solidPx(tx, ty - 40) && this.w.grid.solidPx(tx, ty + 6)) { b.x = tx; b.y = ty; } this.facePlayer(); this.w.fx.burst('dust', b.x, b.cy, 8, 0x7a8cc8); audio.play('dash', 0.5, 1.3); this.go('windup'); } break;
      case 'windup': this.walk(0, dt); if (this.stT < 0.2) this.facePlayer(); if (this.stT > 0.44) { audio.play('swing', 1, 1.2); b.vx = this.facing * 330; this.go('slash'); } break;
      case 'slash': this.walk(0, dt); if (this.stT > 0.04 && this.stT < 0.24) this.strike(this.ahead(0, -88, 88, 84), this.def.damage, 260); if (this.stT > 0.55) { this.cooldown = 1 + rnd(0, 0.8); this.go('recoil'); } break;
      case 'recoil': this.walk(-this.facing * 150, dt); if (this.stT > 0.45) this.go('stalk'); break;
    }
  }
  protected onStagger() { this.revealed = Math.max(this.revealed, 1.6); this.go('recoil'); }
  private pose2(dt: number): [Pose, number] {
    if (!this.alive) return [keyed([[0, pose({ t: -24 })], [0.6, pose({ t: 30, h: 30, lf: 60, kf: 100, y: 16 })]], this.dieT), 14]; if (this.stagger > 0) return [pose({ t: -22, h: -16, af: -30, ab: 50, lf: 24, kf: 30 }), 24];
    let q: Pose; if (this.st === 'windup') q = swingPose('thrust', Math.min(0.27, this.stT * 0.65), 0.38, 0.6); else if (this.st === 'slash') q = swingPose('down', 0.28 + this.stT * 1.3, 0.3, 0.6); else { const sp = Math.abs(this.body.vx); if (sp > 14) { this.anim += (sp * dt) / 25; return [{ ...runPose(this.anim, 0.4), t: 20 }, 20]; } return [idlePose(this.t, pose({ t: 14, af: 10, ab: 20, eb: 30 })), 10]; } return [{ ...q, ab: q.af - 24, eb: q.ef }, 40];
  }
  protected draw(dt: number) {
    const b = this.body, [p, r] = this.pose2(dt), solid = this.solid; this.vis = damp(this.vis, !this.alive ? Math.max(0, 1 - this.dieT) : this.st === 'fade' ? 0.04 : solid ? 1 : 0.42, 10, dt); this.rig.toward(p, r, dt); this.rig.apply(b.x, b.y + 1 + (solid ? 0 : Math.sin(this.t * 3) * 3 - 3), this.facing, 40, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null); this.rig.setAlpha(this.vis);
    if (this.alive) { this.w.fx.light.flash(this.rig.headPos.x, this.rig.headPos.y, solid ? 130 : 80, solid ? 0xffd8a0 : 0x90a8ff, 0.6); if (!solid && Math.random() < 0.08) this.w.fx.burst('dust', b.x + rnd(-12, 12), b.y - rnd(0, 70), 1, 0x4a5a98); if (this.st === 'windup') this.w.fx.light.flash(this.rig.tip.x, this.rig.tip.y, 110, 0xc8d4ff, 0.9); }
  }
  destroy() { super.destroy(); this.rig.destroy(); }
}

const ARCHER_LOOK: Look = {
  ...HOLLOW_LOOK, scale: 1, leg: '#2a2a28', legLit: '#8a8878', arm: '#3c3a30', armLit: '#b0a888',
  drawTorso(g) { g.fillStyle = linear(g, -32, 6, [[0, '#54503c'], [1, '#25231c']]); curve(g, [-8, 4, -8, -10, -12, -24, -6, -31, 6, -31, 11, -24, 8, -10, 7, 4]); g.fill(); g.strokeStyle = '#8a7a50'; g.lineWidth = 3; g.beginPath(); g.moveTo(-10, -26); g.lineTo(8, -4); g.stroke(); g.fillStyle = '#6a4c34'; poly(g, [-14, -36, -7, -38, -5, -14, -12, -12]); g.fill(); g.strokeStyle = '#d8c8a0'; g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-12 + i * 2.4, -36); g.lineTo(-14 + i * 2.6, -47); g.stroke(); } },
  drawHead(g) { g.fillStyle = '#d6cab4'; curve(g, [-4, 0, -6, -8, -2, -16, 5, -17, 9, -10, 7, -3, 3, 1]); g.fill(); g.fillStyle = '#1a121e'; blob(g, 5, -8.5, 2.6, 3); g.fillStyle = '#eb9dff'; blob(g, 5.4, -8.5, 1.5); g.fillStyle = linear(g, -28, 4, [[0, '#6a6444'], [1, '#33301f']]); curve(g, [-9, 5, -13, -8, -9, -23, 1, -28, 9, -21, 8, -15, 1, -16, -3, -6]); g.fill(); poly(g, [-8, -22, -21, -16, -10, -10]); g.fill(); },
};
type AS = 'watch' | 'hold' | 'aim' | 'loose' | 'hop' | 'kick';
/** Keeps to high ground and distance; the sight line shows where the arrow will go. */
export class HollowArcher extends Enemy<AS> {
  private rig: Humanoid; private anim = 0; private line; private aim = 0;
  constructor(w: World, x: number, y: number) { super('archer', w, x, y, 'watch'); this.rig = new Humanoid(w.scene, ARCHER_LOOK, 'ar', 'wp_bow', DEPTH.enemy); this.line = w.scene.add.graphics().setDepth(DEPTH.glow); }
  protected think(dt: number) {
    const b = this.body, d = Math.abs(this.dx), hx = b.x + this.facing * 24, hy = b.y - 56;
    switch (this.st) {
      case 'watch': this.walk(0, dt); if (this.stT > 2.5 && !this.aware) { this.facing = -this.facing as 1 | -1; this.stT = 0; } if (this.aware) { this.notice(); audio.play('rattle', 0.7, 1.3); this.cooldown = 0.5; this.go('hold'); } break;
      case 'hold': this.facePlayer(); this.walk(d < 200 ? -this.facing * this.def.chase : 0, dt); if (!this.aware) this.go('watch'); else if (d < 80 && Math.abs(this.dy) < 70) this.go(this.bold(0.5) ? 'kick' : 'hop'); else if (this.cooldown <= 0 && this.sees()) this.go('aim'); break;
      case 'aim': this.walk(0, dt); if (this.stT < 0.62) { this.facePlayer(); const tx = this.p.body.x + this.p.body.vx * 0.12 - hx, ty = this.p.body.cy - hy; this.aim = Math.atan2(ty, tx); } if (this.stT > 0.88) { audio.play('arrow', 1, 0.9); this.w.shots.bolt(hx, hy, Math.cos(this.aim) * 860, Math.sin(this.aim) * 860, this.def.damage, this); this.go('loose'); } break;
      case 'loose': this.walk(0, dt); if (this.stT > 0.4) { this.cooldown = 1 + rnd(0, 0.9); this.go('hold'); } break;
      case 'hop': if (this.stT <= dt * 1.5) { this.facePlayer(); const back = b.floorAhead(this.w.grid, -this.facing, 110) ? -this.facing : this.facing; b.vx = back * 360; b.vy = -340; } this.walk(b.grounded ? 0 : b.vx, dt, false); if (b.grounded && this.stT > 0.15) { this.cooldown = Math.min(this.cooldown, 0.2); this.go('hold'); } break;
      case 'kick': this.walk(0, dt); if (this.stT > 0.34 && this.stT < 0.48) this.strike(this.ahead(0, -70, 72, 60), this.def.damage * 0.7, 420); if (this.stT > 0.7) this.go('hop'); break;
    }
  }
  protected onStagger() { this.go('hop'); this.stT = 1; this.cooldown = 0.6; }
  protected draw(dt: number) {
    const b = this.body, S = this.st, sp = Math.abs(b.vx); let p: Pose, r = 16;
    if (!this.alive) p = keyed([[0, pose({ t: -24 })], [0.5, pose({ t: 10, rot: -86, y: 26, af: 60, ab: 50 })]], this.dieT); else if (this.stagger > 0) p = pose({ t: -22, h: -18, af: -30, ab: 60, lf: 24, kf: 30 }); else if (S === 'aim' || S === 'loose') { const q = SWINGS.shoot[S === 'aim' ? 1 : 2], e = S === 'aim' ? (-Math.atan2(Math.sin(this.aim), Math.abs(Math.cos(this.aim))) * 180) / Math.PI : 0; p = { ...q, af: q.af + e, t: q.t - e * 0.2 }; r = 20; } else if (S === 'kick') p = this.stT < 0.32 ? pose({ t: -8, lf: 60, kf: 90 }) : pose({ t: -24, lf: 96, kf: 4, lb: -6, af: 40 }); else if (!b.grounded) p = pose({ t: 6, lf: 50, kf: 70, lb: 10, kb: 50 }); else if (sp > 14) { this.anim += (sp * dt * Math.sign(b.vx) * this.facing) / 25; p = runPose(this.anim, 0.25); } else p = idlePose(this.t, pose({ t: 6, af: 34, ef: 30, w: 0 }));
    this.rig.toward(p, r, dt); this.rig.apply(b.x, b.y + 1, this.facing, 30, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null); this.rig.setAlpha(this.alive ? 1 : Math.max(0, 1.5 - this.dieT * 1.6)); this.line.clear();
    if (this.alive) { this.w.fx.light.flash(this.rig.headPos.x, this.rig.headPos.y, 80, 0xd890ff, 0.5); if (S === 'aim' && this.stagger <= 0) { const x = b.x + this.facing * 24, y = b.y - 56, k = clamp(this.stT / 0.62, 0, 1); let n = 0; while (n < 900 && !this.w.grid.solidPx(x + Math.cos(this.aim) * n, y + Math.sin(this.aim) * n)) n += 16; this.line.lineStyle(this.stT > 0.62 ? 3 : 1.4, 0xff9af0, 0.18 + 0.5 * k).lineBetween(x, y, x + Math.cos(this.aim) * n, y + Math.sin(this.aim) * n); } }
  }
  destroy() { super.destroy(); this.rig.destroy(); this.line.destroy(); }
}

const MOURNER_LOOK: Look = {
  ...HOLLOW_LOOK, scale: 1.12, limb: 0.7, leg: '#1a1626', legLit: '#1a1626', arm: '#2a2438', armLit: '#9a88c0', hand: '#e0d8e8',
  drawTorso(g) { g.fillStyle = linear(g, -32, 6, [[0, '#3c3352'], [1, '#1a1528']]); curve(g, [-9, 6, -9, -10, -10, -25, -3, -31, 5, -30, 10, -24, 9, -8, 10, 6]); g.fill(); radial(g, 1, -16, 9, [[0, 'rgba(140,220,255,0.9)'], [1, 'rgba(80,160,230,0)']]); },
  drawHead(g) { g.fillStyle = '#d8d0dc'; curve(g, [-3, 0, -5, -8, -1, -16, 6, -16, 8, -9, 5, -1]); g.fill(); g.fillStyle = '#241c30'; blob(g, 4.6, -9, 1.4, 3); g.fillStyle = 'rgba(140,210,255,0.8)'; g.fillRect(4, -6, 1.4, 9); g.fillStyle = 'rgba(58,48,84,0.92)'; curve(g, [-10, 16, -15, -4, -10, -24, 2, -29, 11, -20, 9, -14, 0, -15, -4, -2]); g.fill(); g.fillStyle = 'rgba(180,170,210,0.22)'; curve(g, [-3, 8, 0, -16, 10, -19, 13, -4, 9, 9]); g.fill(); },
  drawSkirt(g) { g.fillStyle = linear(g, -6, 64, [[0, '#2c2540'], [0.6, '#1c172c'], [1, 'rgba(24,20,40,0)']]); g.beginPath(); g.moveTo(-11, -6); g.quadraticCurveTo(-22, 26, -20, 62); g.lineTo(18, 62); g.quadraticCurveTo(18, 24, 11, -6); g.fill(); },
};
type MS = 'drift' | 'sing' | 'cast' | 'vanish' | 'arrive' | 'hover';
/** Floating caster: fans of tears, mends the wounded, and will not let you stand close. */
export class Mourner extends Enemy<MS> {
  private rig: Humanoid; private vis = 1; private n = 0;
  constructor(w: World, x: number, y: number) { super('mourner', w, x, y, 'drift'); this.gravity = 0; this.rig = new Humanoid(w.scene, MOURNER_LOOK, 'mo', 'wp_lantern', DEPTH.enemy); this.rig.showWeapon(false); }
  hurtRects() { return this.st === 'vanish' ? [] : super.hurtRects(); }
  protected think(dt: number) {
    const b = this.body, { fx, shots, grid } = this.w; if (this.st !== 'drift') this.facePlayer();
    const to = (x: number, y: number, s: number) => { b.vx = damp(b.vx, clamp((x - b.x) * 1.4, -s, s), 3, dt); b.vy = damp(b.vy, clamp((y - b.y) * 1.4, -s, s), 3, dt); };
    switch (this.st) {
      case 'drift': to(this.home.x + Math.sin(this.t * 0.5) * 60, this.home.y + Math.sin(this.t * 1.3) * 12, 50); if (this.aware) { this.notice(); audio.play('whisper', 1, 0.7); this.cooldown = 0.7; this.go('hover'); } break;
      case 'hover': to(this.p.body.x - this.facing * 260, Math.min(this.home.y, this.p.body.y - 20) + Math.sin(this.t * 1.5) * 16, this.def.chase); if (this.dist < 110) { audio.play('whisper'); this.go('vanish'); } else if (this.cooldown <= 0 && this.sees()) { const hurt = this.w.foes.some((f) => f !== this && f instanceof Enemy && f.alive && f.hp < f.maxHp * 0.7 && Math.hypot(f.body.x - b.x, f.body.y - b.y) < 420); this.go(hurt && this.bold(0.5) ? 'sing' : 'cast'); } else if (!this.aware) this.go('drift'); break;
      case 'cast': to(b.x, b.y, 10); if (this.stT > 0.62 && !this.n) { this.n = 1; audio.play('flame', 0.6, 1.4); const a = Math.atan2(this.dy, this.dx); for (const o of [-0.3, 0, 0.3]) shots.spit(b.x + this.facing * 24, b.y - 60, Math.cos(a + o) * 290, Math.sin(a + o) * 290, this.def.damage, this); } if (this.stT > 1) { this.n = 0; this.cooldown = 1.7 + rnd(0, 0.8); this.go('hover'); } break;
      case 'sing': to(b.x, b.y, 10); if (Math.random() < 0.3) fx.burst('soul', b.x + rnd(-20, 20), b.y - 60, 1, 0x90dcff); if (this.stT > 1.2) { for (const f of this.w.foes) if (f instanceof Enemy && f !== this && f.alive && Math.hypot(f.body.x - b.x, f.body.y - b.y) < 420) { f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.3); f.showBar = 2; fx.ring(f.body.x, f.body.cy, 80, 0x90dcff); } audio.play('heal', 0.7, 0.8); this.cooldown = 2.2; this.go('hover'); } break;
      case 'vanish': b.vx = b.vy = 0; if (this.stT > 0.5) { for (let i = 0; i < 12; i++) { const x = this.p.body.x + (i % 2 ? 1 : -1) * rnd(200, 330), y = this.p.body.y - rnd(0, 60); if (!grid.solidPx(x, y - 10) && !grid.solidPx(x, y - 90) && !grid.solidPx(x - 24, y - 50) && !grid.solidPx(x + 24, y - 50)) { b.x = x; b.y = y; break; } } this.go('arrive'); } break;
      case 'arrive': if (this.stT > 0.3) { this.cooldown = Math.min(this.cooldown, 0.3); this.go('hover'); } break;
    }
  }
  protected onStagger() { this.n = 0; this.go('hover'); this.cooldown = 1; }
  protected draw(dt: number) {
    const b = this.body, S = this.st, up = S === 'cast' || S === 'sing'; this.vis = damp(this.vis, !this.alive ? Math.max(0, 1 - this.dieT) : S === 'vanish' ? 0 : 1, 11, dt);
    const p = this.stagger > 0 ? pose({ t: -20, h: -20, af: -20, ab: 40 }) : up ? pose({ t: -8, h: -18, af: 130 + Math.sin(this.t * 12) * 5, ef: 24, ab: 124, eb: 20 }) : pose({ t: 12, h: 12, af: 34, ef: 70, ab: 30, eb: 74 }); this.rig.toward({ ...p, lf: 4, lb: -4, kf: 10, kb: 14 }, 9, dt); this.rig.apply(b.x, b.y + (this.alive ? Math.sin(this.t * 2) * 5 : 0), this.facing, 10, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null); this.rig.setAlpha(this.vis);
    if (this.alive) this.w.fx.light.flash(b.x, b.y - 60, up ? 300 : 190, 0x90d0ff, (up ? 0.95 : 0.65) * this.vis);
  }
  destroy() { super.destroy(); this.rig.destroy(); }
}
