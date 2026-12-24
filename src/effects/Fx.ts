import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../core/GameConfig';
import { paint, poly, radial } from '../utils/canvas';
import { rnd } from '../utils/math';
import type { Lighting } from './Lighting';

type Kind = 'spark' | 'ember' | 'dust' | 'leaf' | 'shard' | 'soul' | 'blood';

export function makeFxTextures(s: Phaser.Scene) {
  paint(s, 'glow', 128, 128, (g) => radial(g, 64, 64, 64, [[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,255,255,0.55)'], [0.5, 'rgba(255,255,255,0.14)'], [1, 'rgba(255,255,255,0)']]));
  paint(s, 'p_spark', 32, 8, (g) => { const gr = g.createLinearGradient(0, 0, 32, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0.6)'); g.fillStyle = gr; g.beginPath(); g.ellipse(16, 4, 16, 2.6, 0, 0, 7); g.fill(); });
  paint(s, 'p_dot', 16, 16, (g) => radial(g, 8, 8, 8, [[0, '#fff'], [0.4, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]));
  paint(s, 'p_dust', 64, 64, (g) => radial(g, 32, 32, 32, [[0, 'rgba(255,255,255,0.5)'], [0.6, 'rgba(255,255,255,0.18)'], [1, 'rgba(255,255,255,0)']]));
  paint(s, 'p_leaf', 16, 10, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 5); g.quadraticCurveTo(7, -2, 16, 5); g.quadraticCurveTo(7, 11, 0, 5); g.fill(); });
  paint(s, 'p_shard', 16, 16, (g) => { g.fillStyle = '#fff'; poly(g, [1, 6, 9, 1, 15, 9, 6, 15]); g.fill(); });
  paint(s, 'slash', 256, 256, (g) => { // crescent
    g.translate(128, 128);
    const gr = g.createRadialGradient(-18, 0, 70, 0, 0, 122); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.93, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0.8)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 120, -1.75, 1.35); g.quadraticCurveTo(104, 20, 50, -40); g.quadraticCurveTo(20, -90, Math.cos(-1.75) * 120, Math.sin(-1.75) * 120); g.fill();
  });
  paint(s, 'thrust', 256, 64, (g) => { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, '#fff'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; poly(g, [0, 32, 180, 14, 256, 32, 180, 50]); g.fill(); });
  paint(s, 'ring', 256, 256, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); g.globalAlpha = 0.3; g.lineWidth = 20; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); });
  paint(s, 'vignette', 640, 360, (g) => { const gr = g.createRadialGradient(320, 180, 150, 320, 180, 390); gr.addColorStop(0, 'rgba(2,4,9,0)'); gr.addColorStop(1, 'rgba(2,4,9,0.78)'); g.fillStyle = gr; g.fillRect(0, 0, 640, 360); });
  paint(s, 'fog', 1024, 256, (g) => { for (let i = 0; i < 46; i++) { const x = rnd(0, 1024), y = rnd(80, 176), r = rnd(50, 80); for (const d of [-1024, 0, 1024]) radial(g, x + d, y, r, [[0, 'rgba(255,255,255,0.13)'], [1, 'rgba(255,255,255,0)']]); } });
}

