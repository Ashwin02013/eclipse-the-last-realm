import type Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import type { World } from '../../core/World';
import { audio } from '../../systems/audio/Audio';
import { blob, curve, linear, paint, poly, radial } from '../../utils/canvas';
import { approach, clamp, damp, rnd } from '../../utils/math';
import { Humanoid, idlePose, keyed, pose, runPose, swingPose, type Look, type Pose } from '../Humanoid';
import { HOLLOW_LOOK } from '../looks';
import { Enemy } from './Enemy';

const flashAll = (c: Phaser.GameObjects.Container, on: boolean) => c.each((o: Phaser.GameObjects.Image) => (on ? o.setTintFill(0xffffff) : o.clearTint()));

type BS = 'under' | 'hunt' | 'rumble' | 'burst' | 'gnaw' | 'dig';
/** Swims through the floor and comes up under your feet. */
export class Burrower extends Enemy<BS> {
  private c; private jaw: Phaser.GameObjects.Image[] = []; private depth = 50;
  constructor(w: World, x: number, y: number) {
    super('burrower', w, x, y, 'under'); const s = w.scene;
    paint(s, 'bu_body', 90, 80, (g) => { g.translate(45, 70); g.fillStyle = linear(g, -60, 10, [[0, '#7a6ab0'], [0.5, '#3c3468'], [1, '#141028']]); curve(g, [-26, 8, -30, -22, -20, -50, 0, -58, 20, -50, 30, -22, 26, 8]); g.fill(); g.strokeStyle = '#b8a8f0'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-26 + i * 2, -8 - i * 12); g.quadraticCurveTo(0, 2 - i * 12, 26 - i * 2, -8 - i * 12); g.stroke(); } g.fillStyle = '#ff9af0'; for (const [x2, y2] of [[-10, -44], [0, -49], [10, -44]]) blob(g, x2, y2, 2.8); }, 2);
    paint(s, 'bu_jaw', 30, 50, (g) => { g.fillStyle = linear(g, 0, 50, [[0, '#f0e4d0'], [1, '#5a4a78']]); g.beginPath(); g.moveTo(6, 48); g.quadraticCurveTo(-4, 18, 18, 1); g.quadraticCurveTo(14, 24, 24, 46); g.fill(); }, 2);
    this.jaw = [-1, 1].map((d) => s.add.image(d * 12, -26, 'bu_jaw').setOrigin(0.5, 0.95).setScale(0.5 * d, 0.5)); this.c = s.add.container(x, y, [...this.jaw, s.add.image(0, 0, 'bu_body').setOrigin(0.5, 0.88).setScale(0.5)]).setDepth(DEPTH.terrain - 0.3);
  }
  private get up() { return this.st === 'burst' || this.st === 'gnaw'; }
  hurtRects() { return this.up ? super.hurtRects() : []; }
  protected sees() { return this.p.alive && this.dist < this.def.sight && Math.abs(this.dy) < 130; }
  protected think(dt: number) {
    const b = this.body, { fx } = this.w, move = (v: number) => { if (!b.floorAhead(this.w.grid, Math.sign(v) || 1, 4)) v = 0; b.vx = approach(b.vx, v, 1400 * dt); }; if (!this.up && Math.abs(b.vx) > 30 && Math.random() < 0.35) fx.burst('dust', b.x + rnd(-14, 14), b.y, 1, 0x9a90c0);
    switch (this.st) {
      case 'under': move(Math.sin(this.t * 0.6) * this.def.speed); if (this.aware) { this.notice(); audio.play('rattle', 0.6, 0.7); this.go('hunt'); } break;
      case 'hunt': move(clamp(this.dx * 3, -1, 1) * this.def.chase); if (!this.aware) this.go('under'); if (Math.abs(this.dx) < 24 && this.cooldown <= 0 && this.p.body.grounded) { audio.play('warn', 0.5, 1.4); this.go('rumble'); } break;
      case 'rumble': move(0); fx.burst('dust', b.x + rnd(-24, 24), b.y, 1, 0xc8b8f0); fx.light.flash(b.x, b.y, 110, 0xff90f0, 0.8); if (this.stT > 0.5) { audio.play('spike'); fx.burst('shard', b.x, b.y, 12, 0x4a4468); fx.shake(4); this.go('burst'); } break;
      case 'burst': b.vx = 0; if (this.stT < 0.2) this.strike({ x: b.x - 34, y: b.y - 84, w: 68, h: 84 }, this.def.damage, 240, false); if (this.stT > 0.3) this.go('gnaw'); break;
      case 'gnaw': b.vx = 0; this.facePlayer(); if (this.stT > 0.5 && this.stT < 0.66) this.strike(this.ahead(0, -56, 66, 50), this.def.damage * 0.7, 260); if (this.stT > 1.5) this.go('dig'); break;
      case 'dig': b.vx = 0; if (this.stT > 0.4) { this.cooldown = 0.8 + rnd(0, 0.8); this.go('hunt'); } break;
    }
  }
  protected onStagger() { this.go('gnaw'); this.stT = 0.7; }
  protected draw(dt: number) { const b = this.body; this.depth = damp(this.depth, !this.alive ? 60 : this.up ? 0 : 62, this.st === 'burst' ? 26 : 9, dt); const bite = this.st === 'gnaw' ? Math.abs(Math.sin(this.stT * 7)) : 0.3; this.c.setPosition(b.x, b.y + this.depth).setAlpha(this.alive ? 1 : Math.max(0, 1 - this.dieT)).setRotation(this.up ? this.facing * 0.14 + Math.sin(this.t * 4) * 0.06 : 0); this.jaw.forEach((j, i) => j.setRotation((i ? 1 : -1) * bite * 0.5)); flashAll(this.c, this.flashT > 0); if (this.up && this.alive) this.w.fx.light.flash(b.x, b.y - 40, 130, 0xe090ff, 0.7); }
  destroy() { super.destroy(); this.c.destroy(); }
}

