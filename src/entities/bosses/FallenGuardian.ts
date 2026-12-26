import type Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import type { Hit, HitResult, World } from '../../core/World';
import { GUARDIAN } from '../../data/enemies';
import { audio } from '../../systems/audio/Audio';
import { Body } from '../../systems/physics/Body';
import { blob, curve, linear, paint, poly, radial } from '../../utils/canvas';
import { approach, clamp, overlap, pick, rnd, smooth, type Rect } from '../../utils/math';
import { gainXp } from '../enemies/Enemy';
import { Humanoid, idlePose, keyed, pose, runPose, swingPose, type Look, type Pose } from '../Humanoid';
import type { Boss } from './Boss';
import { Resolve } from './Resolve';

type S = 'dormant' | 'intro' | 'stalk' | 'bashUp' | 'bash' | 'hammerUp' | 'hammer' | 'sweepUp' | 'sweep' | 'throwUp' | 'thrown' | 'toll' | 'emberUp' | 'ember' | 'heaveUp' | 'heave' | 'stunned' | 'shift' | 'settle' | 'dying' | 'gone';
const LOOK: Look = {
  scale: 2.35, thigh: 18, shin: 18, torso: 32, upper: 16, fore: 16, limb: 1.45,
  leg: '#2c2f3a', legLit: '#8f97ac', arm: '#363a48', armLit: '#a8b2c8', hand: '#1c1e28',
  drawTorso(g) {
    g.fillStyle = linear(g, -40, 6, [[0, '#5f6678'], [0.5, '#363b4a'], [1, '#191b25']]); curve(g, [-13, 6, -15, -10, -20, -26, -10, -37, 8, -37, 19, -27, 15, -9, 12, 6]); g.fill();
    g.strokeStyle = '#c4cde0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-18, -27); g.quadraticCurveTo(-8, -37, 8, -36); g.moveTo(15, -24); g.quadraticCurveTo(13, -8, 11, 3); g.stroke(); g.strokeStyle = '#14161e'; g.lineWidth = 1.6; for (const y of [-20, -12, -4]) { g.beginPath(); g.moveTo(-14, y); g.quadraticCurveTo(0, y + 4, 14, y - 1); g.stroke(); }
    g.fillStyle = '#6d3a34'; g.beginPath(); g.moveTo(-9, -34); g.lineTo(5, -34); g.lineTo(3, 6); g.lineTo(-7, 6); g.fill(); g.fillStyle = '#d8a860'; g.beginPath(); g.moveTo(-6, -22); g.quadraticCurveTo(-2, -32, 2, -22); g.lineTo(4, -17); g.lineTo(-8, -17); g.fill();
    g.fillStyle = '#4a5062'; curve(g, [-24, -20, -21, -35, -8, -38, -5, -28, -12, -19]); g.fill(); g.strokeStyle = '#c4cde0'; g.lineWidth = 1; g.beginPath(); g.moveTo(-23, -25); g.quadraticCurveTo(-18, -37, -8, -36); g.stroke();
  },
  drawHead(g) {
    g.fillStyle = linear(g, -26, 6, [[0, '#747c90'], [1, '#2a2d3a']]); curve(g, [-9, 5, -11, -8, -8, -21, 2, -25, 11, -17, 12, -4, 8, 6]); g.fill(); g.fillStyle = '#07080e'; g.fillRect(1, -11, 11, 3); g.fillRect(5, -8, 2.4, 10); g.fillStyle = '#e6a0ff'; g.fillRect(4, -10.6, 5, 2);
    g.fillStyle = '#d8a860'; poly(g, [-9, -19, -6, -31, -1, -23, 3, -33, 6, -22, 12, -27, 10, -16]); g.fill(); g.strokeStyle = '#d0d8ea'; g.lineWidth = 1; g.beginPath(); g.moveTo(-9, -12); g.quadraticCurveTo(-7, -21, 1, -23); g.stroke();
  },
  drawSkirt(g) { g.fillStyle = linear(g, -4, 30, [[0, '#3e424f'], [1, '#1a1c26']]); for (let i = 0; i < 4; i++) { poly(g, [-14 + i * 7, -4, -7 + i * 7, -4, -6 + i * 7.6, 22, -17 + i * 7.6, 20]); g.fill(); } g.strokeStyle = '#8f97ac'; g.lineWidth = 0.8; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-14 + i * 7, -4); g.lineTo(-17 + i * 7.6, 20); g.stroke(); } },
};
function textures(s: Phaser.Scene) {
  paint(s, 'gd_shield', 100, 150, (g) => { g.fillStyle = linear(g, 0, 150, [[0, '#7a8296'], [0.5, '#454b5c'], [1, '#1e212c']]); curve(g, [10, 10, 50, 0, 90, 10, 92, 80, 50, 148, 8, 80]); g.fill(); g.strokeStyle = '#d8a860'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#d8a860'; g.beginPath(); g.moveTo(32, 62); g.quadraticCurveTo(50, 14, 68, 62); g.lineTo(76, 78); g.lineTo(24, 78); g.fill(); blob(g, 50, 86, 7); g.strokeStyle = 'rgba(10,10,16,0.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(80, 20); g.lineTo(62, 50); g.lineTo(72, 74); g.lineTo(54, 108); g.stroke(); }, 1.5);
  paint(s, 'gd_hammer', 100, 100, (g) => { g.translate(50, 16); g.strokeStyle = '#3a2c28'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 46); g.stroke(); const gr = g.createLinearGradient(-20, 0, 20, 0); gr.addColorStop(0, '#3a2a1c'); gr.addColorStop(0.4, '#d8a860'); gr.addColorStop(1, '#5a4026'); g.fillStyle = gr; g.beginPath(); g.moveTo(-8, 40); g.quadraticCurveTo(-13, 54, -19, 72); g.lineTo(19, 72); g.quadraticCurveTo(13, 54, 8, 40); g.fill(); g.fillStyle = '#ffe0a0'; g.fillRect(-17, 65, 34, 2); radial(g, 0, 74, 12, [[0, 'rgba(255,190,90,0.9)'], [1, 'rgba(255,120,40,0)']]); }, 3);
}
/**
 * A wall with a man behind it. Blows from the front ring off the shield: go around, break the guard,
 * parry the bash, or ring a chapel bell while he stands near it.
 */
export class FallenGuardian implements Boss {
  body: Body; alive = true; open = false; hp: number; maxHp: number; phase = 1; st: S = 'dormant'; stT = 0; t = 0; facing: 1 | -1 = -1; onDefeated = () => {}; onPhase: (n: number) => void = () => {};
  private rig: Humanoid; private shield: Phaser.GameObjects.Image; private heart: Phaser.GameObjects.Image; private struck = false; private cd = 1; private last = ''; private guard = 160; private anim = 0; private flashT = 0; private hasShield = true; private fired = 0; private rest = 0.5; private stunFor = 2; private told = false; private turnT = 0;
  constructor(private w: World, x: number, private floor: number, private arena: { l: number; r: number }) {
    const s = w.scene; textures(s); this.body = new Body(x, floor, 96, 186); this.maxHp = this.hp = Math.round(GUARDIAN.hp * run.rules.enemyHp); this.res = new Resolve(this.maxHp); this.rig = new Humanoid(s, LOOK, 'gd', 'gd_hammer', DEPTH.enemy);
    this.shield = s.add.image(x, floor, 'gd_shield').setDepth(DEPTH.enemy + 0.2); this.heart = s.add.image(x, floor, 'glow').setBlendMode('ADD').setDepth(DEPTH.glow).setTint(0xe090ff);
  }
  private res: Resolve; private from = 0; private to = 0;
  private go(s: S) { this.st = s; this.stT = 0; this.struck = false; this.fired = 0; this.open = s === 'stunned'; }
  private get p() { return this.w.player.body; }
  private get speed() { return [1, 1.14, 1.28][this.phase - 1] * (0.85 + 0.15 * run.rules.aggression); }
  private face() { this.facing = this.p.x > this.body.x ? 1 : -1; }
  begin() { if (this.st === 'dormant') this.go('intro'); }
  ignite() { /* iron does not burn */ }
  hurtRects(): Rect[] { return !this.alive || this.st === 'dormant' || this.st === 'intro' ? [] : [{ x: this.body.x - 46, y: this.body.y - 186, w: 92, h: 186 }]; }
  private get guarding() { return this.hasShield && ['stalk', 'settle', 'bashUp', 'bash', 'toll'].includes(this.st); }
  private want() { return this.hp < this.maxHp * 0.33 ? 3 : this.hp < this.maxHp * 0.67 ? 2 : 1; }

  takeHit(h: Hit): HitResult {
    if (!this.alive || this.st === 'shift') return 'immune'; const { fx } = this.w, front = h.dir === -this.facing, stunned = this.st === 'stunned';
    if (this.guarding && front && h.kind !== 'plunge') {
      this.guard -= h.guardBreak ? h.poise * 1.6 : h.poise * 0.35; audio.play('block', 1, 0.7); fx.burst('spark', h.x, h.y, 12, 0xd8e0f0, -h.dir); if (!this.told) { this.told = true; fx.number(this.body.x, this.body.y - 210, 'Shielded', '#c8d4f0'); }
      if (this.guard <= 0) { fx.number(this.body.x, this.body.y - 210, 'Guard broken', '#ffd080'); this.stun(1.9); } else if (this.st === 'stalk') this.cd -= 0.25; return 'blocked';
    }
    const dmg = Math.round(h.dmg * (stunned ? 1.35 : 1)); this.hp -= dmg; this.flashT = 0.07; fx.impact(h.x, h.y, h.dir, stunned ? 0xffc0ff : 0xffe0b0, h.crit ? 6 : 3); fx.burst('shard', h.x, h.y, 3, 0x9aa4ba); audio.play(h.crit ? 'crit' : h.poise > 40 ? 'hitHeavy' : 'hit'); if (this.w.scene.registry.get('numbers') !== false) fx.number(h.x, h.y - 24, String(dmg), h.crit ? '#ffc04a' : '#fff3d8', h.crit);
    bus.emit('boss:hp', { ratio: Math.max(0, this.hp / this.maxHp) }); if (this.hp <= 0) { this.fall(); return 'hit'; } if (stunned && this.res.struck(dmg) && this.stT > 0.5 && this.stunFor > this.stT + 0.2) { this.stunFor = this.stT + 0.12; fx.number(this.body.x, this.body.y - 210, 'Shakes it off', '#e8c8ff'); } if (this.want() > this.phase && !stunned) this.shift(); return 'hit';
  }
  onParried() { this.w.fx.number(this.body.x, this.body.y - 210, 'Parried', '#ffe0a0'); this.stun(1.7); }
  onBell(x: number) { if (!this.alive || ['dormant', 'intro', 'shift', 'dying', 'stunned'].includes(this.st)) return; if (Math.abs(x - this.body.x) < 340) { this.w.fx.number(this.body.x, this.body.y - 210, 'The bell!', '#ffe0a0'); this.stun(3); } }
  private stun(t: number) { this.res.down(); this.guard = 160; this.stunFor = t; this.body.vx = 0; this.go('stunned'); this.w.fx.ring(this.body.x, this.body.y - 100, 240, 0xffd080, 420); this.w.fx.shake(9); audio.play('parry', 0.8, 0.5); }
  private shift() { this.phase = this.want(); this.go('shift'); this.body.vx = 0; this.w.shots.clear(); if (!this.hasShield) this.hasShield = true; audio.play('roar', 1, 0.7); audio.play('bell', 0.7, 0.7); this.w.fx.shake(16); this.w.fx.flash(0xffa050, 0.3, 700); this.w.fx.ring(this.body.x, this.body.y - 90, 520, 0xffb870, 800); this.onPhase(this.phase); const pl = this.w.player; if (Math.abs(pl.body.x - this.body.x) < 240 && pl.alive) { pl.body.vx = Math.sign(pl.body.x - this.body.x || 1) * 600; pl.body.vy = -280; } }
  private fall() { this.alive = false; this.hp = 0; this.w.shots.clear(); this.go('dying'); this.open = false; audio.play('crit'); audio.play('bell', 1, 0.8); this.w.fx.stop(0.45); this.w.fx.flash(0xffffff, 0.8, 900); this.w.fx.shake(18); gainXp(GUARDIAN.xp); }
  private hit(box: Rect, dmg: number, knock: number, parryable: boolean) { if (this.struck || !overlap(box, this.w.player.hurtRect())) return; if (this.w.player.takeBlow({ dmg, x: this.body.x, knock, parryable, source: this }) !== 'evaded') this.struck = true; }
  private front(x: number, y: number, w: number, h: number): Rect { return { x: this.facing > 0 ? this.body.x + x : this.body.x - x - w, y: this.body.y + y, w, h }; }
  private settle(t: number) { this.rest = t / this.speed + 0.18; this.go('settle'); }
  private choose() {
    const d = Math.abs(this.p.x - this.body.x), o: [string, number][] = []; if (d < 240) o.push(['bash', 4], ['sweep', 3]); if (d < 330) o.push(['hammer', 3]); if (d > 230) o.push(['hammer', 1], ['charge', 2.5]); if (this.phase >= 2) { if (d > 200) o.push(['throw', 3]); o.push(['toll', 1.8]); } if (this.phase === 3) o.push(['ember', 2.6]);
    const fresh = o.filter(([n]) => n !== this.last), c = fresh.length ? fresh : o; let r = Math.random() * c.reduce((s, [, v]) => s + v, 0), n = c[0][0]; for (const [k, v] of c) { r -= v; if (r <= 0) { n = k; break; } } this.last = n; this.face(); audio.play('warn', 0.8, n === 'bash' || n === 'charge' ? 1.2 : 0.8);
    this.run = n === 'charge'; this.go(({ bash: 'bashUp', charge: 'bashUp', hammer: 'hammerUp', sweep: 'sweepUp', throw: 'throwUp', toll: 'toll', ember: 'emberUp' } as Record<string, S>)[n]);
  }
  private run = false;

  step(dt: number) {
    this.t += dt; this.stT += dt; this.flashT -= dt; this.guard = Math.min(160, this.guard + 14 * dt); const b = this.body, { fx, shots } = this.w, sp = this.speed, T = this.stT, once = (at: number) => T >= at && T < at + dt * 1.01; if (this.st === 'gone') return;
    if (this.alive && this.st !== 'dormant' && !this.w.player.alive) { b.vx = approach(b.vx, 0, 900 * dt); if (this.st !== 'settle') this.go('settle'); this.stT = 0; }
    if (this.alive && this.w.player.alive && this.res.crowded(dt, Math.abs(this.p.x - b.x) < 100 && this.p.y > b.y - 220, this.st === 'stalk' || this.st === 'settle')) { audio.play('warn', 0.8, 0.9); this.go('heaveUp'); return; }
    switch (this.st) {
      // Someone is inside his guard: he brings the hammer down on his own feet and goes over them, shield first.
      case 'heaveUp': b.vx = approach(b.vx, 0, 1600 * dt); fx.light.flash(b.x, this.floor, 260, 0xffb060, 0.9); if (Math.random() < 0.7) fx.burst('ember', b.x + rnd(-150, 150), this.floor, 1, 0xffb060); if (T > 0.5) { audio.play('slam'); audio.play('bell', 0.4, 1.3); fx.shake(15); fx.ring(b.x, this.floor - 40, 260, 0xffc070, 340); this.struck = false; this.hit({ x: b.x - 160, y: b.y - 150, w: 320, h: 150 }, 18, 560, false); const { l, r } = this.arena, s = this.p.x - l > r - this.p.x ? -1 : 1; this.from = b.x; this.to = clamp(this.p.x + s * rnd(380, 500), l + 90, r - 90); this.go('heave'); } break;
      case 'heave': { const L = 0.7, k = Math.min(1, T / L); b.x = this.from + (this.to - this.from) * k; b.y = this.floor - Math.sin(k * Math.PI) * 190; b.vy = 0; b.vx = 0; if (k >= 1) { b.y = this.floor; audio.play('slam', 1, 0.8); fx.shake(16); fx.burst('shard', b.x, b.y, 18, 0x6a5f58); fx.burst('dust', b.x, b.y, 14, 0xe0c8a0); for (const s of [-1, 1]) shots.wave(b.x + s * 70, b.y, s, 380 * sp, 11, 0.7); this.face(); this.settle(0.35); } break; }
      case 'dormant': break;
      case 'intro': if (once(0.5)) audio.play('gate'); if (once(1.5)) { audio.play('roar', 1, 0.7); fx.shake(10); } if (T > 2.7) { this.cd = 0.5; this.go('stalk'); } break;
      case 'stalk': { // Turning is slow: getting behind him is a real opening.
        const want = this.p.x > b.x ? 1 : -1; if (want !== this.facing) { this.turnT += dt; if (this.turnT > 0.55 / sp) { this.facing = want; this.turnT = 0; } } else this.turnT = 0;
        this.cd -= dt; const d = Math.abs(this.p.x - b.x); b.vx = approach(b.vx, d > 165 + Math.sin(this.t * 1.3) * 55 ? this.facing * 135 * sp : d < 105 + Math.sin(this.t * 1.3) * 40 ? -this.facing * 95 : 0, 600 * dt); if (Math.abs(b.vx) > 50 && Math.floor(this.anim / Math.PI) !== Math.floor((this.anim - (Math.abs(b.vx) * dt) / 62) / Math.PI)) { audio.play('hoof', 0.7, 0.6); fx.shake(1.6); } if (this.cd <= 0) this.choose(); break;
      }
      case 'bashUp': b.vx = approach(b.vx, 0, 1400 * dt); if (T < 0.2) this.face(); if (T > (this.run ? 0.75 : 0.48) / sp) { audio.play('dash', 1, 0.6); b.vx = this.facing * (this.run ? 760 : 520); this.go('bash'); } break;
      case 'bash': { const L = this.run ? 0.62 : 0.22; if (T < L) { b.vx = this.facing * (this.run ? 720 : 480); this.hit(this.front(10, -170, 92, 168), this.run ? 28 : 23, 560, true); if (this.run && Math.random() < 0.4) fx.burst('dust', b.x, b.y, 2, 0xd8c8a8); } else b.vx = approach(b.vx, 0, 2200 * dt); if (b.hitWall && this.run) { audio.play('slam'); fx.shake(14); this.stun(1.6); break; } if (T > L + 0.35) this.settle(0.4); break; }
      case 'hammerUp': b.vx = approach(b.vx, 0, 1400 * dt); if (T < 0.45) this.face(); if (T > 0.86 / sp) this.go('hammer'); break;
      case 'hammer': if (once(0.08)) { const x = b.x + this.facing * 150; audio.play('slam'); audio.play('bell', 0.35, 1.4); fx.shake(18); fx.burst('shard', x, b.y, 20, 0x6a5f58); fx.burst('dust', x, b.y, 16, 0xe0c8a0); shots.wave(x, b.y, this.facing, 460 * sp, 20, 1.7); if (this.phase >= 2) shots.wave(x, b.y, -this.facing, 460 * sp, 16, 1.7); if (this.phase === 3) shots.fire(clamp(x, this.arena.l + 40, this.arena.r - 40), b.y, 0.3, 13, 3); } if (T > 0.05 && T < 0.2) this.hit(this.front(40, -190, 190, 190), 36, 560, false); if (T > 0.95) this.settle(0.45); break;
      case 'sweepUp': b.vx = approach(b.vx, 0, 1400 * dt); if (T < 0.3) this.face(); if (T > 0.62 / sp) { audio.play('swingHeavy', 1, 0.7); b.vx = this.facing * 220; this.go('sweep'); } break;
      case 'sweep': b.vx = approach(b.vx, 0, 700 * dt); if (T > 0.05 && T < 0.26) this.hit({ x: b.x - (this.facing > 0 ? 110 : 220), y: b.y - 74, w: 330, h: 74 }, 27, 520, true); if (T > 0.75) this.settle(0.35); break;
      case 'throwUp': b.vx = approach(b.vx, 0, 1400 * dt); this.face(); if (T > 0.66 / sp) { audio.play('dash', 1, 0.7); this.hasShield = false; shots.disc(b.x + this.facing * 70, b.y - 62, this.facing, 23); this.go('thrown'); } break;
      case 'thrown': b.vx = approach(b.vx, 0, 900 * dt); if (once(1.1) && this.phase === 3) audio.play('warn', 0.6); if (T > 2) { this.hasShield = true; audio.play('block', 0.8, 0.6); this.settle(0.2); } break;
      case 'toll': { b.vx = approach(b.vx, 0, 1200 * dt); const n = 4 + this.phase; if (once(0.55)) { audio.play('bell', 1, 0.75); fx.ring(b.x, b.y - 190, 420, 0xffd890, 700); } if (T > 0.6 && this.fired < n && T > 0.6 + this.fired * 0.2) { const i = this.fired++; shots.shard(clamp(this.p.x + (i % 2 ? rnd(-260, 260) : rnd(-26, 26)), this.arena.l + 20, this.arena.r - 20), b.y, 0.72, 19); } if (T > 0.6 + n * 0.2 + 0.7) this.settle(0.2); break; }
      case 'emberUp': b.vx = approach(b.vx, 0, 1400 * dt); this.face(); if (T > 0.6 / sp) this.go('ember'); break;
      case 'ember': if (once(0.1)) { audio.play('flame', 1, 0.7); fx.shake(8); for (let i = 0; i < 4; i++) shots.fire(clamp(b.x + this.facing * (150 + i * 150), this.arena.l + 40, this.arena.r - 40), b.y, 0.45 + i * 0.13, 13, 3.4); } if (T > 0.8) this.settle(0.3); break;
      case 'stunned': b.vx = approach(b.vx, 0, 1600 * dt); if (T > this.stunFor) { this.res.up(); if (this.want() > this.phase) this.shift(); else this.settle(0.1); } break;
      case 'shift': b.vx = 0; if (T > 1.5) { this.cd = 0.2; this.go('stalk'); } break;
      case 'settle': b.vx = approach(b.vx, 0, 900 * dt); if (T > this.rest) { this.cd = rnd(0.45, 1) / sp / run.rules.aggression; this.go('stalk'); } break;
      case 'dying': b.vx = 0; if (once(1.3)) audio.play('slam', 0.7); if (T > 1.4 && Math.random() < 0.45) fx.burst('soul', b.x + rnd(-60, 60), b.y - rnd(10, 150), 2, pick([0xffd090, 0xfff0d0, 0xa8d0f0])); if (T > 4.6) { this.go('gone'); this.show(false); this.onDefeated(); } break;
    }
    if (this.st !== 'dormant' && this.st !== 'heave') { b.vy = Math.min(b.vy + 2600 * dt, 1500); b.move(this.w.grid, dt); b.x = clamp(b.x, this.arena.l + 60, this.arena.r - 60); } void this.floor;
  }
  private show(v: boolean) { this.rig.root.setVisible(v); this.shield.setVisible(v); this.heart.setVisible(v); }
  private target(dt: number): [Pose, number] {
    const T = this.stT, kneel = pose({ t: 24, h: 26, af: 74, ef: 20, w: 4, ab: 50, eb: 30, lf: 84, kf: 96, lb: -6, kb: 92, y: 15 });
    switch (this.st) {
      case 'dormant': return [kneel, 6]; case 'intro': return [T < 1.2 ? kneel : pose({ t: -14, h: -20, af: 150, ef: 20, w: 20, ab: 50, eb: 60, lf: 16, lb: -14 }), 4];
      case 'bashUp': return [pose({ t: -10, h: 6, af: -60, ef: -30, w: -20, ab: 20, eb: 100, lf: 24, kf: 24, lb: -26, kb: 26, y: 5 }), 12]; case 'bash': return [pose({ t: 26, h: -14, af: -80, ef: -20, w: -10, ab: 80, eb: 20, lf: 46, kf: 40, lb: -42, kb: 12, y: 6 }), 30];
      case 'heave': return [pose({ t: 20, h: -14, af: -70, ef: -20, w: -10, ab: 88, eb: 10, lf: 62, kf: 84, lb: 10, kb: 86, y: -4 }), 24];
      case 'heaveUp': case 'hammerUp': return [pose({ t: -20, h: 6, af: 192, ef: 26, w: 12, ab: 30, eb: 40, lf: 26, kf: 18, lb: -22, kb: 12, rot: Math.sin(this.t * 52) * Math.min(1.2, T * 1.6) }), 10]; case 'hammer': return [pose({ t: 38, h: -14, af: 60, ef: 2, w: -12, ab: -20, eb: 20, lf: 50, kf: 52, lb: -34, kb: 18, y: 9 }), 42];
      case 'sweepUp': return [pose({ t: 22, h: -8, af: -70, ef: 10, w: 0, ab: 50, eb: 40, lf: 40, kf: 46, lb: -30, kb: 26, y: 9 }), 11]; case 'sweep': return [swingPose('up', 0.4 + T * 0.9, 0.42, 0.72), 26];
      case 'throwUp': return [pose({ t: -16, h: 8, ab: -70, eb: 40, af: 40, ef: 40, w: 10, lf: 26, lb: -24 }), 11]; case 'thrown': return [T < 0.4 ? pose({ t: 24, ab: 96, eb: 4, af: -20, lf: 40, kf: 30, lb: -34 }) : idlePose(this.t, pose({ t: 8, ab: 60, eb: 20, af: 10, ef: 30, w: 40 })), 18];
      case 'toll': return [T < 0.5 ? pose({ t: -14, h: -14, af: 176, ef: 10, w: 6, ab: 40, eb: 70 }) : pose({ t: -6, h: -18, af: 172 + Math.sin(this.t * 30) * 7, ef: 10, w: 8, ab: 40, eb: 70 }), 14]; case 'emberUp': return [pose({ t: 24, af: -60, ef: 10, w: 10, ab: 40, lf: 34, kf: 40, lb: -30, y: 8 }), 12]; case 'ember': return [pose({ t: 28, af: 70, ef: 4, w: 6, ab: -20, lf: 46, kf: 40, lb: -36, y: 8 }), 34];
      case 'stunned': return [{ ...kneel, h: 34, y: 15 + Math.sin(this.t * 4) }, 11]; case 'shift': return [pose({ t: -20, h: -28, af: 140 + Math.sin(this.t * 40) * 3, ef: 30, w: 10, ab: 120, eb: 30, lf: 20, lb: -18 }), 9];
      case 'dying': return [keyed([[0, pose({ t: -14, h: -10 })], [1.2, kneel], [3, { ...kneel, h: 6, t: 14, af: 70, w: 0 }]], T), 6];
    }
    const sp = Math.abs(this.body.vx), g = { af: -10, ef: 30, w: 34, ab: 58, eb: 44 }; if (sp > 10) { this.anim += (sp * dt) / 62; return [{ ...runPose(this.anim, 0.16), ...g, t: 9 }, 14]; } return [idlePose(this.t, pose({ ...g, t: 7 })), 8];
  }
  render(dt: number) {
    const b = this.body, [p, r] = this.target(dt), S = this.st, a = S === 'dying' ? 1 - smooth((this.stT - 2.6) / 2) : 1; this.rig.toward(p, r, dt); this.rig.apply(b.x, b.y + 2, this.facing, 58, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null); this.rig.setAlpha(a);
    const up = this.guarding && S !== 'toll', bash = S === 'bash' || S === 'bashUp', down = ['dormant', 'stunned', 'dying', 'intro'].includes(S); this.shield.setVisible(this.hasShield && S !== 'gone').setAlpha(a); const sx = b.x + this.facing * (down ? -58 : up ? (S === 'bash' ? 78 : 56) : -36), sy = b.y - (down ? 62 : up ? 92 : 84) + this.rig.cur.y * 1.5; this.shield.setPosition(this.shield.x + (sx - this.shield.x) * Math.min(1, dt * (bash ? 30 : 12)), sy).setScale((0.98 * (up ? 0.86 : 0.7) * this.facing) / 1.5, 0.98 / 1.5).setRotation(down ? 0.24 * -this.facing : 0).setDepth(DEPTH.enemy + (up || down ? 0.2 : -0.2)); if (this.flashT > 0) this.shield.setTintFill(0xffffff); else this.shield.clearTint();
    const { light, burst } = { light: this.w.fx.light, burst: (x: number, y: number) => this.w.fx.burst('ember', x, y, 1, 0xffa050) }, warn = S.endsWith('Up') || S === 'toll', on = S !== 'dormant', pulse = 0.5 + 0.5 * Math.sin(this.t * (this.phase * 2.5 + 1)); this.heart.setPosition(this.rig.headPos.x + this.facing * 10, this.rig.headPos.y).setScale(0.5).setTint(this.alive ? 0xe090ff : 0xffd890).setAlpha((on ? 0.75 : 0.1) * a);
    light.flash(b.x, b.y - 100, 400, this.alive ? 0xc8b0e0 : 0xffd890, 0.7 * a); light.flash(this.rig.tip.x, this.rig.tip.y, warn ? 330 : 210, 0xffa850, (warn ? 1 : 0.6 + pulse * 0.2) * a * (on ? 1 : 0.4)); if (on && this.alive && Math.random() < (warn ? 0.6 : 0.15)) burst(this.rig.tip.x + rnd(-20, 20), this.rig.tip.y);
  }
  destroy() { this.rig.destroy(); this.shield.destroy(); this.heart.destroy(); }
}