export class Fx {
  private em: Record<Kind, Phaser.GameObjects.Particles.ParticleEmitter>;
  private texts: Phaser.GameObjects.Text[] = [];
  private sprites: Phaser.GameObjects.Image[] = [];
  shakeAmt = 0; hitstop = 0; shakeOn = true;
  private flashRect: Phaser.GameObjects.Rectangle;
  constructor(readonly scene: Phaser.Scene, readonly light: Lighting) {
    const E = (tex: string, o: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, depth: number = DEPTH.glow) => scene.add.particles(0, 0, tex, { emitting: false, maxAliveParticles: 260, ...o }).setDepth(depth);
    this.em = {
      spark: E('p_spark', { speed: { min: 160, max: 620 }, lifespan: { min: 120, max: 340 }, scaleX: { start: 1.3, end: 0.1 }, scaleY: { start: 1, end: 0.3 }, blendMode: 'ADD', gravityY: 500, rotate: { onEmit: (p) => Phaser.Math.RadToDeg(Math.atan2(p!.velocityY, p!.velocityX)) } }),
      ember: E('p_dot', { speed: { min: 30, max: 210 }, lifespan: { min: 400, max: 1100 }, scale: { start: 0.62, end: 0 }, blendMode: 'ADD', gravityY: -160 }),
      dust: E('p_dust', { speed: { min: 10, max: 90 }, angle: { min: 180, max: 360 }, lifespan: { min: 300, max: 700 }, scale: { start: 0.3, end: 1.1 }, alpha: { start: 0.4, end: 0 } }, DEPTH.fx),
      leaf: E('p_leaf', { speed: { min: 60, max: 280 }, lifespan: { min: 600, max: 1500 }, scale: { min: 0.6, max: 1.2 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 360 }, gravityY: 260 }, DEPTH.fx),
      shard: E('p_shard', { speed: { min: 120, max: 430 }, lifespan: { min: 500, max: 1000 }, scale: { min: 0.4, max: 1.1 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 360 }, gravityY: 1100 }, DEPTH.fx),
      soul: E('p_dot', { speed: { min: 20, max: 130 }, lifespan: { min: 900, max: 2200 }, scale: { start: 0.8, end: 0 }, blendMode: 'ADD', gravityY: -90 }),
      blood: E('p_dot', { speed: { min: 120, max: 380 }, lifespan: { min: 250, max: 600 }, scale: { start: 0.75, end: 0.1 }, gravityY: 900 }, DEPTH.fx),
    };
    this.flashRect = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.vignette + 1).setAlpha(0);
  }
  burst(kind: Kind, x: number, y: number, n: number, tint = 0xffffff, dir?: number) {
    const e = this.em[kind]; e.particleTint = tint;
    if (kind === 'spark') e.setEmitterAngle(dir === undefined ? { min: 0, max: 360 } : dir > 0 ? { min: -45, max: 35 } : { min: 145, max: 225 });
    e.emitParticleAt(x, y, n);
  }
  shake(a: number) { if (this.shakeOn) this.shakeAmt = Math.max(this.shakeAmt, a); }
  stop(t: number) { this.hitstop = Math.max(this.hitstop, t); }
  flash(color: number, a: number, ms: number) { this.scene.tweens.killTweensOf(this.flashRect); this.flashRect.setFillStyle(color).setAlpha(a); this.scene.tweens.add({ targets: this.flashRect, alpha: 0, duration: ms }); }

  /** Short-lived image from a pool. */
  sprite(tex: string, x: number, y: number, o: { rot?: number; sx?: number; sy?: number; tint?: number; a?: number; ms: number; to?: object; depth?: number; add?: boolean }) {
    let im = this.sprites.find((s) => !s.active);
    if (!im) { im = this.scene.add.image(0, 0, tex); this.sprites.push(im); }
    im.setTexture(tex).setActive(true).setVisible(true).setPosition(x, y).setRotation(o.rot ?? 0).setScale(o.sx ?? 1, o.sy ?? o.sx ?? 1).setTint(o.tint ?? 0xffffff).setAlpha(o.a ?? 1).setDepth(o.depth ?? DEPTH.glow).setBlendMode(o.add === false ? 'NORMAL' : 'ADD');
    const img = im;
    this.scene.tweens.add({ targets: img, alpha: 0, duration: o.ms, ease: 'Quad.easeOut', ...(o.to ?? {}), onComplete: () => img.setActive(false).setVisible(false) });
    return img;
  }
  ring(x: number, y: number, r: number, tint: number, ms = 320) { this.sprite('ring', x, y, { sx: r / 640, tint, ms, to: { scaleX: r / 118, scaleY: r / 118 } }); }
  number(x: number, y: number, text: string, color = '#fff3d8', big = false) {
    let t = this.texts.find((q) => !q.active);
    if (!t) { t = this.scene.add.text(0, 0, '', { fontFamily: 'Marcellus', fontSize: '26px', stroke: '#0a0c14', strokeThickness: 5 }).setOrigin(0.5).setDepth(DEPTH.text); this.texts.push(t); }
    const T = t; T.setActive(true).setVisible(true).setText(text).setColor(color).setPosition(x + rnd(-14, 14), y).setAlpha(1).setScale(big ? 1.5 : 1);
    this.scene.tweens.add({ targets: T, y: y - 46, scale: big ? 1.1 : 0.85, duration: 620, ease: 'Cubic.easeOut' });
    this.scene.tweens.add({ targets: T, alpha: 0, delay: 380, duration: 260, onComplete: () => T.setActive(false).setVisible(false) });
  }
  impact(x: number, y: number, dir: number, color: number, power: number) {
    this.burst('spark', x, y, 6 + power * 2, color, dir);
    this.sprite('glow', x, y, { sx: 0.7 + power * 0.12, tint: color, ms: 130 });
    this.sprite('thrust', x, y, { rot: rnd(-0.6, 0.6) + (dir > 0 ? 0 : Math.PI), sx: 0.7 + power * 0.08, sy: 0.35, tint: 0xffffff, ms: 120 });
    this.light.flash(x, y, 160 + power * 20, color, 0.8);
  }
}