type PS = 'idle' | 'swell' | 'puff' | 'spent';
/** Rooted fungus that lobs spores; a cloud guards anyone who comes too close. */
export class Sporecap extends Enemy<PS> {
  private im; private near = false; constructor(w: World, x: number, y: number) { super('spore', w, x, y, 'idle'); paint(w.scene, 'sp_body', 100, 110, (g) => { g.translate(50, 106); g.fillStyle = linear(g, -60, 0, [[0, '#d8c8e8'], [1, '#4a3c68']]); g.beginPath(); g.moveTo(-20, 3); g.quadraticCurveTo(-24, -30, -13, -56); g.lineTo(13, -56); g.quadraticCurveTo(26, -30, 22, 3); g.fill(); g.fillStyle = linear(g, -98, -44, [[0, '#ffa8c8'], [0.5, '#b03c80'], [1, '#4a1440']]); g.beginPath(); g.moveTo(-44, -48); g.quadraticCurveTo(-40, -98, 0, -100); g.quadraticCurveTo(40, -98, 44, -48); g.quadraticCurveTo(0, -34, -44, -48); g.fill(); g.fillStyle = '#ffe0f0'; for (const [a, b, r] of [[-22, -70, 6], [4, -84, 7], [24, -64, 5]]) blob(g, a, b, r, r * 0.8); g.fillStyle = '#1a0c1e'; blob(g, -7, -34, 3, 5); blob(g, 8, -34, 3, 5); g.beginPath(); g.ellipse(1, -20, 6, 4, 0, 0, 7); g.fill(); }, 2); this.im = w.scene.add.image(x, y + 3, 'sp_body').setOrigin(0.5, 0.97).setScale(0.5 * 1.25).setDepth(DEPTH.enemy); }
  protected sees() { return this.p.alive && this.dist < this.def.sight; }
  protected think(dt: number) {
    const b = this.body; b.vx = approach(b.vx, 0, 1500 * dt); this.facePlayer();
    switch (this.st) {
      case 'idle': if (this.aware && this.cooldown <= 0) { this.near = this.dist < 130; audio.play('chitter', 0.6, 0.6); this.go('swell'); } break;
      case 'swell': if (this.stT > (this.near ? 0.5 : 0.7)) { audio.play('flame', 0.6, 1.3); if (this.near) { this.w.fx.burst('dust', b.x, b.y - 40, 26, 0xff90c8); this.w.fx.ring(b.x, b.y - 40, 130, 0xff90c8, 300); this.strike({ x: b.x - 120, y: b.y - 130, w: 240, h: 130 }, this.def.damage, 420); } else for (const k of [0.75, 1, 1.25]) this.w.shots.lob(b.x, b.y - 66, clamp(this.dx * 0.95 * k, -460, 460), -560, this.def.damage); this.go('puff'); } break;
      case 'puff': if (this.stT > 0.3) this.go('spent'); break; case 'spent': if (this.stT > 1.3) { this.cooldown = rnd(0.2, 0.8); this.go('idle'); } break;
    }
  }
  protected draw(dt: number) { const b = this.body, S = this.st, k = S === 'swell' ? Math.min(1, this.stT * 2) : S === 'puff' ? -0.7 : 0; void dt; this.im.setPosition(b.x, b.y + 3).setScale(0.62 * (1 + k * 0.2), 0.62 * (1 + k * 0.12 + 0.025 * Math.sin(this.t * 3))).setAlpha(this.alive ? 1 : Math.max(0, 1 - this.dieT)).setRotation(Math.sin(this.t * 1.6) * 0.04); if (this.flashT > 0) this.im.setTintFill(0xffffff); else if (S === 'swell' && this.stT > 0.3) this.im.setTint(0xffc0e0); else if (S === 'spent') this.im.setTint(0x9a90b0); else this.im.clearTint(); if (this.alive) this.w.fx.light.flash(b.x, b.y - 60, 170 + k * 60, 0xff80c0, 0.6); }
  destroy() { super.destroy(); this.im.destroy(); }
}

