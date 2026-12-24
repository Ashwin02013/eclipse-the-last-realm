import type Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';

/** Verlet cloth strip that trails behind the player. */
export class Scarf {
  private p: { x: number; y: number; px: number; py: number }[] = [];
  private g: Phaser.GameObjects.Graphics; private t = 0;
  constructor(scene: Phaser.Scene, private n = 15, private seg = 6.2) {
    for (let i = 0; i < n; i++) this.p.push({ x: 0, y: 0, px: 0, py: 0 });
    this.g = scene.add.graphics().setDepth(DEPTH.player - 0.5);
  }
  reset(x: number, y: number) { this.p.forEach((q) => { q.x = q.px = x; q.y = q.py = y; }); }
  step(x: number, y: number, facing: number, wind: number, dt: number) {
    this.t += dt; const k = dt * dt;
    if (Math.hypot(this.p[0].x - x, this.p[0].y - y) > 160) this.reset(x, y);
    this.p.forEach((q, i) => {
      if (!i) { q.x = x; q.y = y; return; }
      const vx = (q.x - q.px) * 0.972, vy = (q.y - q.py) * 0.972; q.px = q.x; q.py = q.y;
      q.x += vx + (-facing * 420 + wind * 1.6 + Math.sin(this.t * 4.2 - i * 0.55) * 170) * k; q.y += vy + (300 + Math.cos(this.t * 5.1 - i * 0.7) * 300) * k;
    });
    for (let it = 0; it < 3; it++) for (let i = 1; i < this.n; i++) {
      const a = this.p[i - 1], b = this.p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = (d - this.seg) / d;
      if (i === 1) { b.x -= dx * o; b.y -= dy * o; } else { a.x += dx * o * 0.5; a.y += dy * o * 0.5; b.x -= dx * o * 0.5; b.y -= dy * o * 0.5; }
    }
  }
  draw(alpha: number) {
    const g = this.g, p = this.p; g.clear(); if (alpha <= 0) return;
    const L: { x: number; y: number }[] = [], R: { x: number; y: number }[] = [], M: { x: number; y: number }[] = [];
    for (let i = 0; i < this.n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(this.n - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = (2.2 + 2.6 * Math.sin((i / (this.n - 1)) * 2.6)) * (i === this.n - 1 ? 0.4 : 1);
      const nx = (-(b.y - a.y) / d) * w, ny = ((b.x - a.x) / d) * w; L.push({ x: p[i].x + nx, y: p[i].y + ny }); R.unshift({ x: p[i].x - nx, y: p[i].y - ny }); M.push({ x: p[i].x + nx * 0.5, y: p[i].y + ny * 0.5 });
    }
    g.fillStyle(0xc8442c, alpha); g.fillPoints([...L, ...R] as Phaser.Math.Vector2[], true); g.lineStyle(1.3, 0xffa860, alpha * 0.8); g.strokePoints(M as Phaser.Math.Vector2[]);
  }
  destroy() { this.g.destroy(); }
}
