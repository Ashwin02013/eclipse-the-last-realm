import Phaser from 'phaser';
import { DEPTH, TILE } from '../../core/GameConfig';
import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import type { Hit, HitResult, World } from '../../core/World';
import { STAG } from '../../data/enemies';
import { audio } from '../../systems/audio/Audio';
import { tileCentre } from '../../systems/combat/Shots';
import { Body } from '../../systems/physics/Body';
import { blob, curve, linear, paint, radial, soften, makeCanvas, type Ctx } from '../../utils/canvas';
import { approach, clamp, damp, lerp, overlap, pick, rnd, smooth, type Rect } from '../../utils/math';
import type { Boss } from './Boss';
import { Resolve } from './Resolve';
import { gainXp } from '../enemies/Enemy';

type S = 'dormant' | 'intro' | 'stalk' | 'sweepUp' | 'sweep' | 'paw' | 'charge' | 'stunned' | 'rear' | 'stomp' | 'roots' | 'crouch' | 'air' | 'crash' | 'buck' | 'gather' | 'bound' | 'echoes' | 'shift' | 'settle' | 'dying' | 'gone';
const RAD = Math.PI / 180;
/** Quadruped joint targets, degrees. Legs: [hip, knee] for back-far, back-near, front-far, front-near. */
interface Q { by: number; br: number; neck: number; head: number; legs: [number, number][] }
const STAND: Q = { by: 0, br: 0, neck: 38, head: 8, legs: [[6, -14], [-4, -10], [4, 6], [-4, 8]] };

function antlers(g: Ctx, col: string, lit: string, k = 1) {
  g.strokeStyle = col; g.lineCap = 'round';
  const br = (x: number, y: number, a: number, l: number, w: number, d: number) => {
    const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a - 0.35) * l * 0.6, y + Math.sin(a - 0.35) * l * 0.6, ex, ey); g.stroke();
    if (d > 0) { br(ex, ey, a - 0.5, l * 0.74, w * 0.7, d - 1); br(ex, ey, a + 0.42, l * 0.62, w * 0.62, d - 1); }
  };
  br(-4, -10, -2.05, 34 * k, 7, 3); br(6, -12, -1.35, 34 * k, 7, 3);
  g.strokeStyle = lit; g.globalAlpha = 0.55; br(-4, -10, -2.05, 34 * k, 1.6, 3); br(6, -12, -1.35, 34 * k, 1.6, 3); g.globalAlpha = 1;
}