type WS = 'drift' | 'track' | 'lock' | 'fire' | 'cool';
/** Stone eye. Its beam follows you, locks, then burns the line it locked on. */
export class Watcher extends Enemy<WS> {
  private c; private iris; private g; private a = 0; constructor(w: World, x: number, y: number) { super('watcher', w, x, y, 'drift'); this.gravity = 0; const s = w.scene; paint(s, 'wa_shell', 90, 90, (g) => { g.translate(45, 45); g.fillStyle = linear(g, -40, 40, [[0, '#b8b8a4'], [0.5, '#6a6c62'], [1, '#2a2c2a']]); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; poly(g, [Math.cos(a) * 25, Math.sin(a) * 25, Math.cos(a + 0.3) * 41, Math.sin(a + 0.3) * 41, Math.cos(a + 0.8) * 25, Math.sin(a + 0.8) * 25]); g.fill(); } blob(g, 0, 0, 28); g.fillStyle = '#14161a'; blob(g, 0, 0, 19); }, 2); paint(s, 'wa_iris', 40, 40, (g) => { radial(g, 20, 20, 18, [[0, '#fff'], [0.3, '#ffe070'], [0.7, '#e08020'], [1, 'rgba(200,80,20,0)']]); g.fillStyle = '#140a06'; blob(g, 20, 20, 3, 9); }, 2); this.iris = s.add.image(0, 0, 'wa_iris').setScale(0.5); this.c = s.add.container(x, y, [s.add.image(0, 0, 'wa_shell').setScale(0.62), this.iris]).setDepth(DEPTH.enemy); this.g = s.add.graphics().setDepth(DEPTH.glow); }
  protected sees() { return this.p.alive && this.dist < this.def.sight && this.w.grid.clear(this.body.x, this.body.cy, this.p.body.x, this.p.body.cy); }
  private end() { let n = 0; while (n < 1000 && !this.w.grid.solidPx(this.body.x + Math.cos(this.a) * n, this.body.cy + Math.sin(this.a) * n)) n += 12; return n; }
  protected think(dt: number) {
    const b = this.body, to = Math.atan2(this.dy, this.dx), S = this.st; b.vx = damp(b.vx, clamp(this.home.x + Math.sin(this.t * 0.5) * 80 - b.x, -40, 40), 3, dt); b.vy = damp(b.vy, clamp(this.home.y + Math.sin(this.t * 1.1) * 16 - b.y, -40, 40), 3, dt);
    if (S === 'drift') { this.a = to; if (this.aware) { this.notice(); audio.play('charge', 0.5, 0.8); this.go('track'); } } else if (S === 'track') { const d = Math.atan2(Math.sin(to - this.a), Math.cos(to - this.a)); this.a += clamp(d, -2.4 * dt, 2.4 * dt); if (!this.aware) this.go('drift'); if (this.stT > 1.1) { audio.play('warn', 0.6, 1.5); this.go('lock'); } } else if (S === 'lock') { if (this.stT > 0.42) { audio.play('flame', 0.8, 0.8); this.w.fx.shake(3); this.go('fire'); } }
    else if (S === 'fire') { const n = this.end(), p = this.p.hurtRect(), px = p.x + p.w / 2 - b.x, py = p.y + p.h / 2 - b.cy, al = px * Math.cos(this.a) + py * Math.sin(this.a), off = Math.abs(-px * Math.sin(this.a) + py * Math.cos(this.a)); if (al > 0 && al < n && off < 34) this.strike(this.p.hurtRect(), this.def.damage, 260, true); if (this.stT > 0.45) this.go('cool'); } else if (this.stT > 1.5) this.go(this.aware ? 'track' : 'drift');
  }
  protected onStagger() { this.go('cool'); }
  protected draw() { const b = this.body, S = this.st; this.c.setPosition(b.x, b.cy).setAlpha(this.alive ? 1 : Math.max(0, 1 - this.dieT)).setRotation(this.alive ? 0 : this.dieT * 4); this.iris.setPosition(Math.cos(this.a) * 7, Math.sin(this.a) * 7).setVisible(S !== 'cool'); flashAll(this.c, this.flashT > 0); this.g.clear(); if (!this.alive || this.stagger > 0) return; this.w.fx.light.flash(b.x, b.cy, S === 'fire' ? 320 : 150, 0xffc060, S === 'cool' ? 0.3 : 0.8); if (S === 'track' || S === 'lock' || S === 'fire') { const n = this.end(), x = b.x + Math.cos(this.a) * n, y = b.cy + Math.sin(this.a) * n, k = S === 'fire' ? 1 - this.stT / 0.5 : 0; if (S === 'fire') { this.g.lineStyle(34 * k + 6, 0xff9030, 0.35).lineBetween(b.x, b.cy, x, y).lineStyle(14 * k + 3, 0xfff0c0, 0.95).lineBetween(b.x, b.cy, x, y); this.w.fx.burst('ember', x, y, 2, 0xffa040); this.w.fx.light.flash(x, y, 220, 0xffa040, 0.9); } else this.g.lineStyle(S === 'lock' ? 3 : 1.4, 0xffc060, S === 'lock' ? 0.8 : 0.3).lineBetween(b.x, b.cy, x, y); } }
  destroy() { super.destroy(); this.c.destroy(); this.g.destroy(); }
}

