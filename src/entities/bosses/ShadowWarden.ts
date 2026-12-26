import type Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import type { Hit, HitResult, World } from '../../core/World';
import { WARDEN } from '../../data/enemies';
import { audio } from '../../systems/audio/Audio';
import { blob, curve, linear, poly, radial } from '../../utils/canvas';
import { approach, clamp, rnd, type Rect } from '../../utils/math';
import { Humanoid, idlePose, keyed, pose, runPose, swingPose, type Look, type Pose } from '../Humanoid';
import { PLAYER_LOOK } from '../looks';
import { Keeper, type Arena } from './Keeper';

type S = 'stand' | 'stalk' | 'cutUp' | 'cut' | 'lungeUp' | 'lunge' | 'bowUp' | 'bow' | 'blink' | 'diveUp' | 'dive' | 'landed' | 'flameUp' | 'twins' | 'stunned' | 'shift' | 'settle';
/** The player's own silhouette, crowned and masked. */
const LOOK: Look = { ...PLAYER_LOOK, scale: 1.5, leg: '#0e0a1a', legLit: '#8a5ac0', arm: '#140e24', armLit: '#b078e8', hand: '#cdb0e8',
  drawTorso(g) { g.fillStyle = linear(g, -30, 6, [[0, '#352050'], [1, '#0c0716']]); curve(g, [-10, 5, -9, -12, -12, -25, -5, -32, 6, -32, 12, -25, 10, -10, 10, 5]); g.fill(); g.strokeStyle = '#c890ff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(11, -24); g.quadraticCurveTo(10, -10, 9, 3); g.stroke(); radial(g, 3, -18, 10, [[0, 'rgba(255,150,210,1)'], [0.4, 'rgba(210,50,150,0.75)'], [1, 'rgba(140,20,110,0)']]); },
  drawHead(g) { g.fillStyle = '#e8dcec'; curve(g, [-5, 1, -7, -8, -4, -17, 5, -18, 9, -11, 8, -3, 3, 2]); g.fill(); g.fillStyle = '#160c22'; poly(g, [2, -10, 9, -12, 7, -7]); g.fill(); g.strokeStyle = '#5a3a70'; g.lineWidth = 1; g.beginPath(); g.moveTo(5, -7); g.lineTo(4, 1); g.stroke(); g.fillStyle = '#ff90d0'; blob(g, 5.6, -9.6, 1.4, 1); g.fillStyle = linear(g, -28, 0, [[0, '#3a2456'], [1, '#0c0716']]); curve(g, [-7, 2, -14, -6, -12, -19, -4, -26, 6, -26, 11, -18, 9, -14, 4, -17, 0, -14, -3, -7]); g.fill(); poly(g, [-9, -20, -21, -14, -11, -11]); g.fill(); poly(g, [-10, -12, -19, -2, -8, -4]); g.fill(); g.fillStyle = '#f0a8d8'; poly(g, [-8, -22, -8, -35, -2, -27, 2, -38, 5, -27, 11, -34, 10, -20]); g.fill(); },
  drawSkirt(g) { g.fillStyle = linear(g, -2, 34, [[0, '#24143a'], [1, 'rgba(12,6,22,0.2)']]); g.beginPath(); g.moveTo(-10, -4); g.quadraticCurveTo(-18, 12, -21, 32); g.lineTo(-12, 25); g.lineTo(-8, 35); g.lineTo(-2, 24); g.lineTo(4, 31); g.quadraticCurveTo(8, 10, 10, -4); g.fill(); } };
interface Twin { rig: Humanoid; x: number; dir: 1 | -1; t: number; hit: boolean }
/**
 * Fights with your moves: chains, lunges, arrows, a plunge. Parry is the great equaliser.
 * From the second phase its reflections charge with it, and only the true one casts light.
 */
export class ShadowWarden extends Keeper<S> {
  private rig: Humanoid; private anim = 0; private combo = 0; private next: S = 'cutUp'; private guard = 0; private vis = 1; private twins: Twin[] = []; private pool: Humanoid[] = []; private line: Phaser.GameObjects.Graphics;
  constructor(w: World, x: number, floor: number, arena: Arena) { super(w, WARDEN, x, floor, arena, 50, 122, 'stand', { stun: 'stunned', shift: 'shift', rest: 'settle' }); this.rig = new Humanoid(w.scene, LOOK, 'sw', 'wp_sword', DEPTH.enemy); this.line = w.scene.add.graphics().setDepth(DEPTH.glow); }
  begin() { super.begin(); audio.play('whisper', 1, 0.5); this.wait = 1.9; this.go('settle'); }
  hurtRects(): Rect[] { return !this.alive || !this.awake || this.st === 'blink' ? [] : [{ x: this.body.x - 32, y: this.body.y - 124, w: 64, h: 124 }]; }
  /** Mashing into it while it waits gets blocked and answered. */
  takeHit(h: Hit): HitResult {
    if (this.alive && this.awake && this.st === 'stalk' && h.dir === -this.facing && h.kind === 'melee' && !h.guardBreak && ++this.guard % 3 === 0) { audio.play('parry', 0.6, 1.2); this.w.fx.burst('spark', h.x, h.y, 14, 0xe0a0ff, -h.dir); this.face(); this.combo = 0; this.go('cutUp'); this.stT = 0.1; return 'blocked'; }
    return this.wound(h, 1);
  }
  protected onShift() { this.clearTwins(); }
  private clearTwins() { this.twins.forEach((t) => { t.rig.root.setVisible(false); this.pool.push(t.rig); }); this.twins = []; }
  private weapon(k: string) { this.rig.setWeapon(`wp_${k}`); }
  private box(x: number, y: number, w: number, h: number): Rect { return { x: this.facing > 0 ? this.body.x + x : this.body.x - x - w, y: this.body.y + y, w, h }; }
  private cx(v: number) { return clamp(v, this.arena.l + 50, this.arena.r - 50); }
  private blinkTo(n: S) { this.next = n; audio.play('dash', 0.8, 0.6); this.w.fx.burst('soul', this.body.x, this.body.cy, 18, 0xd080ff); this.go('blink'); }
  private summon(n: number) { for (let i = 0; i < n; i++) { const rig = this.pool.pop() ?? new Humanoid(this.w.scene, LOOK, 'sw', 'wp_spear', DEPTH.enemy - 0.5); rig.setWeapon('wp_spear'); rig.root.setVisible(true); const d = (i % 2 ? -1 : 1) as 1 | -1; this.twins.push({ rig, x: d > 0 ? this.arena.l + 60 : this.arena.r - 60, dir: d, t: -i * 0.5, hit: false }); } }
  private slash(rot: number, up: boolean) { const f = this.facing, im = this.w.fx.sprite('slash', this.body.x + f * 16, this.body.y - 76, { rot: rot * f, sx: 1.25, sy: 1.1, tint: 0xe898ff, ms: 200, to: { rotation: -rot * 0.5 * f } }); im.setFlipX(f < 0).setFlipY(up); }
  protected act(dt: number) {
    const T = this.stT, b = this.body, sp = this.speed, F = this.floor, d = Math.abs(this.p.x - b.x), { fx, shots } = this.w, slow = (r = 1800) => { b.vx = approach(b.vx, 0, r * dt); };
    switch (this.st) {
      case 'stand': break;
      case 'settle': slow(); if (T > this.wait) { this.cd = rnd(0.3, 0.8) / sp; this.go('stalk'); } break;
      case 'stalk': { this.face(); this.weapon('sword'); this.cd -= dt; b.vx = approach(b.vx, d > 170 + Math.sin(this.t * 1.9) * 70 ? this.facing * 205 * sp : d < 120 + Math.sin(this.t * 1.9) * 50 ? -this.facing * 140 : 0, 1000 * dt); if (this.res.crowded(dt, d < 105, true)) { fx.ring(b.x, b.cy, 170, 0xe090ff, 260); this.struck = false; this.hit({ x: b.x - 120, y: b.y - 120, w: 240, h: 120 }, 8, 420, false); this.blinkTo('lungeUp'); break; } if (this.cd <= 0) { const o: [S, number][] = []; if (d < 210) o.push(['cutUp', 5]); o.push(['lungeUp', d > 150 ? 3 : 1], ['diveUp', 2]); if (d > 240) o.push(['bowUp', 3]); if (this.phase >= 2) o.push(['twins', 2.2], ['flameUp', 1.8]); const m = this.pickMove(o); this.combo = m === 'cutUp' ? 1 + this.phase : 0; if (m === 'lungeUp' && d > 330) this.blinkTo('lungeUp'); else { audio.play('warn', 0.6, m === 'cutUp' ? 1.4 : 1); this.go(m); } } break; }
      case 'cutUp': slow(); if (T < 0.24) this.face(); if (T > 0.4 / sp) { audio.play('swing', 1, 0.8); b.vx = this.facing * 420; this.slash(this.combo % 2 ? -0.6 : 0.7, this.combo % 2 === 0); this.go('cut'); } break;
      case 'cut': this.res.crowded(dt, d < 105, false); slow(1500); if (T > 0.03 && T < 0.18) this.hit(this.box(-6, -128, 142, 126), 22, 320, true); if (T > 0.25) { if (--this.combo > 0) { this.go('cutUp'); this.stT = 0.16; } else this.rest(0.55); } break;
      case 'lungeUp': this.weapon('spear'); slow(); if (T < 0.38) this.face(); if (T > 0.56 / sp) { audio.play('dash', 1, 0.8); this.go('lunge'); } break;
      case 'lunge': if (T < 0.3) { b.vx = this.facing * 1050 * sp; this.hit(this.box(-30, -96, 190, 60), 27, 480, true); if (Math.random() < 0.7) fx.sprite('glow', b.x, b.y - 70, { sx: 0.8, sy: 1.6, tint: 0xc070ff, ms: 240, a: 0.6 }); } else slow(4200); if (T > 0.8) this.rest(0.4); break;
      case 'bowUp': this.weapon('bow'); slow(); this.face(); if (T > 0.55 / sp) this.go('bow'); break;
      case 'bow': { slow(); this.face(); const n = 2 + this.phase; if (this.fired < n && T > this.fired * 0.24) { this.fired++; const hx = b.x + this.facing * 40, hy = b.y - 80, a = Math.atan2(this.p.cy - hy, this.p.x + this.p.vx * 0.15 - hx); audio.play('arrow', 1, 0.8); shots.bolt(hx, hy, Math.cos(a) * 900, Math.sin(a) * 900, 17, this); } if (T > n * 0.24 + 0.35) this.rest(0.35); break; }
      case 'blink': b.vx = 0; if (T > 0.36) { const behind = this.next === 'cutUp' ? -this.w.player.facing * 90 : (this.p.x > (this.arena.l + this.arena.r) / 2 ? -1 : 1) * 260; b.x = this.cx(this.p.x + behind); this.face(); fx.burst('soul', b.x, b.cy, 18, 0xd080ff); if (this.next === 'cutUp') this.combo = this.phase; this.go(this.next); } break;
      case 'diveUp': this.weapon('sword'); if (this.at(dt, dt)) { b.vy = -1180; b.grounded = false; audio.play('jump', 1, 0.7); } b.x += clamp((this.p.x - b.x) * 3, -520, 520) * dt; if (T > 0.42) { b.vy = 0; if (T > 0.68 / sp) { audio.play('swingHeavy', 1, 1.2); this.go('dive'); } } break;
      case 'dive': b.vx = 0; b.vy = 1500; this.hit({ x: b.x - 44, y: b.y - 100, w: 88, h: 110 }, 28, 380, false); if (b.grounded && T > 0.02) { audio.play('slam'); fx.shake(15); fx.burst('shard', b.x, F, 18, 0x4a3068); fx.ring(b.x, F - 10, 190, 0xe090ff, 340); for (const s of [-1, 1]) shots.wave(b.x + s * 50, F, s, 500 * sp, 18, 1.2); this.go('landed'); } break;
      case 'landed': slow(); if (T > 0.75 / sp) { if (this.phase === 3 && Math.random() < 0.45) this.blinkTo('cutUp'); else this.rest(0.3); } break;
      case 'flameUp': slow(); this.face(); if (T > 0.6 / sp && !this.fired) { this.fired = 1; audio.play('flame', 1, 0.6); for (let i = 0; i < 3 + this.phase; i++) shots.fire(this.cx(b.x + this.facing * (110 + i * 115)), F, 0.35 + i * 0.11, 15, 2.6); } if (T > 1.2) this.blinkTo('lungeUp'); break;
      case 'twins': slow(); if (T < dt * 1.5) { audio.play('whisper', 1, 0.7); fx.ring(b.x, b.cy, 260, 0xe090ff, 500); this.summon(this.phase === 3 ? 4 : 2); } if (T > (this.phase === 3 ? 1.5 : 0.8)) this.blinkTo('lungeUp'); break;
      case 'stunned': slow(); break; case 'shift': slow(); break;
    }
    for (const t of this.twins) { t.t += dt; if (t.t > 0.75) { t.x += t.dir * 1050 * dt; const r = { x: t.x - 70, y: F - 100, w: 140, h: 70 }; if (!t.hit && this.w.player.alive) { const keep = this.struck; this.struck = false; this.hit(r, 20, 420, true); if (this.struck) t.hit = true; this.struck = keep; } } } const over = this.twins.filter((t) => t.x < this.arena.l - 60 || t.x > this.arena.r + 60 || t.t > 3.5); if (over.length) { over.forEach((t) => { t.rig.root.setVisible(false); this.pool.push(t.rig); }); this.twins = this.twins.filter((t) => !over.includes(t)); }
    if (this.st !== 'dive' && !(this.st === 'diveUp' && T > 0.42)) b.vy = Math.min(b.vy + 2600 * dt, 1400); b.move(this.w.grid, dt); b.x = this.cx(b.x);
  }
  private target(dt: number): [Pose, number] {
    const T = this.stT, S = this.st; if (!this.alive) return [keyed([[0, pose({ t: -18, h: -14 })], [1, pose({ t: 20, h: 20, af: 30, ab: 30, lf: 84, kf: 94, lb: -6, kb: 90, y: 15 })], [2.4, pose({ t: 8, h: -6, af: 60, ef: 80, ab: 20, lf: 84, kf: 94, lb: -6, kb: 90, y: 15 })]], this.dieT), 6]; if (!this.awake) return [idlePose(this.t, pose({ t: 4, h: 8, af: 40, ef: 10, w: -50, ab: 20 })), 6];
    switch (S) {
      case 'cutUp': return [swingPose(this.combo % 2 ? 'down' : 'up', 0.18, 0.28, 0.6), 24]; case 'cut': return [swingPose(this.combo % 2 ? 'down' : 'up', 0.3 + T * 2, 0.28, 0.6), 56]; case 'lungeUp': return [swingPose('thrust', 0.18, 0.28, 0.6), 18]; case 'lunge': return [swingPose('thrust', 0.45 + Math.max(0, T - 0.35), 0.28, 0.6), 50]; case 'bowUp': return [swingPose('shoot', 0.3, 0.45, 0.6), 18]; case 'bow': return [swingPose('shoot', 0.4 + (T % 0.24) * 2, 0.45, 0.6), 26];
      case 'diveUp': case 'dive': return [swingPose('plunge', S === 'dive' ? 0.6 : 0.1, 0.2, 0.8), 26]; case 'landed': return [pose({ t: 28, h: 10, af: 40, w: -30, lf: 78, kf: 94, lb: -10, kb: 80, y: 14 }), 40]; case 'flameUp': return [T < 0.55 ? pose({ t: -14, af: -20, ab: 150, eb: 20 }) : pose({ t: 18, ab: 92, af: -30, lf: 34, lb: -30 }), 24]; case 'twins': case 'shift': return [pose({ t: -12, h: -18, af: 120, ef: 20, w: 20, ab: 116, eb: 20, lf: 14, lb: -14 }), 14]; case 'stunned': return [pose({ t: 24, h: 26, af: 30, ab: 36, w: 0, lf: 84, kf: 94, lb: -6, kb: 90, y: 14 + Math.sin(this.t * 4) }), 12];
    }
    const sp = Math.abs(this.body.vx); if (sp > 20) { this.anim += (sp * dt * Math.sign(this.body.vx) * this.facing) / 38; return [{ ...runPose(this.anim, clamp(sp / 330, 0, 0.7)), w: 10 }, 24]; } return [idlePose(this.t, pose({ t: 4, af: 0, ef: 26, w: 30 })), 12];
  }
  render(dt: number) {
    const b = this.body, [p, r] = this.target(dt), a = this.fade, S = this.st; this.vis += ((S === 'blink' ? 0 : 1) - this.vis) * Math.min(1, dt * 16); this.rig.toward(p, r, dt); this.rig.apply(b.x, b.y + 1, this.facing, 64, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null); this.rig.setAlpha(a * this.vis); const warn = S.endsWith('Up'), light = this.w.fx.light;
    if (this.awake) { light.flash(b.x, b.y - 74, 260, this.alive ? 0xe080d0 : 0xffc890, 0.85 * a * this.vis); if (warn) light.flash(this.rig.tip.x, this.rig.tip.y, 190, 0xffa0e0, 1); if (this.alive && Math.random() < 0.3) this.w.fx.burst('ember', b.x + rnd(-24, 24), b.y - rnd(0, 110), 1, 0xe070c0); } if (!this.alive) this.clearTwins();
    this.line.clear(); for (const t of this.twins) { const wind = t.t < 0.75; t.rig.toward(swingPose('thrust', wind ? 0.18 : 0.5, 0.28, 0.6), wind ? 14 : 40, dt); t.rig.apply(t.x, this.floor + 1, t.dir, 100, dt); t.rig.setAlpha(t.t < 0 ? 0 : wind ? 0.35 : 0.6); if (t.t > 0 && wind) this.line.lineStyle(2 + 26 * t.t, 0xd070ff, 0.12).lineBetween(this.arena.l, this.floor - 66, this.arena.r, this.floor - 66); }
  }
  destroy() { this.rig.destroy(); this.line.destroy(); this.twins.forEach((t) => t.rig.destroy()); this.pool.forEach((q) => q.destroy()); }
}