export function makeStagTextures(s: Phaser.Scene) {
  paint(s, 'st_body', 260, 150, (g) => {
    g.translate(130, 75); g.fillStyle = linear(g, -60, 56, [[0, '#6d5a74'], [0.4, '#3a2f48'], [1, '#120d1c']]);
    curve(g, [-96, -14, -104, 14, -84, 42, -40, 34, 10, 40, 58, 50, 92, 26, 100, -12, 74, -46, 30, -42, -20, -34, -66, -44]); g.fill();
    g.fillStyle = 'rgba(10,6,16,0.8)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(2 + i * 15, 10, 4.4, 26 - Math.abs(i - 2) * 3, 0.14, 0, 7); g.fill(); }
    radial(g, 34, 10, 40, [[0, 'rgba(255,170,250,1)'], [0.3, 'rgba(214,107,255,0.75)'], [1, 'rgba(120,30,200,0)']]);
    g.strokeStyle = '#d8c8b8'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-6 + i * 15, -24); g.quadraticCurveTo(2 + i * 15, 6, -4 + i * 15, 36 - Math.abs(i - 2.5) * 3); g.stroke(); }
    g.strokeStyle = '#a894b0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-94, -18); g.quadraticCurveTo(-50, -48, 0, -37); g.quadraticCurveTo(50, -46, 84, -40); g.stroke();
    g.fillStyle = '#4b6a4a'; for (let i = 0; i < 15; i++) blob(g, -84 + i * 11, -38 + Math.sin(i * 1.4) * 5, 10, 5); g.fillStyle = '#86a86a'; for (let i = 0; i < 12; i++) blob(g, -80 + i * 13, -42 + Math.sin(i * 1.7) * 4, 5, 2);
  }, 1.5);
  paint(s, 'st_neck', 80, 120, (g) => {
    g.translate(40, 100); g.fillStyle = linear(g, -90, 14, [[0, '#584860'], [1, '#2a2036']]); g.beginPath(); g.moveTo(-26, 12); g.quadraticCurveTo(-22, -40, -10, -84); g.lineTo(13, -84); g.quadraticCurveTo(18, -40, 32, 14); g.fill();
    g.strokeStyle = '#1a1224'; g.lineWidth = 4; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(12 + i, -76 + i * 10); g.quadraticCurveTo(22 + i, -62 + i * 10, 16 + i * 1.6, -48 + i * 10); g.stroke(); } g.strokeStyle = '#a894b0'; g.lineWidth = 2; g.beginPath(); g.moveTo(-24, 6); g.quadraticCurveTo(-20, -40, -9, -82); g.stroke();
  }, 1.5);
  const head = (g: Ctx, eye: string) => {
    g.translate(100, 150); antlers(g, '#c8b49a', '#fff0d8');
    g.fillStyle = linear(g, -20, 26, [[0, '#e4d8c8'], [1, '#8a7a80']]); curve(g, [-14, 6, -16, -10, -4, -19, 14, -15, 40, 2, 52, 12, 48, 21, 30, 20, 8, 16]); g.fill(); g.fillStyle = '#4a3a50'; curve(g, [-12, 4, -34, -8, -30, 2, -12, 12]); g.fill();
    g.fillStyle = '#140c1a'; blob(g, 10, -3, 6.5, 5, 0.3); blob(g, 47, 13, 2.6, 2, 0.4); g.fillStyle = eye; blob(g, 11, -3, 3.4, 2.8, 0.3); g.strokeStyle = '#5a4a58'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(22, 14); g.lineTo(46, 18); g.moveTo(4, -14); g.lineTo(14, -9); g.lineTo(24, -4); g.stroke();
  };
  paint(s, 'st_head', 200, 190, (g) => head(g, '#ff9af8'), 1.5); paint(s, 'st_head_calm', 200, 190, (g) => head(g, '#b8703a'), 1.5);
  const leg = (k: string, l: number, w0: number, w1: number, hoof: boolean) => paint(s, k, 50, l + 30, (g) => { g.translate(25, 12); g.fillStyle = linear(g, 0, l, [[0, '#463850'], [1, '#1c1428']]); g.beginPath(); g.moveTo(-w0, -4); g.quadraticCurveTo(-w0 * 0.8, l * 0.5, -w1, l); g.lineTo(w1, l); g.quadraticCurveTo(w0 * 0.9, l * 0.5, w0, -4); g.arc(0, -4, w0, 0, Math.PI, true); g.fill(); blob(g, 0, l, w1); g.strokeStyle = '#8a7894'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(w0 * 0.7, 0); g.quadraticCurveTo(w0 * 0.7, l * 0.5, w1 * 0.7, l); g.stroke(); if (hoof) { g.fillStyle = '#d8c8b8'; g.beginPath(); g.moveTo(-w1 - 1, l - 4); g.lineTo(-w1 - 3, l + 9); g.lineTo(w1 + 6, l + 9); g.lineTo(w1 + 1, l - 4); g.fill(); } }, 1.5);
  leg('st_thigh', 52, 17, 8, false); leg('st_shin', 48, 8, 5, true);
  if (!s.textures.exists('stag_echo')) {
    const [c, g] = makeCanvas(300, 240); g.fillStyle = '#c8a0ff'; g.strokeStyle = '#c8a0ff'; g.save(); g.translate(130, 130); curve(g, [-90, -10, -98, 12, -80, 32, -40, 26, 10, 30, 58, 36, 84, 10, 84, -20, 60, -36, 10, -30, -60, -34]); g.fill();
    g.lineWidth = 13; g.lineCap = 'round'; for (const [x, a, b2] of [[-74, -40, -78], [-58, 26, -30], [58, 50, 96], [72, -10, 40]]) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x + a * 0.6, 58); g.lineTo(x + b2 * 0.7, 98); g.stroke(); }
    g.lineWidth = 30; g.beginPath(); g.moveTo(70, -14); g.lineTo(112, -48); g.stroke(); g.translate(112, -48); g.scale(0.72, 0.72); g.rotate(0.35); antlers(g, '#c8a0ff', '#fff', 0.9); curve(g, [-14, 6, -16, -10, -4, -19, 14, -15, 40, 2, 52, 12, 48, 21, 30, 20, 8, 16]); g.fill(); g.restore(); s.textures.addCanvas('stag_echo', soften(c, 2));
  }
}

/**
 * Three phases. The keeper cannot be out-traded: bait the charge into a tree-wall to stun it
 * and expose the heart, or parry the antlers. It will not stand still to be hit: crowd it and it kicks out
 * and bounds away, and now and then it crosses the whole clearing in leaps.
 */
export class HollowStag implements Boss {
  body: Body; alive = true; hp: number; maxHp: number; phase = 1; st: S = 'dormant'; stT = 0; t = 0; facing: 1 | -1 = -1; open = false;
  private struck = false; private flashT = 0; private cd = 1; private last = ''; private poise = 260; private combo = 0; private q: Q = structuredClone(STAND); private gait = 0; private shown = 1; private fired = 0;
  private c: Phaser.GameObjects.Container; private im: Record<string, Phaser.GameObjects.Image> = {}; private heart: Phaser.GameObjects.Image; private eye: Phaser.GameObjects.Image; private heartPos = { x: 0, y: 0 }; private headPos = { x: 0, y: 0 }; private shadow: Phaser.GameObjects.Image; private targetX = 0;
  onDefeated: () => void = () => {}; onPhase: (n: number) => void = () => {};

