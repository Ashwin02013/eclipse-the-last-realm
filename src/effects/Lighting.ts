import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../core/GameConfig';
import { paint, radial } from '../utils/canvas';

export interface Light { x: number; y: number; r: number; color: number; a: number; flicker?: number; on?: boolean }

/** Darkens the world to an ambient colour, then lights are added back in. Rendered at quarter size. */
export class Lighting {
  readonly lights = new Set<Light>();
  private temp: Light[] = [];
  private rt: Phaser.GameObjects.RenderTexture;
  ambient: number; private t = 0;
  private S = 4;
  constructor(private scene: Phaser.Scene, ambient: number) {
    this.ambient = ambient;
    paint(scene, 'lightdot', 256, 256, (g) => radial(g, 128, 128, 128, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.62)'], [0.6, 'rgba(255,255,255,0.16)'], [1, 'rgba(255,255,255,0)']]));
    this.rt = scene.add.renderTexture(0, 0, VIEW_W / this.S, VIEW_H / this.S).setOrigin(0).setScale(this.S).setScrollFactor(0).setDepth(DEPTH.light).setBlendMode('MULTIPLY');
    this.rt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  add(l: Light) { this.lights.add(l); return l; }
  remove(l: Light) { this.lights.delete(l); }
  /** A light that lasts one frame. */
  flash(x: number, y: number, r: number, color: number, a: number) { this.temp.push({ x, y, r, color, a }); }
  render(dt: number) {
    this.t += dt;
    const cam = this.scene.cameras.main, S = this.S;
    this.rt.clear(); this.rt.fill(this.ambient, 1);
    const draw = (l: Light, i: number) => {
      if (l.on === false || l.a <= 0) return;
      const x = l.x - cam.scrollX, y = l.y - cam.scrollY;
      if (x < -l.r || y < -l.r || x > VIEW_W + l.r || y > VIEW_H + l.r) return;
      const f = l.flicker ? 1 - l.flicker * (0.5 + 0.5 * Math.sin(this.t * 11 + i * 3) * Math.sin(this.t * 7.3 + i)) : 1;
      this.rt.stamp('lightdot', undefined, x / S, y / S, { alpha: Math.min(1, l.a * f), tint: l.color, scale: (l.r * f) / 128 / S, blendMode: Phaser.BlendModes.ADD });
    };
    let i = 0; this.lights.forEach((l) => draw(l, i++)); this.temp.forEach(draw); this.temp.length = 0;
    this.rt.stamp('vignette', undefined, VIEW_W / S / 2, VIEW_H / S / 2, { scale: 0.5 });
  }
}
