import type Phaser from 'phaser';

export type Ctx = CanvasRenderingContext2D;
export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}
/** Registers a canvas-drawn texture once. `ss` is supersampling: draw in logical units, display at 1/ss scale. */
export function paint(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: Ctx) => void, ss = 1): string {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, Math.ceil(w * ss), Math.ceil(h * ss))!;
  const g = t.getContext(); g.scale(ss, ss); draw(g); t.refresh();
  return key;
}
export function radial(g: Ctx, x: number, y: number, r: number, stops: [number, string][]) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
export function linear(g: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr;
}
/** Browser-independent blur: shrink and grow with smoothing. */
export function soften(c: HTMLCanvasElement, amount: number): HTMLCanvasElement {
  let cur = c, w = c.width, h = c.height;
  const steps: HTMLCanvasElement[] = [];
  for (let k = 1; k < amount; k *= 2) {
    const [n, g] = makeCanvas(Math.max(1, w >> 1), Math.max(1, h >> 1)); g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, n.width, n.height); steps.push(n); cur = n; w = n.width; h = n.height;
  }
  for (let i = steps.length - 2; i >= -1; i--) {
    const tw = i >= 0 ? steps[i].width : c.width, th = i >= 0 ? steps[i].height : c.height;
    const [n, g] = makeCanvas(tw, th); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, tw, th); cur = n;
  }
  return cur;
}
export const blob = (g: Ctx, x: number, y: number, rx: number, ry = rx, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
export function poly(g: Ctx, pts: number[]) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }
/** Smooth closed curve through points. */
export function curve(g: Ctx, p: number[]) {
  const n = p.length / 2, X = (i: number) => p[((i + n) % n) * 2], Y = (i: number) => p[((i + n) % n) * 2 + 1];
  g.beginPath(); g.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2);
  for (let i = 1; i <= n; i++) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
  g.closePath();
}