  private res!: Resolve; private from = 0; private to = 0; private hops = 0; private spent = false; private told = 0; private sway = 0; private g!: Phaser.GameObjects.Graphics;
  constructor(private w: World, x: number, y: number, private arena: { l: number; r: number }) {
    this.body = new Body(x, y, 150, 120); this.maxHp = this.hp = Math.round(STAG.hp * run.rules.enemyHp); this.res = new Resolve(this.maxHp, 1.1, 4.6); const s = w.scene; this.g = s.add.graphics().setDepth(DEPTH.glow); makeStagTextures(s);
    this.c = s.add.container(x, y).setDepth(DEPTH.enemy);
    const mk = (k: string, tex: string, ox: number, oy: number) => { const i = s.add.image(0, 0, tex).setOrigin(ox, oy).setScale(1 / 1.5); this.im[k] = i; this.c.add(i); };
    for (const i of [0, 2]) { mk(`s${i}`, 'st_shin', 0.5, 12 / 78); mk(`t${i}`, 'st_thigh', 0.5, 12 / 82); }
    mk('neck', 'st_neck', 0.5, 100 / 120); mk('head', 'st_head', 0.5, 150 / 190); mk('body', 'st_body', 0.5, 0.5);
    for (const i of [1, 3]) { mk(`s${i}`, 'st_shin', 0.5, 12 / 78); mk(`t${i}`, 'st_thigh', 0.5, 12 / 82); }
    this.heart = s.add.image(x, y, 'glow').setBlendMode('ADD').setDepth(DEPTH.glow).setTint(0xe880ff); this.eye = s.add.image(x, y, 'glow').setBlendMode('ADD').setDepth(DEPTH.glow).setTint(0xff90f8).setScale(0.3);
    this.shadow = s.add.image(0, y - 4, 'warnbar').setDepth(DEPTH.glow).setTint(0xd46bff).setVisible(false).setScale(2.4, 1.2).setBlendMode('ADD'); this.resetTint();
  }
  private resetTint() { for (const k in this.im) this.im[k].clearTint(); for (const k of ['s0', 't0', 's2', 't2']) this.im[k].setTint(0x8a88a0); }
  private go(s: S) { this.st = s; this.stT = 0; this.struck = false; this.fired = 0; this.open = s === 'stunned'; }
  private get p() { return this.w.player.body; }
  private get speed() { return [1, 1.12, 1.28][this.phase - 1] * (0.85 + 0.15 * run.rules.aggression); }
  private face() { this.facing = this.p.x > this.body.x ? 1 : -1; }

  begin() { if (this.st === 'dormant') this.go('intro'); }
  hurtRects(): Rect[] { if (!this.alive || this.st === 'dormant' || this.st === 'intro' || this.st === 'air') return []; const b = this.body; return [{ x: b.x - 84, y: b.y - 142, w: 168, h: 122 }, { x: b.x + this.facing * 92 - 38, y: b.y - 176 + (this.st === 'stunned' ? 90 : 0), w: 76, h: 88 }]; }
  takeHit(h: Hit): HitResult {
    if (!this.alive || this.st === 'shift' || this.st === 'dying') return 'immune'; const { fx } = this.w;
    const heart = this.st === 'stunned', under = !heart && Math.abs(this.p.x - this.body.x) < 64, dmg = Math.max(1, Math.round(h.dmg * (heart ? 1.35 : under ? 0.5 : 1))); this.hp -= dmg; this.flashT = 0.07;
    fx.impact(h.x, h.y, h.dir, h.kind === 'flame' ? 0xff9a40 : heart ? 0xff9af8 : 0xffe0b0, h.crit ? 6 : 3); fx.burst('shard', h.x, h.y, heart ? 6 : 2, 0xd8c8b8); audio.play(h.crit ? 'crit' : h.poise > 40 ? 'hitHeavy' : 'hit');
    if (this.w.scene.registry.get('numbers') !== false) fx.number(h.x, h.y - 24, String(dmg), under ? '#a89cb0' : h.crit ? '#ffc04a' : '#fff3d8', h.crit && !under); if (under && this.t > this.told) { this.told = this.t + 6; fx.number(this.body.x, this.body.y - 190, 'Thick hide underneath', '#c8b8d8'); }
    bus.emit('boss:hp', { ratio: Math.max(0, this.hp / this.maxHp) });
    if (this.hp <= 0) { this.fall(); return 'hit'; }
    const want = this.hp < this.maxHp * 0.34 ? 3 : this.hp < this.maxHp * 0.68 ? 2 : 1;
    if (want > this.phase && !heart) { this.phase = want; this.shift(); return 'hit'; }
    if (heart) { if (this.res.struck(dmg) && this.stT > 0.5 && this.stunFor > this.stT + 0.2) { this.stunFor = this.stT + 0.12; fx.number(this.body.x, this.body.y - 190, 'Shakes it off', '#e8c8ff'); audio.play('stag', 0.6, 1.3); } }
    else if (!this.res.steady) { this.poise -= h.poise * (under ? 0.5 : 1); if (this.poise <= 0 && this.body.grounded && this.st !== 'bound') this.stun(1.7); } return 'hit';
  }
  private stunFor = 2;
  private stun(t: number) { this.res.down(); this.poise = 260; this.stunFor = t; this.go('stunned'); this.w.fx.ring(this.body.x, this.body.y - 90, 220, 0xffd080, 400); audio.play('parry', 0.8, 0.6); this.w.fx.shake(8); }
  onParried() { this.poise -= 130; this.w.fx.number(this.body.x, this.body.y - 190, 'Parried', '#ffe0a0'); if (this.poise <= 0 || this.phase === 1) this.stun(1.8); else { this.body.vx = -this.facing * 260; this.go('settle'); } }
  ignite() { /* the rot does not burn */ }
  private shift() { this.go('shift'); this.body.vx = 0; this.w.shots.clear(); audio.play('stag', 1, this.phase === 3 ? 0.75 : 0.9); this.w.fx.shake(16); this.w.fx.flash(0xb060ff, 0.35, 700); this.w.fx.ring(this.body.x, this.body.y - 90, 520, 0xd890ff, 800); this.onPhase(this.phase); const pl = this.w.player; if (Math.abs(pl.body.x - this.body.x) < 260 && pl.alive) { pl.body.vx = Math.sign(pl.body.x - this.body.x || 1) * 620; pl.body.vy = -300; } }
  private fall() { this.alive = false; this.hp = 0; this.w.shots.clear(); this.go('dying'); this.open = false; this.shadow.setVisible(false); audio.play('crit'); audio.play('stag', 1, 0.6); this.w.fx.stop(0.45); this.w.fx.flash(0xffffff, 0.8, 900); this.w.fx.shake(18); this.im.head.setTexture('st_head_calm'); gainXp(STAG.xp); }

