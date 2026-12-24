import type Phaser from 'phaser';

export type Ctx = CanvasRenderingContext2D;
export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}
/** Beasts, keepers and props that are finished the same way as people. */
const FIGURES = /^(th_(body|leg)|gw_|bu_|ds_|st_(body|neck|head|leg)|dv_(seg|head|jaw)|rs_(head|hand|stone)|gd_|shield$|pr_|gl_|kp_\w+_(body|head|leg|wing|jaw)$)/;
/** Registers a canvas-drawn texture once. `ss` is supersampling: draw in logical units, display at 1/ss scale. */
export function paint(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: Ctx) => void, ss = 1): string {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, Math.ceil(w * ss), Math.ceil(h * ss))!;
  const g = t.getContext(); g.scale(ss, ss); draw(g); t.refresh(); if (FIGURES.test(key)) refine(scene, key, ss);
  return key;
}
/** Finishes a painted figure: a dark edge so it reads against anything, and light caught along its upper side. */
export function refine(scene: Phaser.Scene, key: string, ss: number, light = 'rgba(214,230,255,1)', edge = 1.15) {
  const t = scene.textures.get(key) as Phaser.Textures.CanvasTexture, c = t.canvas, g = t.context; if ((t as { fine?: boolean }).fine) return; (t as { fine?: boolean }).fine = true; const [art, q] = makeCanvas(c.width, c.height); q.drawImage(c, 0, 0);
  const [dark, d] = makeCanvas(c.width, c.height); d.drawImage(c, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#070811'; d.fillRect(0, 0, c.width, c.height);
  const [rim, m] = makeCanvas(c.width, c.height); m.drawImage(c, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = light; m.fillRect(0, 0, c.width, c.height); m.globalCompositeOperation = 'destination-out'; m.drawImage(c, -0.5 * ss, 0.95 * ss);
  const [sh, s] = makeCanvas(c.width, c.height); s.drawImage(c, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#050610'; s.fillRect(0, 0, c.width, c.height); s.globalCompositeOperation = 'destination-out'; s.drawImage(c, 1.6 * ss, -1.8 * ss);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.globalAlpha = 0.9; for (let i = 0; i < 8; i++) g.drawImage(dark, Math.cos(i * 0.785) * edge * ss, Math.sin(i * 0.785) * edge * ss); g.globalAlpha = 1; g.drawImage(art, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.34; g.drawImage(sh, 0, 0); g.globalAlpha = 0.55; g.drawImage(rim, 0, 0); g.restore(); t.refresh();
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
