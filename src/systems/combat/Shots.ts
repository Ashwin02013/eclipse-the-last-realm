import type Phaser from 'phaser';
import { DEPTH, TILE } from '../../core/GameConfig';
import type { Blow, Foe, Hit, World } from '../../core/World';
import { audio } from '../audio/Audio';
import { linear, paint, poly, radial } from '../../utils/canvas';
import { overlap, rnd } from '../../utils/math';
import { Cell } from '../physics/Grid';
import { run } from '../../core/RunState';

export type ShotKind = 'arrow' | 'pierce' | 'flame' | 'spit' | 'wave' | 'spike' | 'shard' | 'echo' | 'orb' | 'nova' | 'quake' | 'bolt' | 'pool' | 'disc' | 'mine';
interface Shot {
  kind: ShotKind; x: number; y: number; vx: number; vy: number; t: number; life: number; delay: number; dmg: number; w: number; h: number;
  im: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; foe: boolean; hit?: Omit<Hit, 'x' | 'y' | 'dir'>; done: Set<Foe>; dead: boolean; struck: boolean; source?: Foe; again: number; pull: number; drop: number; fuse: number;
}
const TINT: Record<ShotKind, number> = { arrow: 0xcfe8c0, pierce: 0xe8ffd0, flame: 0xff9a3c, spit: 0xd46bff, wave: 0xc77bff, spike: 0xd46bff, shard: 0xffb27a, echo: 0xb78cff, orb: 0x8cffdc, nova: 0x8cffdc, quake: 0xffa040, bolt: 0xffa0f0, pool: 0xff7a30, disc: 0xe8d8b0, mine: 0xff90d0 };