  private choose() {
    const d = Math.abs(this.p.x - this.body.x), ph = this.phase, o: [string, number][] = [];
    if (d < 235) o.push(['sweep', 4], ['stomp', 2]); if (d > 230) o.push(['charge', 4]); if (d > 120) o.push(['stomp', 1.5]);
    o.push(['bounds', d > 200 ? 3 : 1.6]); if (ph >= 2) o.push(['roots', 2.4], ['leap', 2]); if (ph >= 3) o.push(['echoes', 2.6]);
    const fresh = o.filter(([n]) => n !== this.last), c = fresh.length ? fresh : o; let r = Math.random() * c.reduce((s, [, v]) => s + v, 0), n = c[0][0]; for (const [k, v] of c) { r -= v; if (r <= 0) { n = k; break; } } this.last = n; this.face();
    switch (n) {
      case 'sweep': this.combo = ph === 1 ? 0 : ph - 1; audio.play('warn', 0.7, 1.3); this.go('sweepUp'); break; case 'charge': this.combo = ph === 3 ? 1 : 0; audio.play('warn'); this.go('paw'); break; case 'stomp': audio.play('warn', 0.8, 0.8); this.go('rear'); break;
      case 'bounds': audio.play('stag', 0.5, 1.4); this.hops = 1 + ph; this.go('gather'); break;
      case 'roots': audio.play('stag', 0.6, 1.2); this.go('roots'); break; case 'leap': audio.play('warn', 0.8, 1.1); this.go('crouch'); break; case 'echoes': audio.play('stag', 0.8, 1.1); this.go('echoes'); break;
    }
  }
  private hit(box: Rect, dmg: number, knock: number, parryable: boolean, breaks = false) { if (this.struck || !overlap(box, this.w.player.hurtRect())) return; if (this.w.player.takeBlow({ dmg, x: this.body.x, knock, parryable, source: this, breaks }) !== 'evaded') this.struck = true; }

