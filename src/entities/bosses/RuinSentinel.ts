import type Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import type { Hit, HitResult, World } from '../../core/World';
import { SENTINEL } from '../../data/enemies';
import { audio } from '../../systems/audio/Audio';
import { tileCentre } from '../../systems/combat/Shots';
import { blob, curve, linear, paint, poly, radial } from '../../utils/canvas';
import { clamp, damp, easeOut, overlap, type Rect } from '../../utils/math';
import { Keeper, type Arena } from './Keeper';

type S = 'hover' | 'raise' | 'slam' | 'clapUp' | 'clap' | 'beamUp' | 'beam' | 'runes' | 'rain' | 'stunned' | 'shift' | 'settle';
interface Hand { x: number; y: number; tx: number; ty: number; rate: number; rot: number; hp: number; fist: number; dead: number; im: Phaser.GameObjects.Image }
const HAND_HP = 230;
/**
 * A head that floats out of reach and two hands that do not. Break both hands and the head falls.
 * They mend after a while.
 */
export class RuinSentinel extends Keeper<S> {
  private hands: Hand[]; private x: number; private y: number; private head; private eye; private stones: Phaser.GameObjects.Image[] = []; private g: Phaser.GameObjects.Graphics; private use = 0; private beamX = 0; private beamV = 0; private zone: Rect | null = null; private slams = 0;
  constructor(w: World, x: number, floor: number, arena: Arena) {
    super(w, SENTINEL, x, floor, arena, 120, 120, 'settle', { stun: 'stunned', shift: 'shift', rest: 'settle' }); const s = w.scene; this.x = x; this.y = floor - 60;
    paint(s, 'rs_head', 190, 200, (g) => {
      g.translate(95, 100); g.fillStyle = linear(g, -90, 90, [[0, '#d8dccc'], [0.45, '#7c8a88'], [1, '#26323a']]); curve(g, [-50, 78, -72, 20, -66, -46, -34, -84, 34, -84, 66, -46, 72, 20, 50, 78, 0, 94]); g.fill(); g.fillStyle = '#4c5a5e'; poly(g, [-66, -46, -84, -78, -40, -80]); g.fill(); poly(g, [66, -46, 84, -78, 40, -80]); g.fill();
      g.strokeStyle = 'rgba(16,24,30,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -84); g.lineTo(0, -44); g.moveTo(-60, 26); g.quadraticCurveTo(0, 46, 60, 26); g.moveTo(-28, 60); g.lineTo(28, 60); g.moveTo(-52, -20); g.lineTo(-24, -30); g.lineTo(-30, -60); g.stroke(); g.fillStyle = '#0e161c'; g.beginPath(); g.ellipse(0, -8, 40, 23, 0, 0, 7); g.fill(); g.strokeStyle = '#a0f0e8'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 66, 9, 0, 7); g.moveTo(-46, 6); g.lineTo(-58, 40); g.moveTo(46, 6); g.lineTo(58, 40); g.stroke();
      g.fillStyle = '#6c9a7c'; for (let i = 0; i < 8; i++) blob(g, -34 + i * 10, -82 + (i % 2) * 5, 8, 4);
    }, 1.5);
    paint(s, 'rs_eye', 80, 80, (g) => radial(g, 40, 40, 40, [[0, '#fff'], [0.2, '#c8fff8'], [0.5, 'rgba(80,230,220,0.8)'], [1, 'rgba(40,160,180,0)']]), 1);
    paint(s, 'rs_hand', 170, 160, (g) => { g.translate(85, 84); g.fillStyle = linear(g, -70, 70, [[0, '#ccd2c4'], [0.5, '#74827f'], [1, '#28343a']]); curve(g, [-46, 30, -58, -14, -40, -54, 36, -56, 58, -18, 48, 34]); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-52 + i * 26, 18, 23, 48 - Math.abs(i - 1.4) * 5, 9); g.fill(); } g.beginPath(); g.ellipse(58, 4, 14, 34, -0.5, 0, 7); g.fill(); g.strokeStyle = 'rgba(16,24,30,0.65)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-28 + i * 26, 22); g.lineTo(-28 + i * 26, 60); g.stroke(); } g.beginPath(); g.moveTo(-46, 14); g.lineTo(48, 14); g.stroke(); g.strokeStyle = '#a0f0e8'; g.lineWidth = 3; g.beginPath(); g.arc(0, -20, 17, 0, 7); g.moveTo(0, -37); g.lineTo(0, -3); g.stroke(); }, 1.3);
    paint(s, 'rs_stone', 60, 60, (g) => { g.translate(30, 30); g.fillStyle = linear(g, -26, 26, [[0, '#a8b0a4'], [1, '#2c383c']]); curve(g, [-20, 14, -24, -8, -6, -24, 18, -16, 24, 6, 6, 22]); g.fill(); }, 1);
    for (let i = 0; i < 5; i++) this.stones.push(s.add.image(x, floor, 'rs_stone').setScale(0.6 + (i % 3) * 0.24).setDepth(DEPTH.enemy - 1.2));
    this.head = s.add.image(x, this.y, 'rs_head').setScale(1 / 1.5).setDepth(DEPTH.enemy - 1); this.eye = s.add.image(x, this.y, 'rs_eye').setBlendMode('ADD').setDepth(DEPTH.glow); this.g = s.add.graphics().setDepth(DEPTH.glow);
    this.hands = [-1, 1].map((d) => ({ x: x + d * 170, y: floor - 44, tx: x + d * 170, ty: floor - 44, rate: 4, rot: 0, hp: HAND_HP, fist: 0, dead: 0, im: s.add.image(0, 0, 'rs_hand').setScale((d < 0 ? 0.62 : -0.62), 0.62).setDepth(DEPTH.enemy) }));
  }
  begin() { super.begin(); audio.play('gate'); this.wait = 1.8; this.go('settle'); }
  protected get heart() { return { x: this.x, y: this.y }; }
  private low() { return this.st === 'stunned'; }
  hurtRects(): Rect[] { if (!this.alive || !this.awake) return []; const r: Rect[] = this.hands.filter((h) => h.dead <= 0 && h.y > this.floor - 210).map((h) => this.handRect(h)); return [{ x: this.x - 52, y: this.y - 62, w: 104, h: 128 }, ...r]; }
  private handRect(h: Hand): Rect { return { x: h.x - 46, y: h.y - 44, w: 92, h: 88 }; }
  takeHit(h: Hit): HitResult {
    if (!this.awake || !this.alive || this.st === 'shift') return 'immune'; const at: Rect = { x: h.x - 9, y: h.y - 9, w: 18, h: 18 }, hand = this.hands.find((q) => q.dead <= 0 && overlap(this.handRect(q), at));
    if (hand && !this.low()) { const r = this.wound(h, 0.55); hand.hp -= h.dmg * (h.guardBreak ? 1.3 : 1); this.w.fx.burst('shard', h.x, h.y, 5, 0x9aa89c); if (hand.hp <= 0) { hand.dead = 14; audio.play('wall'); this.w.fx.burst('shard', hand.x, hand.y, 34, 0x9aa89c); this.w.fx.shake(10); if (this.alive && this.hands.every((q) => q.dead > 0)) { this.w.fx.number(this.x, this.y - 90, 'Unsupported', '#a0f0e8'); this.stun(4.4); } } return r; }
    return this.wound(h, this.low() ? 1 : 0.8);
  }
  protected onShift() { this.zone = null; this.hands.forEach((h) => { h.dead = Math.min(h.dead, 1.2); }); }
  private cx(v: number) { return clamp(v, this.arena.l + 60, this.arena.r - 60); }
  private free() { const a = this.hands.map((h, i) => ({ i, h })).filter((q) => q.h.dead <= 0); if (!a.length) return -1; a.sort((p, q) => Math.abs(p.h.x - this.p.x) - Math.abs(q.h.x - this.p.x)); return a[0].i; }
  protected act(dt: number) {
    const T = this.stT, sp = this.speed, F = this.floor, { fx, shots } = this.w, low = this.low();
    this.hands.forEach((h, i) => { if (h.dead > 0) { h.dead -= dt; if (h.dead <= 0) { h.hp = HAND_HP; h.x = this.x + (i ? 1 : -1) * 150; h.y = this.y; audio.play('gate', 0.5, 1.4); fx.ring(h.x, h.y, 90, 0xa0f0e8); } } });
    if (!low) { this.x = damp(this.x, this.cx((this.p.x + (this.arena.l + this.arena.r) / 2) / 2 + Math.sin(this.t * 0.6) * 110), 1, dt); this.y = damp(this.y, F - 263 + Math.sin(this.t * 1.5) * 20, 2.4, dt); } else { this.y = Math.min(F - 66, this.y + (T < 0.5 ? 700 * T : 900) * dt); if (this.y >= F - 67 && !this.fired) { this.fired = 1; audio.play('slam'); fx.shake(16); fx.burst('dust', this.x, F, 20, 0xc8d8d0); } }
    if (['hover', 'settle', 'beamUp', 'beam', 'runes', 'rain', 'shift'].includes(this.st)) this.hands.forEach((h, i) => { h.tx = this.x + (i ? 1 : -1) * (170 + Math.sin(this.t * 1.7 + i) * 14); h.ty = Math.min(F - 80, this.y + 100 + Math.cos(this.t * 1.9 + i * 2) * 16); h.rate = 3.4; h.fist = 0; h.rot = 0; });
    switch (this.st) {
      case 'settle': if (T > this.wait) this.go('hover'); break;
      case 'hover': if (T > 0.55 / sp) { const f = this.free(), both = this.hands.every((h) => h.dead <= 0), o: [S, number][] = [['beamUp', 2], ['runes', 2]]; if (f >= 0) o.push(['raise', 5]); if (both) o.push(['clapUp', 2.6]); if (this.phase >= 2) o.push(['rain', 1.6]); const m = this.pickMove(o); if (m === 'raise') { this.use = f; this.slams = this.phase; } audio.play('warn', 0.8, m === 'beamUp' ? 1.3 : 0.8); this.go(m); } break;
      case 'raise': { const h = this.hands[this.use]; if (h.dead > 0) { this.rest(0.2); break; } h.tx = T < 0.55 ? this.cx(this.p.x + this.p.vx * 0.1) : h.tx; h.ty = F - 270; h.rate = 9; h.fist = 1; h.rot = Math.sin(this.t * 44) * 0.05; fx.light.flash(h.tx, F, 170, 0x90fff0, 0.8); if (T > 0.86 / sp) this.go('slam'); break; }
      case 'slam': { const h = this.hands[this.use], k = easeOut(T / 0.14); if (T < 0.16) { h.x = h.tx; h.y = F - 270 + k * 226; h.ty = h.y; this.hit(this.handRect(h), 28, 480, false); } if (this.at(0.14, dt)) { audio.play('slam'); fx.shake(14); fx.burst('shard', h.x, F, 16, 0x8a9a90); fx.burst('dust', h.x, F, 14, 0xc8d8d0); for (const d of [-1, 1]) shots.wave(h.x + d * 50, F, d, 430 * sp, 18, 1); } h.ty = F - 44; h.rate = 30; const stay = this.slams > 1 ? 0.45 : 1.35; if (T > stay) { if (--this.slams > 0 && this.free() >= 0) { const o = 1 - this.use; if (this.hands[o].dead <= 0) this.use = o; this.go('raise'); this.stT = 0.25; } else this.rest(0.4); } break; }
      case 'clapUp': this.hands.forEach((h, i) => { h.tx = i ? this.arena.r - 70 : this.arena.l + 70; h.ty = F - 48; h.rate = 6; h.rot = (i ? 1 : -1) * 0.2; }); if (this.hands.some((h) => h.dead > 0)) { this.rest(0.2); break; } if (T > 1.05 / sp) { this.beamX = this.cx(this.p.x); audio.play('dash', 1, 0.5); this.go('clap'); } break;
      case 'clap': { const v = 760 * sp * dt; let met = true; this.hands.forEach((h, i) => { const goal = this.beamX + (i ? 1 : -1) * 44; if (Math.abs(h.x - goal) > v) { h.x += Math.sign(goal - h.x) * v; met = false; } h.tx = h.x; h.ty = h.y = F - 48; if (h.dead <= 0 && T < 1.4 && !this.struck) this.hit(this.handRect(h), 25, 420, false); if (Math.random() < 0.4) fx.burst('dust', h.x, F, 1, 0xc8d8d0); }); if (met && !this.fired) { this.fired = 1; this.stT = 1.4; audio.play('slam', 1, 1.2); fx.shake(15); fx.ring(this.beamX, F - 48, 190, 0xa0f0e8, 300); shots.spike(tileCentre(this.beamX), F, 0.01, 22); } if (this.stT > 2.5) this.rest(0.4); break; }
      case 'beamUp': if (T < 0.1) { const d = this.p.x > this.x ? -1 : 1; this.beamX = this.cx(this.p.x + d * 330); this.beamV = -d; } fx.light.flash(this.beamX, F, 170, 0x90fff0, 0.9); if (T > 0.9 / sp) { audio.play('flame', 1, 0.5); this.go('beam'); } break;
      case 'beam': { this.beamX += this.beamV * (270 + this.phase * 70) * dt; if (this.phase === 3 && this.at(1.1, dt)) this.beamV = this.p.x > this.beamX ? 1 : -1; this.zone = { x: this.beamX - 20, y: this.y, w: 40, h: F - this.y }; if (T % 0.4 < dt) this.struck = false; this.hit(this.zone, 20, 340, false); fx.burst('ember', this.beamX, F, 2, 0x90fff0); fx.shake(2); if (T > 2.1 || this.beamX < this.arena.l || this.beamX > this.arena.r) { this.zone = null; this.rest(0.5); } break; }
      case 'runes': { const n = 4 + this.phase * 2; if (this.fired < n && T > 0.4 + this.fired * 0.13) { const i = this.fired++, a = this.arena.l + 40, step = (this.arena.r - this.arena.l - 80) / (n - 1); shots.spike(tileCentre(i % 2 === 0 ? this.cx(this.p.x + this.p.vx * 0.2) : a + step * i), F, 0.7 / sp, 18); } if (T > 0.4 + n * 0.13 + 0.8) this.rest(0.2); break; }
      case 'rain': { const n = 7; if (this.fired < n && T > 0.4 + this.fired * 0.17) { const i = this.fired++; shots.shard(this.cx(i % 2 ? this.p.x : this.arena.l + 60 + ((this.arena.r - this.arena.l - 120) * i) / (n - 1)), F, 0.75, 17); } if (T > 2.1) this.rest(0.2); break; }
      case 'stunned': this.hands.forEach((h, i) => { h.tx = this.x + (i ? 1 : -1) * 130; h.ty = F - 40; h.rate = 5; }); if (T > this.stunFor - dt * 2) this.hands.forEach((h) => { h.dead = Math.min(h.dead, 0.4); }); break;
      case 'shift': break;
    }
    if (this.st !== 'beam') this.zone = null; for (const h of this.hands) { h.x = damp(h.x, h.tx, h.rate, dt); h.y = damp(h.y, h.ty, h.rate, dt); } this.body.x = this.x; this.body.y = this.y + 60;
  }
  render(dt: number) {
    const a = this.fade, sleep = !this.awake; if (sleep) { this.y = this.floor - 62; } if (!this.alive) { this.y = Math.min(this.floor - 62, this.y + 260 * dt); this.zone = null; this.hands.forEach((h) => { h.y = Math.min(this.floor - 40, h.y + 420 * dt); }); }
    const shake = this.st === 'shift' ? Math.sin(this.t * 60) * 4 : 0; this.head.setPosition(this.x + shake, this.y).setAlpha(a).setRotation(this.low() || !this.alive ? 0.12 : clamp((this.p.x - this.x) / 3000, -0.12, 0.12)); if (this.flashT > 0) this.head.setTintFill(0xffffff); else if (this.phase === 3 && this.alive) this.head.setTint(0xffd0c0); else this.head.clearTint();
    const l = Math.atan2(this.p.cy - this.y, this.p.x - this.x), hot = this.st === 'beamUp' || this.st === 'beam'; this.eye.setPosition(this.x + Math.cos(l) * 13, this.y - 6 + Math.sin(l) * 6).setScale(hot ? 1.2 : this.low() ? 0.45 + 0.15 * Math.sin(this.t * 14) : 0.72).setAlpha((sleep ? 0.12 : 0.95) * a).setTint(!this.alive ? 0xffe0a0 : this.phase === 3 ? 0xff9a80 : 0xffffff);
    this.hands.forEach((h, i) => { const crack = 1 - h.hp / HAND_HP; h.im.setPosition(h.x, h.y).setVisible(h.dead <= 0).setAlpha(a).setRotation(h.rot).setScale((i ? -0.62 : 0.62) * (h.fist ? 0.86 : 1), 0.62); if (this.flashT > 0 && h.dead <= 0) h.im.setTintFill(0xffffff); else h.im.setTint(crack > 0.66 ? 0xffa890 : crack > 0.33 ? 0xffdcc8 : 0xffffff); if (h.dead <= 0 && !sleep) this.w.fx.light.flash(h.x, h.y, 150, 0x90fff0, 0.6 * a); });
    this.stones.forEach((s, i) => { const o = this.t * 0.7 + i * 1.257, r = 118 + 14 * Math.sin(this.t + i); s.setPosition(this.x + Math.cos(o) * r, this.y + Math.sin(o) * r * 0.45).setAlpha(sleep || this.low() ? 0 : a).setRotation(o).setDepth(DEPTH.enemy + (Math.sin(o) > 0 ? -0.9 : -1.2)); });
    this.g.clear(); if (this.st === 'beamUp') this.g.lineStyle(2.5, 0xa0fff0, 0.35 + 0.35 * Math.sin(this.t * 30)).lineBetween(this.x, this.y, this.beamX, this.floor); if (this.zone) { this.g.lineStyle(38, 0x40d8d0, 0.3).lineBetween(this.x, this.y, this.beamX, this.floor).lineStyle(17, 0xe0fffa, 0.95).lineBetween(this.x, this.y, this.beamX, this.floor); this.w.fx.light.flash(this.beamX, this.floor - 60, 330, 0x90fff0, 1); } this.w.fx.light.flash(this.x, this.y, hot ? 480 : 340, this.alive ? 0x90e8e0 : 0xffe0a0, (sleep ? 0.3 : 0.85) * a);
  }
  destroy() { this.head.destroy(); this.eye.destroy(); this.g.destroy(); this.hands.forEach((h) => h.im.destroy()); this.stones.forEach((s) => s.destroy()); }
}