export function makeShotTextures(s: Phaser.Scene) {
  paint(s, 'sh_arrow', 64, 12, (g) => { g.strokeStyle = '#e9dcc0'; g.lineWidth = 2; g.beginPath(); g.moveTo(2, 6); g.lineTo(54, 6); g.stroke(); g.fillStyle = '#f4ffe8'; poly(g, [52, 1, 64, 6, 52, 11]); g.fill(); g.fillStyle = '#7cc47a'; poly(g, [0, 1, 12, 6, 0, 11, 4, 6]); g.fill(); }, 2);
  paint(s, 'sh_flame', 80, 48, (g) => { radial(g, 54, 24, 24, [[0, '#fffbe6'], [0.3, '#ffd070'], [0.65, 'rgba(255,120,40,0.7)'], [1, 'rgba(255,80,20,0)']]); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,140,50,0.55)'; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(30, 6, 56, 12); g.quadraticCurveTo(66, 24, 56, 36); g.quadraticCurveTo(30, 40, 0, 26); g.fill(); }, 2);
  paint(s, 'sh_spit', 32, 32, (g) => radial(g, 16, 16, 16, [[0, '#fff'], [0.35, '#e89aff'], [0.7, 'rgba(160,50,230,0.6)'], [1, 'rgba(120,20,200,0)']]), 2);
  paint(s, 'sh_wave', 70, 80, (g) => { g.fillStyle = linear(g, 0, 80, [[0, 'rgba(240,200,255,0.1)'], [0.5, 'rgba(214,130,255,0.8)'], [1, '#fff']]); g.beginPath(); g.moveTo(0, 80); g.quadraticCurveTo(34, 60, 38, 2); g.quadraticCurveTo(66, 34, 70, 80); g.fill(); }, 2);
  paint(s, 'sh_spike', 64, 170, (g) => { g.fillStyle = linear(g, 0, 170, [[0, '#ffd8ff'], [0.2, '#a24fc0'], [1, '#160c1e']]); poly(g, [32, 0, 42, 60, 60, 170, 4, 170, 22, 66]); g.fill(); poly(g, [10, 60, 24, 120, 26, 170, 0, 170]); g.fill(); poly(g, [56, 44, 42, 110, 42, 170, 64, 170]); g.fill(); g.strokeStyle = 'rgba(255,220,255,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 2); g.lineTo(24, 66); g.lineTo(10, 168); g.stroke(); });
  paint(s, 'sh_shard', 26, 64, (g) => { g.fillStyle = linear(g, 0, 64, [[0, 'rgba(255,180,120,0)'], [0.5, '#ffb27a'], [1, '#fff4e0']]); poly(g, [13, 0, 24, 44, 13, 64, 2, 44]); g.fill(); }, 2);
  paint(s, 'sh_orb', 48, 48, (g) => radial(g, 24, 24, 24, [[0, '#fff'], [0.25, '#d8fff0'], [0.5, 'rgba(110,240,200,0.75)'], [1, 'rgba(60,200,170,0)']]), 2);
  paint(s, 'sh_quake', 70, 80, (g) => { g.fillStyle = linear(g, 0, 80, [[0, 'rgba(255,220,160,0.1)'], [0.5, 'rgba(255,150,60,0.85)'], [1, '#fff4d8']]); g.beginPath(); g.moveTo(0, 80); g.quadraticCurveTo(30, 62, 34, 4); g.quadraticCurveTo(44, 30, 52, 14); g.quadraticCurveTo(66, 44, 70, 80); g.fill(); }, 2);
  paint(s, 'sh_pool', 110, 60, (g) => { for (let i = 0; i < 9; i++) { const x = 8 + i * 11.6, h = 26 + 22 * Math.abs(Math.sin(i * 2.1)); g.fillStyle = linear(g, 60 - h, 60, [[0, 'rgba(255,210,120,0)'], [0.4, 'rgba(255,150,60,0.8)'], [1, '#fff0c0']]); g.beginPath(); g.moveTo(x - 9, 60); g.quadraticCurveTo(x - 5, 60 - h * 0.5, x + 2, 60 - h); g.quadraticCurveTo(x + 7, 60 - h * 0.4, x + 10, 60); g.fill(); } }, 2);
  paint(s, 'warnbar', 128, 32, (g) => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.globalAlpha = 0.9; g.fillRect(0, 14, 128, 4); g.globalAlpha = 0.25; g.fillRect(0, 0, 128, 32); });
}

const GROUND = new Set<ShotKind>(['wave', 'quake', 'spike', 'echo', 'pool']);
/** Pooled projectiles and hazards for both sides. */
export class Shots {
  private live: Shot[] = []; private pool: { im: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image }[] = [];
  /** Colour and affliction a keeper gives to everything it throws. */
  tint: number | null = null; effect: Blow['effect'];
  constructor(private w: World) {}
  get count() { return this.live.length; }

  private make(kind: ShotKind, tex: string, x: number, y: number, o: Partial<Shot>): Shot {
    const p = this.pool.pop() ?? { im: this.w.scene.add.image(0, 0, tex), glow: this.w.scene.add.image(0, 0, 'glow').setBlendMode('ADD').setDepth(DEPTH.glow) };
    p.im.setTexture(tex).setVisible(true).setAlpha(1).setRotation(0).setScale(0.5).setOrigin(0.5).setDepth(DEPTH.glow).setPosition(x, y).setBlendMode('NORMAL').setFlipX(false).clearTint();
    p.glow.setVisible(true).setTint(TINT[kind]).setAlpha(0.6).setScale(1).setPosition(x, y);
    const s: Shot = { kind, x, y, vx: 0, vy: 0, t: 0, life: 2, delay: 0, dmg: 10, w: 20, h: 20, foe: true, done: new Set(), dead: false, struck: false, again: 0, pull: 0, drop: 0, fuse: 0, ...o, im: p.im, glow: p.glow };
    if (s.foe && this.tint !== null && kind !== 'pool' && kind !== 'echo') { p.im.setTint(this.tint); p.glow.setTint(this.tint); }
    this.live.push(s); return s;
  }
  arrow(x: number, y: number, dir: number, hit: Shot['hit'], strong: boolean, up = 0) { const v = strong ? 1500 : 1080; this.make(strong ? 'pierce' : 'arrow', 'sh_arrow', x, y, { vx: dir * v * Math.cos(up), vy: -v * Math.sin(up) - (strong || up ? 0 : 20), foe: false, hit, w: 40, h: 10, life: 1.4 }); }
  flame(x: number, y: number, dir: number, hit: Shot['hit']) { this.make('flame', 'sh_flame', x, y, { vx: dir * 740, foe: false, hit, w: 34, h: 26, life: 1.1 }); }
  spit(x: number, y: number, vx: number, vy: number, dmg: number, source?: Foe) { this.make('spit', 'sh_spit', x, y, { vx, vy, dmg, w: 16, h: 16, life: 3, source }); }
  wave(x: number, y: number, dir: number, speed: number, dmg: number, life = 1.6) { this.make('wave', 'sh_wave', x, y, { vx: dir * speed, dmg, w: 34, h: 52, life }).im.setOrigin(0.5, 1).setFlipX(dir < 0); }
  spike(x: number, y: number, delay: number, dmg: number) { this.make('spike', 'sh_spike', x, y, { delay, dmg, w: 40, h: 140, life: 0.62 }).im.setOrigin(0.5, 1).setVisible(false).setDepth(DEPTH.prop - 6); }
  shard(x: number, groundY: number, delay: number, dmg: number) { this.make('shard', 'sh_shard', x, groundY - 760, { delay, dmg, vy: 1250, w: 20, h: 46, life: 3 }).im.setVisible(false); }
  echo(x: number, y: number, dir: number, delay: number, dmg: number, speed: number) { this.make('echo', 'stag_echo', x, y, { delay, dmg, vx: dir * speed, w: 150, h: 92, life: 2.6 }).im.setOrigin(0.5, 1).setScale(1).setFlipX(dir < 0).setVisible(false); }

  /** Seeking wisp from the staff. `big` bursts on contact. */
  orb(x: number, y: number, dir: number, hit: Shot['hit'], big: boolean, lift?: number) { this.make(big ? 'nova' : 'orb', 'sh_orb', x, y, { vx: dir * (big ? 430 : 560), vy: lift ?? (big ? 0 : rnd(-90, 30)), foe: false, hit, w: big ? 44 : 20, h: big ? 44 : 20, life: big ? 1.5 : 0.95 }); }
  /** Friendly shockwave that passes through foes. */
  quake(x: number, y: number, dir: number, hit: Shot['hit'], life = 0.55) { this.make('quake', 'sh_quake', x, y, { vx: dir * 620, foe: false, hit, w: 40, h: 60, life }).im.setOrigin(0.5, 1).setFlipX(dir < 0); }
  icicle(x: number, y: number, groundY: number, dmg: number) { void groundY; this.make('shard', 'sh_shard', x, y, { dmg, vy: 720, w: 18, h: 44, life: 1.6 }).im.setTint(0xc0f0ff); }
  /** Hangs in the air, swells, then bursts. */
  mine(x: number, y: number, fuse: number, dmg: number) { this.make('mine', 'sh_spit', x, y, { dmg, w: 170, h: 170, life: fuse + 0.16, fuse }); }
  /** Spit that falls in an arc. */
  lob(x: number, y: number, vx: number, vy: number, dmg: number) { this.make('spit', 'sh_spit', x, y, { vx, vy, drop: 1100, dmg, w: 18, h: 18, life: 3 }); }
  bolt(x: number, y: number, vx: number, vy: number, dmg: number, source?: Foe) { this.make('bolt', 'sh_arrow', x, y, { vx, vy, dmg, w: 34, h: 8, life: 2, source }).im.setTint(0xffb0f0); }
  fire(x: number, y: number, delay: number, dmg: number, life = 3.2) { this.make('pool', 'sh_pool', x, y, { delay, dmg, w: 84, h: 26, life }).im.setOrigin(0.5, 1).setVisible(false); }
  disc(x: number, y: number, dir: number, dmg: number) { return this.make('disc', 'gd_shield', x, y, { vx: dir * 980, pull: dir * 980, dmg, w: 64, h: 90, life: 2.4 }); }
  /** Blast that hurts every foe in reach. */
  blast(x: number, y: number, r: number, hit: NonNullable<Shot['hit']>, tint: number) { const { fx, foes } = this.w; fx.ring(x, y, r, tint, 380); fx.burst('ember', x, y, 30, tint); fx.sprite('glow', x, y, { sx: r / 40, tint, ms: 240 }); fx.light.flash(x, y, r * 2.4, tint, 1); fx.shake(6); audio.play('flameHit'); for (const f of foes) if (f.alive && f.hurtRects().some((q) => overlap(q, { x: x - r, y: y - r, w: r * 2, h: r * 2 }))) { if (f.takeHit({ ...hit, x: f.body.x, y: f.body.cy, dir: Math.sign(f.body.x - x) || 1 }) === 'hit' && hit.kind === 'flame') f.ignite(); } }

  step(dt: number) {
    const { grid, player, fx } = this.w;
    for (const s of this.live) {
      if (s.delay > 0) {
        s.delay -= dt; const k = 0.5 + 0.5 * Math.sin(this.w.time * 26);
        if (s.kind === 'spike' || s.kind === 'pool') { s.glow.setTexture('warnbar').setPosition(s.x, s.y - 4).setScale(0.75, 1).setAlpha(0.45 + k * 0.5); if (Math.random() < 0.2) fx.burst('dust', s.x + rnd(-20, 20), s.y, 1, 0xc090d8); }
        else if (s.kind === 'shard') s.glow.setTexture('warnbar').setPosition(s.x, s.y + 756).setScale(0.5, 0.8).setAlpha(0.35 + k * 0.5);
        else if (s.kind === 'echo') s.glow.setTexture('warnbar').setPosition(s.x + Math.sign(s.vx) * 420, s.y - 46).setScale(7, 1.4).setAlpha(0.18 + k * 0.32);
        if (s.delay > 0) continue;
        s.im.setVisible(true); s.glow.setTexture('glow');
        if (s.kind === 'spike') { audio.play('spike', 0.8); fx.burst('shard', s.x, s.y - 10, 5, 0x3a2348); fx.shake(3); }
        if (s.kind === 'echo') audio.play('stag', 0.35, 1.5);
      }
      s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.t > s.life) s.dead = true;
      const mid = s.y - (GROUND.has(s.kind) ? s.h / 2 : 0);
      if (s.kind === 'orb' || s.kind === 'nova') this.seek(s, dt);
      if (s.kind === 'disc') s.vx -= s.pull * dt;
      if (s.kind === 'arrow') s.vy += 260 * dt;
      s.vy += s.drop * dt;
      if (s.kind === 'wave' || s.kind === 'quake') {
        if (grid.solidPx(s.x + Math.sign(s.vx) * 18, s.y - 10) || grid.atPx(s.x, s.y + 6) === Cell.Empty) s.dead = true;
        if (Math.random() < 0.3) fx.burst('ember', s.x, s.y - 14, 1, TINT[s.kind]);
      } else if (s.kind !== 'spike' && s.kind !== 'echo' && s.kind !== 'pool' && s.kind !== 'disc' && s.kind !== 'mine' && grid.solidPx(s.x + Math.sign(s.vx) * 8, s.y + (s.kind === 'shard' ? 30 : 0))) {
        s.dead = true; fx.burst(s.kind === 'flame' ? 'ember' : 'spark', s.x, s.y, 8, TINT[s.kind]);
        if (s.kind === 'nova') this.blast(s.x, s.y, 120, s.hit!, TINT.nova);
        if (s.kind === 'flame') { audio.play('flameHit', 0.5); fx.light.flash(s.x, s.y, 220, TINT.flame, 0.9); }
        if (s.kind === 'shard') { audio.play('hit', 0.4, 1.4); fx.shake(2); }
      }
      const box = { x: s.x - s.w / 2, y: mid - s.h / 2, w: s.w, h: s.h };
      if (s.foe) {
        const active = s.kind === 'mine' ? s.t > s.fuse : s.kind !== 'spike' || (s.t > 0.03 && s.t < 0.42);
        if ((s.kind === 'pool' || s.kind === 'disc') && s.struck && s.t > s.again) s.struck = false;
        if (active && !s.struck && !s.dead && overlap(box, player.hurtRect())) {
          const blow: Blow = { dmg: s.dmg, x: s.x - Math.sign(s.vx || s.x - player.body.x), knock: 280, parryable: s.kind === 'spit' || s.kind === 'bolt', source: undefined, effect: s.kind === 'pool' ? 'burn' : this.effect };
          const r = player.takeBlow(blow);
          if (r === 'parried') { s.foe = false; s.vx *= -1.7; s.vy *= -0.4; s.life = s.t + 1.6; s.hit = { dmg: s.dmg * 2.2, knock: 200, poise: 30, crit: true, kind: 'arrow', guardBreak: true }; }
          else if (r !== 'evaded') { s.struck = true; s.again = s.t + 0.8; if (s.kind === 'spit' || s.kind === 'bolt' || s.kind === 'shard') { s.dead = true; fx.burst('ember', s.x, s.y, 8, TINT[s.kind]); } }
        }
      } else if (!s.dead) for (const f of this.w.foes) {
        if (!f.alive || s.done.has(f) || !f.hurtRects().some((r) => overlap(r, box))) continue;
        s.done.add(f); const h = s.hit!;
        const r = f.takeHit({ ...h, x: s.x, y: s.y, dir: Math.sign(s.vx) || 1 });
        if (r === 'immune') continue;
        if (r === 'hit' && run.data.abilities.celestial && run.celestial <= 0) run.charge = Math.min(100, run.charge + 4);
        if (s.kind === 'flame' && r === 'hit') f.ignite();
        if (s.kind === 'nova') this.blast(s.x, s.y, 120, { ...h, dmg: h.dmg * 0.5 }, TINT.nova);
        if (s.kind !== 'pierce' && s.kind !== 'quake') { s.dead = true; break; }
      }
      // look
      const im = s.im; im.setPosition(s.x, s.y); s.glow.setPosition(s.x, mid);
      if (s.kind === 'arrow' || s.kind === 'pierce' || s.kind === 'flame' || s.kind === 'bolt') im.setRotation(Math.atan2(s.vy, s.vx));
      if (s.kind === 'pierce') { s.glow.setScale(2.2, 0.5); fx.light.flash(s.x, s.y, 130, TINT.pierce, 0.6); }
      if (s.kind === 'flame') { im.setScale(0.5 + 0.05 * Math.sin(s.t * 60)); s.glow.setScale(1.6); fx.light.flash(s.x, s.y, 300, TINT.flame, 0.9); if (Math.random() < 0.4) fx.burst('ember', s.x, s.y, 1, TINT.flame); }
      if (s.kind === 'orb' || s.kind === 'nova') { const k = s.kind === 'nova' ? 1.15 : 0.5; im.setScale(k * (1 + 0.1 * Math.sin(s.t * 34))); s.glow.setScale(k * 2.2); fx.light.flash(s.x, s.y, k * 260, TINT.orb, 0.8); if (Math.random() < 0.35) fx.burst('ember', s.x, s.y, 1, TINT.orb); }
      if (s.kind === 'bolt') fx.light.flash(s.x, s.y, 90, TINT.bolt, 0.5);
      if (s.kind === 'pool') { const a = Math.min(1, s.t * 5, (s.life - s.t) * 2); im.setScale(0.5, 0.5 * a * (0.9 + 0.12 * Math.sin(s.t * 19))); s.glow.setScale(1.7, 0.8).setAlpha(0.55 * a); fx.light.flash(s.x, s.y - 16, 190, TINT.pool, 0.8 * a); if (Math.random() < 0.2) fx.burst('ember', s.x + rnd(-36, 36), s.y - 6, 1, TINT.pool); }
      if (s.kind === 'disc') { im.setScale(0.62 + 0.1 * Math.sin(s.t * 22), 0.62).setRotation(s.t * 16); s.glow.setScale(1.4).setAlpha(0.25); fx.light.flash(s.x, s.y, 170, TINT.disc, 0.6); }
      if (s.kind === 'quake') { im.setAlpha(Math.min(1, (s.life - s.t) * 5)).setScale(0.55, 0.5 + 0.08 * Math.sin(s.t * 30)); fx.light.flash(s.x, mid, 190, TINT.quake, 0.8); }
      if (s.kind === 'mine') { const k = s.t / s.fuse, c = this.tint ?? TINT.mine; if (k < 1) { im.setScale(0.7 + k * 0.7 + 0.12 * Math.sin(s.t * (10 + k * 40))); s.glow.setScale(1.2 + k * 2).setAlpha(0.3 + k * 0.5); } else if (im.visible) { im.setVisible(false); fx.ring(s.x, s.y, 110, c, 260); fx.burst('ember', s.x, s.y, 18, c); fx.shake(4); audio.play('flameHit', 0.7); s.glow.setScale(3.4).setAlpha(0.9); } fx.light.flash(s.x, s.y, 130 + k * 120, c, 0.8); }
      if (s.kind === 'spit') { im.setScale(0.5 + 0.06 * Math.sin(s.t * 40)); fx.light.flash(s.x, s.y, 130, TINT.spit, 0.6); }
      if (s.kind === 'wave') { im.setAlpha(Math.min(1, (s.life - s.t) * 4)).setScale(0.5, 0.42 + 0.06 * Math.sin(s.t * 30)); fx.light.flash(s.x, mid, 170, TINT.wave, 0.7); }
      if (s.kind === 'spike') { const k = s.t < 0.07 ? s.t / 0.07 : s.t > 0.44 ? 1 - (s.t - 0.44) / 0.18 : 1; im.setScale(1, Math.max(0.01, k)); s.glow.setAlpha(0.3 * k); }
      if (s.kind === 'shard') fx.light.flash(s.x, s.y, 150, TINT.shard, 0.7);
      if (s.kind === 'echo') { im.setAlpha(0.62 * Math.min(1, s.t * 6, (s.life - s.t) * 3)); s.glow.setScale(3).setAlpha(0.35); fx.light.flash(s.x, mid, 260, TINT.echo, 0.6); }
    }
    if (this.live.some((s) => s.dead)) this.live = this.live.filter((s) => { if (!s.dead) return true; this.free(s); return false; });
  }
  private seek(s: Shot, dt: number) {
    let best: Foe | null = null, bd = 330; const v = Math.hypot(s.vx, s.vy);
    for (const f of this.w.foes) { if (!f.alive || (f as Foe & { solidTarget?: boolean }).solidTarget || !f.hurtRects().length) continue; const d = Math.hypot(f.body.x - s.x, f.body.cy - s.y); if (d < bd && (f.body.x - s.x) * Math.sign(s.vx) > -30) { bd = d; best = f; } }
    if (!best) return; const a = Math.atan2(best.body.cy - s.y, best.body.x - s.x), c = Math.atan2(s.vy, s.vx), t = Math.atan2(Math.sin(a - c), Math.cos(a - c)), n = c + Math.max(-5 * dt, Math.min(5 * dt, t)); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v;
  }
  private free(s: Shot) { s.im.setVisible(false); s.glow.setVisible(false).setTexture('glow'); this.pool.push({ im: s.im, glow: s.glow }); }
  clear() { this.live.forEach((s) => this.free(s)); this.live = []; }
  near(x: number, y: number, r: number) { return this.live.some((s) => !s.foe && Math.hypot(s.x - x, s.y - y) < r && Math.sign(x - s.x) === Math.sign(s.vx)); }
}
export const tileCentre = (x: number) => (Math.floor(x / TILE) + 0.5) * TILE;