  step(dt: number) {
    this.t += dt; this.stT += dt; this.flashT -= dt; const b = this.body, { fx, shots } = this.w, sp = this.speed, T = this.stT; const once = (at: number) => T >= at && T < at + dt * 1.01;
    if (this.st === 'gone') return;
    if (this.st !== 'dying' && this.st !== 'dormant' && !this.w.player.alive) { b.vx = approach(b.vx, 0, 900 * dt); if (this.st !== 'air') { if (this.st !== 'settle') this.go('settle'); this.stT = 0; } }
    this.g.clear(); if (this.alive && this.w.player.alive && this.res.crowded(dt, Math.abs(this.p.x - b.x) < 118 && this.p.y > b.y - 210, ['stalk', 'settle', 'crash'].includes(this.st) || (this.st === 'sweepUp' && T < 0.12))) { audio.play('warn', 0.8, 1.4); this.go('buck'); return; }
    switch (this.st) {
      case 'dormant': break;
      case 'intro': if (once(1.1)) { audio.play('stag'); fx.shake(10); } if (T > 2.7) { this.cd = 0.6; this.go('stalk'); } break;
      case 'stalk': { this.face(); this.cd -= dt; const d = Math.abs(this.p.x - b.x); this.sway += dt; const want = 235 + Math.sin(this.sway * 1.7) * 105, off = d - want; b.vx = approach(b.vx, Math.abs(off) < 18 ? 0 : off > 0 ? this.facing * 190 * sp : -this.facing * 165 * sp, 900 * dt);
        // Backed against a tree with someone in its face: over them, not into the bark.
        if (d < 150 && (b.x < this.arena.l + 110 || b.x > this.arena.r - 110) && this.stT > 0.3) { this.hops = 1; this.leapTo(this.far()); break; } if (this.cd <= 0) this.choose(); break; }
      // Someone is under it. It gathers, kicks out both ways, and goes over them.
      case 'buck': { const K = this.windup; b.vx = approach(b.vx, 0, 2000 * dt); if (T < K) { const k = T / K; this.g.fillStyle(0xd46bff, 0.12 + 0.16 * k).fillRect(b.x - 150, this.floorY - 96, 300, 96).fillStyle(0xffd8ff, 0.6 + 0.3 * Math.sin(this.t * 40)).fillEllipse(b.x, this.floorY - 3, 300 * k, 14); if (Math.random() < 0.5) fx.burst('dust', b.x + rnd(-130, 130), this.floorY, 1, 0xd8b8e8); } if (once(K)) { audio.play('slam', 0.9, 1.3); audio.play('hoof', 1, 0.7); fx.shake(12); fx.ring(b.x, this.floorY - 40, 230, 0xe0a0ff, 320); for (const s of [-1, 1]) fx.burst('dust', b.x + s * 90, this.floorY, 12, 0xd8b8a8); } if (T >= K && T < K + 0.14) this.hit({ x: b.x - 150, y: this.floorY - 100, w: 300, h: 100 }, 28, 560, false, true); if (T > K + 0.16) { this.spent = !this.struck; if (this.spent) fx.number(b.x, b.y - 190, 'It kicked at nothing', '#e8c8ff'); this.hops = this.phase === 3 && !this.spent ? 2 : 1; this.leapTo(this.far()); } break; }
      case 'gather': b.vx = approach(b.vx, 0, 1600 * dt); this.face(); if (T > 0.4 / sp) this.leapTo(clamp(this.p.x, this.arena.l + 100, this.arena.r - 100)); break;
      case 'bound': { const L = 0.66 / Math.sqrt(sp), k = Math.min(1, T / L), H = 190 + Math.abs(this.to - this.from) * 0.12, y = this.floorY - Math.sin(k * Math.PI) * H; b.vx = (this.to - this.from) / L; b.vy = (y - b.y) / dt; b.x = this.from + (this.to - this.from) * k; b.y = y; b.grounded = false; this.g.fillStyle(0xd46bff, 0.2 + 0.35 * k).fillEllipse(this.to, this.floorY - 3, 90 + 110 * k, 16); if (Math.random() < 0.5) fx.burst('ember', b.x - this.facing * 70, b.y - 60, 1, 0xd890ff);
        if (k >= 1) { b.y = this.floorY; b.vy = 0; b.grounded = true; b.vx = 0; audio.play('hoof', 1, 0.7); audio.play('slam', 0.6, 1.2); fx.shake(9); fx.burst('dust', b.x, b.y, 16, 0xd8b8a8); this.struck = false; this.hit({ x: b.x - 96, y: b.y - 84, w: 192, h: 84 }, 12, 400, false); if (this.phase >= 2) for (const s of [-1, 1]) shots.wave(b.x + s * 60, b.y, s, 380 * sp, 10, 0.6); if (--this.hops > 0) { this.face(); this.go('gather'); this.stT = 0.16; } else { this.face(); this.settle(this.spent ? 1.6 : 0.6); this.spent = false; } } break; }
      case 'sweepUp': b.vx = approach(b.vx, 0, 1600 * dt); if (T < 0.25) this.face(); if (T > 0.52 / sp) { audio.play('swingHeavy', 1, 0.8); b.vx = this.facing * 330; this.go('sweep'); } break;
      case 'sweep': b.vx = approach(b.vx, 0, 800 * dt); if (T > 0.04 && T < 0.2) this.hit({ x: this.facing > 0 ? b.x - 60 : b.x - 210, y: b.y - 128, w: 270, h: 122 }, 20, 480, true); if (T > 0.42) { if (this.combo-- > 0) { this.face(); this.go('sweepUp'); this.stT = 0.2; } else this.settle(0.55); } break;
      case 'paw': b.vx = 0; if (T < 0.45) this.face(); for (const k of [0.15, 0.45, 0.7]) if (once(k)) { audio.play('hoof'); fx.burst('dust', b.x + this.facing * 60, b.y, 6, 0xd8b8a8); } if (T > 0.92 / sp) { audio.play('stag', 0.5, 1.6); this.go('charge'); } break;
      case 'charge': {
        b.vx = this.facing * 820 * sp; if (T % 0.16 < dt) { audio.play('hoof', 0.9); fx.burst('dust', b.x - this.facing * 50, b.y, 5, 0xd8b8a8); fx.shake(3); }
        this.hit({ x: b.x - 70 + this.facing * 60, y: b.y - 124, w: 140, h: 116 }, 24, 620, false);
        const edge = this.facing > 0 ? this.arena.r - 90 : this.arena.l + 90; if ((b.x - edge) * this.facing >= 0 || b.hitWall) { b.x = edge; b.vx = 0; audio.play('slam'); fx.shake(18); fx.burst('shard', b.x + this.facing * 110, b.y - 90, 20, 0x5a4a5a); fx.burst('dust', b.x + this.facing * 100, b.y - 40, 14, 0xd8b8a8); if (this.combo-- > 0) { this.face(); this.go('paw'); this.stT = 0.3; } else this.stun(2.5 / sp + 0.2); } break;
      }
      case 'stunned': b.vx = approach(b.vx, 0, 1200 * dt); if (Math.random() < 0.2) fx.burst('ember', this.heartPos.x, this.heartPos.y, 1, 0xff9af8); if (T > this.stunFor) { const want = this.hp < this.maxHp * 0.34 ? 3 : this.hp < this.maxHp * 0.68 ? 2 : 1; this.res.up(); if (want > this.phase) { this.phase = want; this.shift(); } else { b.vx = 0; this.face(); if (Math.abs(this.p.x - b.x) < 150) this.go('buck'); else this.settle(0.15); } } break;
      case 'rear': b.vx = approach(b.vx, 0, 1600 * dt); if (T > 0.72 / sp) this.go('stomp'); break;
      case 'stomp': if (once(0.06)) { this.quake(); if (this.phase >= 2) for (const s of [-1, 1]) shots.spike(tileCentre(b.x + s * 230), b.y, 0.5, 15); } if (T > 0.05 && T < 0.18) this.hit({ x: b.x - 20 + this.facing * 40 - 60, y: b.y - 90, w: 160, h: 90 }, 20, 420, false); if (T > 0.5) this.settle(0.5); break;
      case 'roots': { b.vx = approach(b.vx, 0, 900 * dt); const n = this.phase === 3 ? 7 : 5, gap = 0.24 / sp; if (T > 0.5 && this.fired < n && T > 0.5 + this.fired * gap) { this.fired++; shots.spike(clamp(this.p.x + this.p.vx * 0.22, this.arena.l + 30, this.arena.r - 30), b.y, 0.62 / sp, 14); } if (T > 0.5 + n * gap + 0.5) this.settle(0.4); break; }
      case 'crouch': b.vx = approach(b.vx, 0, 1200 * dt); if (T > 0.45) { b.vy = -1500; b.grounded = false; audio.play('dash', 1, 0.7); fx.burst('dust', b.x, b.y, 16, 0xd8b8a8); this.go('air'); this.targetX = this.p.x; } break;
      case 'air': { if (T < 0.75) this.targetX = damp(this.targetX, clamp(this.p.x, this.arena.l + 110, this.arena.r - 110), 7, dt); this.shadow.setVisible(true).setPosition(this.targetX, this.floorY - 4).setAlpha(0.35 + 0.4 * Math.sin(this.t * 30)); if (T < 1.05) { if (b.y < this.floorY - 900) { b.vy = 0; b.y = this.floorY - 900; } b.x = damp(b.x, this.targetX, 8, dt); b.vx = 0; } else if (b.vy < 1700) { b.x = this.targetX; b.vy = 1700; } if (b.grounded && T > 1.05) { this.shadow.setVisible(false); this.quake(); this.hit({ x: b.x - 120, y: b.y - 110, w: 240, h: 110 }, 24, 560, false); this.go('crash'); } break; }
      case 'crash': if (T > 0.65) this.settle(0.35); break;
      case 'echoes': { b.vx = approach(b.vx, 0, 900 * dt); const n = 3; if (T > 0.6 && this.fired < n && T > 0.6 + this.fired * 0.62) { const dir = this.fired % 2 ? -1 : 1; this.fired++; shots.echo(dir > 0 ? this.arena.l - 40 : this.arena.r + 40, b.y, dir, 0.55, 14, 880); shots.shard(clamp(this.p.x + rnd(-60, 60), this.arena.l + 20, this.arena.r - 20), b.y, 0.75, 10); } if (T > 0.6 + n * 0.62 + 0.8) this.settle(0.3); break; }
      case 'shift': b.vx = 0; if (T > 1.7) { this.cd = 0.3; this.go('stalk'); if (this.phase === 3) { this.last = ''; this.go('echoes'); } } break;
      case 'settle': b.vx = approach(b.vx, 0, 900 * dt); if (T > this.rest) { this.cd = rnd(0.35, 0.85) / sp / run.rules.aggression; this.go('stalk'); } break;
      case 'dying': b.vx = approach(b.vx, 0, 900 * dt); if (T > 1.1 && Math.random() < 0.45) fx.burst('soul', b.x + rnd(-100, 100), b.y - rnd(20, 150), 2, pick([0xffd090, 0xd8a0ff, 0xa8f0c0])); if (T > 4.6) { this.go('gone'); this.setVisible(false); this.onDefeated(); } break;
    }
    if (this.phase === 3 && this.alive && (this.st === 'stalk' || this.st === 'settle') && Math.random() < dt * 0.5) shots.shard(clamp(this.p.x + rnd(-220, 220), this.arena.l + 20, this.arena.r - 20), this.floorY, 0.9, 9);
    if (this.st !== 'dormant' && this.st !== 'bound') { if (this.st !== 'air' || T >= 1.05 || b.vy < 0) b.vy = Math.min(b.vy + (this.st === 'air' && T < 1.05 ? 1200 : 2600) * dt, 1700); b.move(this.w.grid, dt); b.x = clamp(b.x, this.arena.l + 80, this.arena.r - 80); }
  }
  /** The side with more room, well clear of whoever is crowding it. */
  private far() { const { l, r } = this.arena, s = this.p.x - l > r - this.p.x ? -1 : 1; return clamp(this.p.x + s * rnd(400, 520), l + 120, r - 120); }
  private leapTo(x: number) { this.from = this.body.x; this.to = x; this.facing = x > this.body.x ? 1 : -1; audio.play('dash', 0.9, 0.8); this.w.fx.burst('dust', this.body.x, this.floorY, 14, 0xd8b8a8); this.go('bound'); }
  private get windup() { return [0.62, 0.56, 0.5][this.phase - 1]; }
  private rest = 0.5;
  private settle(t: number) { this.rest = t / this.speed + 0.2; this.go('settle'); }
  private get floorY() { return 16 * TILE; }
  private quake() { const b = this.body, { fx, shots } = this.w; audio.play('slam'); fx.shake(16); fx.burst('dust', b.x, b.y, 20, 0xd8b8a8); fx.burst('shard', b.x, b.y, 14, 0x4a3a50); for (const d of [-1, 1]) shots.wave(b.x + d * 60, b.y, d, 470 * this.speed, 13, 1.9); }
  private setVisible(v: boolean) { this.c.setVisible(v); this.heart.setVisible(v); this.eye.setVisible(v); }