const KNIGHT_LOOK: Look = { ...HOLLOW_LOOK, scale: 1.22, limb: 1.2, leg: '#3c3e38', legLit: '#b0b29c', arm: '#4a4c44', armLit: '#c8caae', hand: '#6a6a5a',
  drawTorso(g) { g.fillStyle = linear(g, -36, 6, [[0, '#9a9a84'], [0.5, '#5a5c50'], [1, '#26282a']]); curve(g, [-11, 5, -12, -10, -17, -25, -9, -35, 7, -35, 16, -25, 12, -9, 10, 5]); g.fill(); g.strokeStyle = '#ffe8a0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-6, -28); g.lineTo(2, -18); g.lineTo(-3, -8); g.moveTo(9, -24); g.lineTo(6, -12); g.stroke(); radial(g, 2, -18, 8, [[0, 'rgba(255,230,140,0.9)'], [1, 'rgba(255,180,60,0)']]); },
  drawHead(g) { g.fillStyle = linear(g, -28, 5, [[0, '#a8a890'], [1, '#3e403c']]); curve(g, [-8, 4, -10, -9, -7, -21, 2, -25, 10, -18, 11, -5, 7, 5]); g.fill(); g.fillStyle = '#101214'; g.fillRect(1, -12, 10, 3.4); g.fillStyle = '#ffe070'; g.fillRect(4, -11.6, 4.4, 2.4); g.fillStyle = '#6a6c5e'; poly(g, [-4, -23, 0, -38, 5, -23]); g.fill(); } };
type KS = 'stand' | 'march' | 'up' | 'cut' | 'up2' | 'cut2' | 'leapUp' | 'leap' | 'land' | 'rest';
/** Temple guard with a greatsword: two measured cuts, or a leap if you run. */
export class RelicKnight extends Enemy<KS> {
  private rig; private anim = 0; constructor(w: World, x: number, y: number) { super('knight', w, x, y, 'stand'); this.armour = 0.8; this.rig = new Humanoid(w.scene, KNIGHT_LOOK, 'rk', 'wp_greatsword', DEPTH.enemy); }
  protected think(dt: number) {
    const b = this.body, d = Math.abs(this.dx), { fx, shots } = this.w;
    switch (this.st) {
      case 'stand': this.walk(0, dt); if (this.aware) { this.notice(); audio.play('rattle', 0.8, 0.7); this.go('march'); } break;
      case 'march': this.facePlayer(); this.walk(d > 90 ? this.facing * this.def.chase : 0, dt); if (!this.aware) this.go('stand'); if (this.cooldown <= 0 && Math.abs(this.dy) < 150) { if (d < 130) this.go('up'); else if (d > 220 && d < 440 && this.bold(0.04)) { audio.play('warn', 0.6); this.go('leapUp'); } } break;
      case 'up': this.walk(0, dt); if (this.stT < 0.3) this.facePlayer(); if (this.stT > 0.58) { audio.play('swingHeavy'); b.vx = this.facing * 280; this.go('cut'); } break;
      case 'cut': this.walk(0, dt); if (this.stT > 0.04 && this.stT < 0.2) this.strike(this.ahead(0, -118, 132, 118), this.def.damage, 380); if (this.stT > 0.34) this.go(d < 180 && this.bold(0.7) ? 'up2' : 'rest'); break;
      case 'up2': this.walk(0, dt); this.facePlayer(); if (this.stT > 0.42) { audio.play('swingHeavy', 1, 1.1); b.vx = this.facing * 320; this.go('cut2'); } break;
      case 'cut2': this.walk(0, dt); if (this.stT > 0.04 && this.stT < 0.22) this.strike(this.ahead(-20, -130, 150, 130), this.def.damage * 1.15, 460); if (this.stT > 0.4) this.go('rest'); break;
      case 'leapUp': this.walk(0, dt); this.facePlayer(); if (this.stT > 0.5) { b.vx = clamp(this.dx * 1.35, -640, 640); b.vy = -760; b.grounded = false; this.go('leap'); } break;
      case 'leap': if (b.grounded && this.stT > 0.12) { b.vx = 0; audio.play('slam', 0.8, 1.2); fx.shake(9); fx.burst('shard', b.x, b.y, 12, 0x7a7a6a); for (const k of [-1, 1]) shots.wave(b.x + k * 40, b.y, k, 380, this.def.damage * 0.6, 0.6); this.strike({ x: b.x - 80, y: b.y - 90, w: 160, h: 90 }, this.def.damage, 420, false); this.go('land'); } break;
      case 'land': this.walk(0, dt); if (this.stT > 0.75) this.go('rest'); break; case 'rest': this.walk(0, dt); if (this.stT > 0.6) { this.cooldown = 0.5 + rnd(0, 0.7); this.go('march'); } break;
    }
  }
  protected onStagger() { this.go('rest'); }
  private target(dt: number): [Pose, number] { const S = this.st; if (!this.alive) return [keyed([[0, pose({ t: -20 })], [0.5, pose({ t: 40, lf: 80, kf: 110, lb: 20, kb: 100, y: 14 })], [1.2, pose({ t: 14, rot: 80, y: 26 })]], this.dieT), 10]; if (this.stagger > 0) return [pose({ t: -20, h: -16, af: -20, ab: 50, lf: 30, kf: 40 }), 18]; if (S === 'up') return [swingPose('down', 0.2, 0.3, 0.6), 11]; if (S === 'cut') return [swingPose('down', 0.32 + this.stT * 1.4, 0.3, 0.6), 44]; if (S === 'up2') return [swingPose('up', 0.15, 0.3, 0.6), 14]; if (S === 'cut2') return [swingPose('up', 0.32 + this.stT * 1.4, 0.3, 0.6), 44]; if (S === 'leapUp') return [pose({ t: 30, af: 40, lf: 60, kf: 90, lb: 10, kb: 80, y: 10 }), 14]; if (S === 'leap') return [swingPose('down', 0.2, 0.3, 0.6), 18]; if (S === 'land') return [pose({ t: 36, af: 50, lf: 60, kf: 80, lb: -10, kb: 60, y: 12 }), 40]; const sp = Math.abs(this.body.vx); if (sp > 10) { this.anim += (sp * dt) / 28; return [{ ...runPose(this.anim, 0.3), w: 20 }, 16]; } return [idlePose(this.t, pose({ t: 6, af: 20, ef: 20, w: -10 })), 9]; }
  protected draw(dt: number) { const b = this.body, [p, r] = this.target(dt); this.rig.toward(p, r, dt); this.rig.apply(b.x, b.y + 1, this.facing, 90, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null); this.rig.setAlpha(this.alive ? 1 : Math.max(0, 1.8 - this.dieT * 1.3)); if (this.alive) { this.w.fx.light.flash(b.x, b.y - 70, 150, 0xffe080, 0.6); if (['up', 'up2', 'leapUp'].includes(this.st)) this.w.fx.light.flash(this.rig.tip.x, this.rig.tip.y, 130, 0xfff0b0, 0.95); } }
  destroy() { super.destroy(); this.rig.destroy(); }
}

type HS = 'prowl' | 'circle' | 'crouch' | 'pounce' | 'skid' | 'howl';
/** Shadow hound. Runs rings, pounces the full gap, and howls the pack into a rush. */
export class Stalker extends Enemy<HS> {
  private c; private legs: Phaser.GameObjects.Image[] = []; private side = 1; rage = 0;
  constructor(w: World, x: number, y: number) {
    super('stalker', w, x, y, 'prowl'); const s = w.scene; paint(s, 'ds_body', 150, 90, (g) => { g.translate(70, 60); g.fillStyle = linear(g, -44, 24, [[0, '#4a2f6e'], [0.6, '#1c1030'], [1, '#0a0614']]); curve(g, [-46, 8, -50, -14, -30, -26, 4, -24, 30, -34, 48, -36, 68, -24, 72, -12, 56, -8, 40, 2, 20, 12, -20, 8]); g.fill(); for (let i = 0; i < 7; i++) { poly(g, [-40 + i * 11, -20, -46 + i * 11, -40 - (i % 2) * 8, -30 + i * 11, -22]); g.fill(); } poly(g, [44, -34, 38, -54, 56, -34]); g.fill(); poly(g, [-44, -4, -72, -22, -66, 2, -48, 10]); g.fill(); g.strokeStyle = '#a878e8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-46, -12); g.quadraticCurveTo(-10, -30, 30, -33); g.stroke(); g.fillStyle = '#ff80c0'; blob(g, 56, -25, 3.6, 2.2, 0.3); g.fillStyle = '#f0e0ff'; for (let i = 0; i < 4; i++) { poly(g, [54 + i * 5, -10, 56 + i * 5, -4, 58 + i * 5, -10.5]); g.fill(); } }, 2);
    paint(s, 'ds_leg', 24, 44, (g) => { g.strokeStyle = '#180e2a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(10, 5); g.lineTo(15, 20); g.lineTo(9, 38); g.stroke(); }, 2); this.legs = [-28, -16, 22, 34].map((lx) => s.add.image(lx, -28, 'ds_leg').setOrigin(0.42, 0.1).setScale(0.5 * 1.5)); this.c = s.add.container(x, y, [...this.legs, s.add.image(0, -30, 'ds_body').setOrigin(70 / 150, 60 / 90).setScale(0.62)]).setDepth(DEPTH.enemy);
  }
  protected think(dt: number) {
    const b = this.body, d = Math.abs(this.dx); this.rage -= dt; const v = this.def.chase * (this.rage > 0 ? 1.3 : 1);
    switch (this.st) {
      case 'prowl': this.walk(this.facing * this.def.speed, dt); if (b.hitWall || !b.floorAhead(this.w.grid, this.facing, 20) || (Math.abs(b.x - this.home.x) > 200 && Math.sign(b.x - this.home.x) === this.facing)) this.facing = -this.facing as 1 | -1; if (this.aware) { this.notice(); this.go(this.bold(0.5) ? 'howl' : 'circle'); } break;
      case 'howl': this.walk(0, dt); if (this.stT > 0.15 && this.stT < 0.15 + dt * 1.1) { audio.play('stag', 0.4, 1.9); this.w.fx.ring(b.x, b.y - 30, 260, 0xc080ff, 500); for (const f of this.w.foes) if (f instanceof Stalker && f.alive && Math.abs(f.body.x - b.x) < 600) { f.rage = 5; f.aware = 5; } } if (this.stT > 0.8) this.go('circle'); break;
      case 'circle': { const want = this.p.body.x + this.side * 200; this.facing = (Math.abs(want - b.x) > 40 ? Math.sign(want - b.x) : Math.sign(this.dx)) as 1 | -1 || 1; this.walk(Math.abs(want - b.x) > 40 ? this.facing * v : 0, dt); if (b.hitWall || !b.floorAhead(this.w.grid, this.facing, 20)) this.side = -this.side; if (!this.aware) this.go('prowl'); if (this.cooldown <= 0 && d < 300 && d > 90 && b.grounded && Math.abs(this.dy) < 140) { this.facePlayer(); audio.play('rattle', 0.5, 0.6); this.go('crouch'); } break; }
      case 'crouch': this.walk(0, dt); this.facePlayer(); if (this.stT > (this.rage > 0 ? 0.3 : 0.44)) { b.vx = this.facing * clamp(d * 2.1, 380, 720); b.vy = -400; b.grounded = false; audio.play('dash', 0.7, 0.9); this.go('pounce'); } break;
      case 'pounce': this.strike(this.ahead(-20, -60, 82, 56), this.def.damage, 340); if (b.grounded && this.stT > 0.1) this.go('skid'); break;
      case 'skid': b.vx = approach(b.vx, 0, 1300 * dt); if (this.stT > 0.5) { this.cooldown = (this.rage > 0 ? 0.4 : 1) + rnd(0, 0.6); this.side = Math.sign(-this.dx) || 1; if (Math.random() < 0.4) this.side = -this.side; this.go('circle'); } break;
    }
  }
  protected onStagger() { this.go('skid'); }
  protected draw() { const b = this.body, S = this.st, run = Math.abs(b.vx) > 20 && b.grounded, cr = S === 'crouch'; this.c.setPosition(b.x, b.y + (cr ? 8 : 0)).setScale(this.facing, cr ? 0.84 : 1).setAlpha(this.alive ? 1 : Math.max(0, 1 - this.dieT * 1.2)).setRotation(!this.alive ? this.dieT * this.facing : !b.grounded ? this.facing * clamp(b.vy / 1100, -0.4, 0.4) : 0); this.legs.forEach((l, i) => l.setRotation(!b.grounded ? (i < 2 ? 0.8 : -0.9) : run ? Math.sin(this.t * 17 + (i % 2) * 0.7 + (i < 2 ? 0 : 2.6)) * 0.75 : 0)); flashAll(this.c, this.flashT > 0); if (this.alive) { this.w.fx.light.flash(b.x + this.facing * 40, b.y - 46, cr ? 150 : 100, this.rage > 0 ? 0xff5090 : 0xd080ff, 0.75); if (Math.random() < 0.12) this.w.fx.burst('dust', b.x + rnd(-36, 30), b.y - 40, 1, 0x3a2458); } }
  destroy() { super.destroy(); this.c.destroy(); }
}

const MAGE_LOOK: Look = { ...HOLLOW_LOOK, scale: 1.1, limb: 0.8, leg: '#140c20', legLit: '#5a4080', arm: '#24163a', armLit: '#b080e0', hand: '#e8d0f0',
  drawTorso(g) { g.fillStyle = linear(g, -34, 6, [[0, '#4a2a68'], [1, '#160c24']]); curve(g, [-10, 6, -10, -11, -13, -25, -5, -33, 6, -32, 12, -24, 10, -9, 11, 6]); g.fill(); g.strokeStyle = '#ff90c0'; g.lineWidth = 1.4; g.beginPath(); g.arc(1, -17, 6, 0, 7); g.stroke(); },
  drawHead(g) { g.fillStyle = '#0c0614'; curve(g, [-6, 2, -8, -10, -3, -20, 6, -20, 10, -10, 7, 0]); g.fill(); g.strokeStyle = '#ffb0d0'; g.lineWidth = 2.4; g.beginPath(); g.arc(3, -10, 8, -2.4, 1.2); g.stroke(); g.fillStyle = '#ffd0e8'; blob(g, 5, -9, 1.8, 1.4); g.fillStyle = '#331a4a'; curve(g, [-9, 8, -13, -8, -8, -26, 2, -36, 8, -24, 2, -18, -4, -6]); g.fill(); },
  drawSkirt(g) { g.fillStyle = linear(g, -4, 40, [[0, '#331a4a'], [1, 'rgba(20,10,34,0.1)']]); g.beginPath(); g.moveTo(-11, -5); g.quadraticCurveTo(-20, 20, -18, 40); g.lineTo(15, 40); g.quadraticCurveTo(16, 18, 11, -5); g.fill(); } };
type VS = 'idle' | 'float' | 'spikes' | 'orbs' | 'blink' | 'slam';
/** Calls thorns up through the floor and never stands where you last saw it. */
export class Voidmage extends Enemy<VS> {
  private rig; private vis = 1; private n = 0; constructor(w: World, x: number, y: number) { super('voidmage', w, x, y, 'idle'); this.rig = new Humanoid(w.scene, MAGE_LOOK, 'vm', 'wp_staff', DEPTH.enemy); }
  hurtRects() { return this.st === 'blink' ? [] : super.hurtRects(); }
  protected think(dt: number) {
    const b = this.body, { shots, grid, fx } = this.w; this.walk(0, dt); if (this.st !== 'idle') this.facePlayer();
    switch (this.st) {
      case 'idle': if (this.aware) { this.notice(); audio.play('whisper', 1, 0.6); this.cooldown = 0.6; this.go('float'); } break;
      case 'float': if (!this.aware) this.go('idle'); else if (this.dist < 120) this.go(this.bold(0.4) ? 'slam' : 'blink'); else if (this.cooldown <= 0) { audio.play('charge', 0.6, 0.7); this.go(this.bold(0.5) && this.p.body.grounded ? 'spikes' : 'orbs'); } break;
      case 'spikes': if (this.stT > 0.5 && this.n < 4 && this.stT > 0.5 + this.n * 0.2) { const x = this.p.body.x + (this.n - 1) * 52 * (this.p.body.vx >= 0 ? 1 : -1); let y = this.p.body.y - 10; for (let i = 0; i < 12 && !grid.solidPx(x, y); i++) y += 24; if (grid.solidPx(x, y)) shots.spike(x, Math.floor(y / 48) * 48, 0.5, this.def.damage); this.n++; } if (this.stT > 1.7) this.end(1.4); break;
      case 'orbs': if (this.stT > 0.45 && this.n < 3 && this.stT > 0.45 + this.n * 0.24) { const a = Math.atan2(this.dy, this.dx); this.n++; audio.play('flame', 0.5, 1.6); shots.spit(b.x + this.facing * 26, b.y - 66, Math.cos(a) * 400, Math.sin(a) * 400, this.def.damage, this); } if (this.stT > 1.5) this.end(1.2); break;
      case 'slam': if (this.stT > 0.45 && !this.n) { this.n = 1; audio.play('slam', 0.6, 1.3); fx.ring(b.x, b.y - 40, 150, 0xff80c0, 300); this.strike({ x: b.x - 130, y: b.y - 120, w: 260, h: 120 }, this.def.damage, 520); } if (this.stT > 0.8) { this.n = 0; this.go('blink'); } break;
      case 'blink': if (this.stT > 0.4) { for (let i = 0; i < 14; i++) { const x = this.p.body.x + (i % 2 ? 1 : -1) * rnd(190, 360); if (this.pen && (x < this.pen.x + 24 || x > this.pen.x + this.pen.w - 24)) continue; let y = this.p.body.y - 60; for (let k = 0; k < 10 && !grid.solidPx(x, y + 4); k++) y += 24; y = Math.floor((y + 4) / 48) * 48; if (grid.solidPx(x, y + 4) && !grid.solidPx(x, y - 20) && !grid.solidPx(x, y - 80)) { b.x = x; b.y = y; b.vy = 0; break; } } fx.burst('soul', b.x, b.y - 40, 14, 0xe080ff); audio.play('dash', 0.4, 1.5); this.cooldown = Math.min(this.cooldown, 0.4); this.go('float'); } break;
    }
  }
  private end(c: number) { this.n = 0; this.cooldown = c + rnd(0, 0.6); this.go(this.bold(0.5) ? 'blink' : 'float'); }
  protected onStagger() { this.n = 0; if (this.title) { this.go('float'); this.cooldown = 1.2; return; } this.go('blink'); this.stT = -0.4; }
  protected draw(dt: number) { const b = this.body, S = this.st, up = S === 'spikes' || S === 'orbs' || S === 'slam'; this.vis = damp(this.vis, !this.alive ? Math.max(0, 1 - this.dieT) : S === 'blink' && this.stagger <= 0 ? 0 : 1, 13, dt); const p = this.stagger > 0 ? pose({ t: -20, h: -18, af: -20, ab: 40 }) : up ? pose({ t: -8, h: -12, af: 120, ef: 30, w: 24, ab: 100, eb: 30 }) : pose({ t: 5, af: 30, ef: 50, w: -10, ab: 20, eb: 40 }); this.rig.toward(idlePose(this.t, p), 11, dt); this.rig.apply(b.x, b.y - (this.alive ? 7 + Math.sin(this.t * 2.4) * 4 : 0), this.facing, 70, dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null); this.rig.setAlpha(this.vis); if (this.alive) this.w.fx.light.flash(this.rig.tip.x, this.rig.tip.y, up ? 240 : 140, 0xff80d0, (up ? 1 : 0.6) * this.vis); }
  destroy() { super.destroy(); this.rig.destroy(); }
}