  private target(dt: number): [Q, number] {
    const T = this.stT, br = Math.sin(this.t * 1.8), b = this.body, sp = Math.abs(b.vx), S0 = STAND;
    switch (this.st) {
      case 'dormant': return [{ by: 34, br: 0, neck: 96, head: 40, legs: [[70, -128], [62, -124], [66, 118], [58, 112]] }, 6];
      case 'intro': return [T < 1 ? { ...S0, by: 8 * (1 - T), neck: 80 - T * 40 } : { ...S0, br: -4, neck: 6 + Math.sin(this.t * 40) * 1.5, head: -34 }, 5];
      case 'sweepUp': return [{ by: 10, br: 5, neck: 92, head: 34, legs: [[14, -26], [-2, -20], [26, 6], [-14, 16]] }, 14];
      case 'sweep': return [T < 0.24 ? { by: -4, br: -9, neck: 24, head: -36, legs: [[-22, -12], [-34, -12], [34, 14], [8, 26]] } : { ...S0, neck: 30 }, 30];
      case 'paw': return [{ by: 6, br: 4, neck: 78, head: 40, legs: [[10, -20], [0, -16], [6, 4], [Math.sin(this.t * 17) * 34, 44]] }, 16];
      case 'charge': { this.gait += (sp * dt) / 74; const g = this.gait, L = (o: number, k: number): [number, number] => [Math.sin(g + o) * 50, k * (18 + Math.max(0, Math.cos(g + o)) * 58)]; return [{ by: Math.sin(g * 1) * 7, br: Math.sin(g + 0.7) * 6, neck: 72, head: 36, legs: [L(0, -1), L(0.55, -1), L(2.7, 1), L(3.2, 1)] }, 40]; }
      case 'stunned': return [{ by: 24, br: 9 + br, neck: 112, head: 26 + Math.sin(this.t * 3) * 5, legs: [[20, -46], [4, -42], [66, 104], [52, 92]] }, 10];
      case 'rear': return [{ by: -28, br: -40 - Math.sin(this.t * 50) * 1.2, neck: 20, head: 20, legs: [[34, -26], [24, -20], [84, 76], [66, 92]] }, 9];
      case 'stomp': return [{ by: 12, br: 7, neck: 66, head: 24, legs: [[8, -26], [-4, -22], [16, 10], [2, 10]] }, 36];
      case 'roots': case 'echoes': return [{ by: 2, br: -3, neck: 2 + Math.sin(this.t * 36) * 1.2, head: -30, legs: [[8, -16], [-6, -12], [14, 6], [-10, 10]] }, 10];
      case 'shift': return [{ by: -6, br: -9, neck: -4 + Math.sin(this.t * 44) * 2.4, head: -40, legs: [[16, -22], [-10, -16], [26, 8], [-16, 14]] }, 10];
      case 'buck': return [T < this.windup ? { by: 26, br: 7, neck: 66, head: 26, legs: [[34, -76], [24, -70], [20, 40], [8, 36]] } : { by: -16, br: 20, neck: 86, head: 10, legs: [[-86, -8], [-70, -14], [16, 12], [-4, 14]] }, T < this.windup ? 16 : 44];
      case 'crouch': case 'gather': return [{ by: 30, br: 0, neck: 50, head: 10, legs: [[36, -78], [26, -72], [38, 74], [26, 70]] }, 16];
      case 'bound': case 'air': return [{ by: 0, br: b.vy < 0 ? -20 : 12, neck: 44, head: 4, legs: [[-30, -30], [-42, -24], [54, 70], [44, 84]] }, 14];
      case 'crash': return [{ by: 26, br: 0, neck: 74, head: 22, legs: [[34, -70], [22, -64], [36, 66], [24, 62]] }, 30];
      case 'dying': return [T < 1.1 ? { by: 0, br: 0, neck: 60, head: 20, legs: S0.legs } : { by: 34, br: 0, neck: T > 2.4 ? 66 : 84, head: T > 2.4 ? 8 : 30, legs: [[70, -128], [62, -124], [66, 118], [58, 112]] }, 4];
    }
    if (sp > 12) { this.gait += (sp * dt * Math.sign(b.vx) * this.facing) / 34; const g = this.gait, L = (o: number, k: number): [number, number] => [Math.sin(g + o) * 24, k * (10 + Math.max(0, Math.cos(g + o)) * 34)]; return [{ by: Math.abs(Math.sin(g)) * -3, br: 0, neck: 46 + br * 2, head: 12, legs: [L(0, -1), L(3.14, -1), L(4.7, 1), L(1.57, 1)] }, 16]; }
    return [{ ...S0, by: br * 1.6, neck: 42 + br * 3, head: 10 + br * 2 }, 8];
  }
  render(dt: number) {
    const [T, rate] = this.target(dt), q = this.q, b = this.body, D = (a: number, v: number) => damp(a, v, rate, dt);
    q.by = D(q.by, T.by); q.br = D(q.br, T.br); q.neck = D(q.neck, T.neck); q.head = D(q.head, T.head); q.legs.forEach((l, i) => { l[0] = D(l[0], T.legs[i][0]); l[1] = D(l[1], T.legs[i][1]); });
    this.shown = this.st === 'dying' ? 1 - smooth((this.stT - 2.6) / 2) : 1; this.c.setPosition(b.x, b.y).setScale(this.facing, 1).setAlpha(this.shown);
    const r = q.br * RAD, cy = -118 + q.by, R = (x: number, y: number): [number, number] => [x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)];
    // Rearing pivots over the hind legs.
    const lift = q.br < -14 ? (q.br + 14) * 0.9 : 0; this.im.body.setPosition(...R(0, lift)).setRotation(r);
    [[-74, 16], [-62, 18], [62, 20], [74, 18]].forEach(([x, y], i) => { const [hx, hy] = R(x, y + lift), a = r * (i < 2 ? 0.25 : 1) - q.legs[i][0] * RAD, kx = hx - Math.sin(a) * 52, ky = hy + Math.cos(a) * 52, sr = a + q.legs[i][1] * RAD; this.im[`t${i}`].setPosition(hx, hy).setRotation(a); this.im[`s${i}`].setPosition(kx, ky).setRotation(sr); });
    const [nx, ny] = R(78, -18 + lift), na = r + q.neck * RAD; this.im.neck.setPosition(nx, ny).setRotation(na); const hx = nx + Math.sin(na) * 82, hy = ny - Math.cos(na) * 82, ha = r + q.head * RAD; this.im.head.setPosition(hx, hy).setRotation(ha);
    this.headPos = { x: b.x + (hx + Math.cos(ha) * 11) * this.facing, y: b.y + hy }; const [ex, ey] = R(34, 10 + lift); this.heartPos = { x: b.x + ex * this.facing, y: b.y + ey };
    if (this.flashT > 0) for (const k in this.im) this.im[k].setTintFill(0xffffff); else { this.resetTint(); if (this.phase === 3 && this.alive) this.im.body.setTint(0xe8b0ff); }
    const pulse = 0.5 + 0.5 * Math.sin(this.t * (this.phase * 3 + 1)), open = this.st === 'stunned', calm = !this.alive, awake = this.st !== 'dormant';
    this.heart.setPosition(this.heartPos.x, this.heartPos.y).setScale(open ? 1.8 + pulse * 0.5 : 0.9 + pulse * 0.25).setTint(calm ? 0xffc890 : open ? 0xffb0f8 : 0xd870ff).setAlpha((open ? 0.95 : awake ? 0.6 : 0.25) * this.shown);
    this.eye.setPosition(this.headPos.x, this.headPos.y).setTint(calm ? 0xffb870 : 0xff90f8).setAlpha(awake ? 0.9 * this.shown : 0);
    this.w.fx.light.flash(b.x, b.y - 90, 420, calm ? 0xffc890 : 0xb890d8, 0.75 * this.shown); this.w.fx.light.flash(this.heartPos.x, this.heartPos.y, open ? 300 : 190, calm ? 0xffc890 : 0xe080ff, (0.5 + pulse * 0.3) * this.shown * (awake ? 1 : 0.5));
    const warn = this.st === 'sweepUp' || this.st === 'paw' || this.st === 'rear' || this.st === 'crouch' || this.st === 'buck' || this.st === 'gather'; if (warn) { this.w.fx.light.flash(this.headPos.x, this.headPos.y - 40, 220, 0xff90e0, lerp(0.2, 1, Math.min(1, this.stT / 0.5))); if (Math.random() < 0.4) this.w.fx.burst('ember', this.headPos.x + rnd(-30, 30), this.headPos.y - rnd(20, 90), 1, 0xff90e0); }
  }
  destroy() { this.c.destroy(); this.heart.destroy(); this.eye.destroy(); this.shadow.destroy(); this.g.destroy(); }
}
