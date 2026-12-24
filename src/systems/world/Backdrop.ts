import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../../core/GameConfig';
import { clamp, seeded } from '../../utils/math';
import { blob, linear, makeCanvas, radial, soften, type Ctx } from '../../utils/canvas';
import { hasLandmark, landmark, rimmed } from './Landmarks';
import type { Theme } from './Themes';

const W = 2048, H = 1024;

function tree(g: Ctx, r: () => number, x: number, w: number, base: number, top: number, leafy: number) {
  const bend = (r() - 0.5) * w * 2.6;
  g.beginPath();
  g.moveTo(x - w * 1.7, base); g.quadraticCurveTo(x - w * 0.6, base - 70, x - w * 0.5 + bend * 0.3, base - 210);
  g.quadraticCurveTo(x - w * 0.42 + bend, (base + top) / 2, x - w * 0.24 + bend * 0.6, top);
  g.lineTo(x + w * 0.24 + bend * 0.6, top);
  g.quadraticCurveTo(x + w * 0.42 + bend, (base + top) / 2, x + w * 0.5 + bend * 0.3, base - 210);
  g.quadraticCurveTo(x + w * 0.6, base - 70, x + w * 1.7, base); g.closePath(); g.fill();
  for (let i = 0; i < 6; i++) {
    const s = r() > 0.5 ? 1 : -1, y = top + (base - top) * (0.1 + r() * 0.45), len = 60 + r() * 150 * (w / 40), bx = x + bend * 0.7;
    g.lineWidth = Math.max(2, w * 0.18 * (0.5 + r() * 0.6)); g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, y);
    g.bezierCurveTo(bx + s * len * 0.4, y - 10, bx + s * len * 0.7, y - 30 - r() * 60, bx + s * len, y - 50 - r() * 60); g.stroke();
    const ex = bx + s * len, ey = y - 80;
    if (leafy) for (let k = 0; k < 70 * leafy; k++) { const q = r() + r() - 1; blob(g, ex + q * 115, ey + (r() + r() - 1) * 48 * (1.2 - Math.abs(q)), 5 + r() * 12, 3.5 + r() * 7, r() * 3); }
  }
}

type Again = (f: (r: () => number, x: number) => void, x: number, m: number) => void;
type Scene = (g: Ctx, r: () => number, depth: number, again: Again, color: string, theme: Theme) => void;
const ground = (g: Ctx, base: number, amp: number, k: number) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, base + Math.sin((x / W) * Math.PI * 2 * k) * amp + Math.sin((x / W) * Math.PI * 2 * (k * 3 + 1)) * amp * 0.3); g.lineTo(W, H); g.fill(); };
/** Ridge of peaks; `vein` runs light down their sides. */
const ridge = (vein: string | null, snow: string | null): Scene => (g, r, d, again, color) => {
  const base = [H - 200, H - 110, H - 20][d], n = [9, 7, 6][d], S = [1.5, 1.1, 0.8][d]; g.fillStyle = color; ground(g, base, 26, 2 + d);
  for (let i = 0; i < n; i++) again((q, x) => { const h = (240 + q() * 300) * S, w = (150 + q() * 150) * S, top = base - h, P: [number, number][] = [[x - w, base + 30]]; for (let k = 1; k < 6; k++) P.push([x - w + (w * k) / 6 + (q() - 0.5) * 24, base + 30 - ((h + 30) * k) / 6 * (0.82 + q() * 0.2)]); P.push([x, top]); for (let k = 5; k > 0; k--) P.push([x + w - (w * k) / 6 + (q() - 0.5) * 24, base + 30 - ((h + 30) * k) / 6 * (0.82 + q() * 0.2)]); P.push([x + w, base + 30]); g.fillStyle = color; g.beginPath(); P.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.fill(); if (snow) { g.fillStyle = snow; g.globalAlpha = 0.55 - d * 0.12; g.beginPath(); g.moveTo(P[4][0], P[4][1]); g.lineTo(x, top); g.lineTo(P[8][0], P[8][1]); g.lineTo(x + w * 0.1, top + h * 0.3); g.lineTo(x, top + h * 0.22); g.lineTo(x - w * 0.12, top + h * 0.36); g.fill(); g.globalAlpha = 1; } if (vein && q() < 0.8) { g.strokeStyle = vein; g.globalAlpha = 0.7 - d * 0.15; g.lineWidth = 5 * S; let vx = x + 4, vy = top + 14; g.beginPath(); g.moveTo(vx, vy); for (let k = 0; k < 7; k++) { vx += (q() - 0.5) * 56 * S; vy += (h / 8) * (0.7 + q() * 0.5); g.lineTo(vx, vy); } g.stroke(); g.globalAlpha = 1; } }, ((i + r() * 0.6) / n) * W, 480);
};
const SCENES: Record<string, Scene> = {
  volcano: ridge('#ff7a30', null), peaks: ridge(null, '#ffd8b0'), ice: ridge(null, '#f0ffff'),
  pines: (g, r, d, again, color) => { const base = [H - 170, H - 90, H - 10][d], n = [34, 18, 9][d], S = [0.8, 1.3, 2.1][d]; g.fillStyle = color; ground(g, base - 16, 18, 2 + d); for (let i = 0; i < n; i++) again((q, x) => { const h = (240 + q() * 240) * S, w = (46 + q() * 24) * S; g.fillStyle = color; g.fillRect(x - 5 * S, base - h * 0.6, 10 * S, h * 0.6 + 12); for (let k = 0; k < 6; k++) { const y = base - h * (0.12 + k * 0.145), ww = w * (1.15 - k * 0.17); g.fillStyle = color; g.beginPath(); g.moveTo(x - ww, y); g.quadraticCurveTo(x - ww * 0.3, y - h * 0.05, x, y - h * 0.24); g.quadraticCurveTo(x + ww * 0.3, y - h * 0.05, x + ww, y); g.quadraticCurveTo(x, y - h * 0.035, x - ww, y); g.fill(); g.fillStyle = 'rgba(240,250,255,0.35)'; g.beginPath(); g.moveTo(x - ww * 0.75, y - h * 0.012); g.quadraticCurveTo(x - ww * 0.25, y - h * 0.06, x, y - h * 0.22); g.quadraticCurveTo(x - ww * 0.12, y - h * 0.05, x - ww * 0.75, y - h * 0.012); g.fill(); } }, ((i + r() * 0.8) / n) * W, 200); },
  gothic: (g, r, d, again, color, th) => { const base = [H - 160, H - 80, H][d], n = [12, 8, 4][d], S = [0.9, 1.3, 2][d]; g.fillStyle = color; g.fillRect(0, base, W, H - base); for (let i = 0; i < n; i++) again((q, x) => { const w = (60 + q() * 40) * S, h = (300 + q() * 280) * S, y = base - h; g.fillStyle = color; g.fillRect(x - w / 2, y, w, h + 6); g.beginPath(); g.moveTo(x - w * 0.6, y + 4); g.lineTo(x, y - w * 1.9); g.lineTo(x + w * 0.6, y + 4); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w * 0.5, y + h * 0.35); g.quadraticCurveTo(x + s * w * 1.3, y + h * 0.42, x + s * w * 1.5, base + 6); g.lineTo(x + s * w * 1.2, base + 6); g.quadraticCurveTo(x + s * w * 1.05, y + h * 0.56, x + s * w * 0.5, y + h * 0.5); g.fill(); g.fillRect(x + s * w * 1.5 - 7 * S, base - h * 0.36, 14 * S, h * 0.36 + 6); } g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${th.haze},${q() < 0.35 ? 0.6 : 0.2})`; g.beginPath(); g.moveTo(x - w * 0.2, y + h * 0.34); g.lineTo(x - w * 0.2, y + h * 0.16); g.quadraticCurveTo(x, y + h * 0.04, x + w * 0.2, y + h * 0.16); g.lineTo(x + w * 0.2, y + h * 0.34); g.fill(); g.beginPath(); g.arc(x, y + h * 0.48, w * 0.22, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }, ((i + r() * 0.5) / n) * W, 330); },
  machine: (g, r, d, again, color, th) => { const base = [H - 160, H - 80, H][d], n = [10, 7, 4][d], S = [0.8, 1.2, 1.8][d]; g.fillStyle = color; g.strokeStyle = color; g.fillRect(0, base, W, H - base); for (let i = 0; i < n; i++) again((q, x) => { const h = (220 + q() * 320) * S, w = (70 + q() * 70) * S; g.fillStyle = color; g.strokeStyle = color; g.fillRect(x - w / 2, base - h, w, h + 6); for (let k = 0; k < 4; k++) g.fillRect(x - w * 0.62, base - h * (0.2 + k * 0.24), w * 1.24, 12 * S); if (q() < 0.6) { const R = (46 + q() * 46) * S, cy = base - h - R * 0.4; g.lineWidth = 14 * S; g.beginPath(); g.arc(x, cy, R, 0, 7); g.stroke(); for (let a = 0; a < 12; a++) { g.save(); g.translate(x, cy); g.rotate((a / 12) * 6.283); g.fillRect(R, -6 * S, 17 * S, 12 * S); g.restore(); } g.lineWidth = 7 * S; for (let a = 0; a < 3; a++) { g.beginPath(); g.moveTo(x + Math.cos(a * 1.047) * R, cy + Math.sin(a * 1.047) * R); g.lineTo(x - Math.cos(a * 1.047) * R, cy - Math.sin(a * 1.047) * R); g.stroke(); } } else g.fillRect(x - w * 0.16, base - h - 130 * S, w * 0.32, 134 * S); g.lineWidth = 4 * S; g.beginPath(); g.moveTo(x, base - h * 0.9); g.quadraticCurveTo(x + 150 * S, base - h * 0.4, x + 300 * S, base - h * 0.8); g.stroke(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${th.haze},0.5)`; for (let k = 0; k < 3; k++) if (q() < 0.6) g.fillRect(x - w * 0.3 + k * w * 0.23, base - h * 0.5, 9 * S, 26 * S); g.globalCompositeOperation = 'source-over'; }, ((i + r() * 0.6) / n) * W, 380); },
  swamp: (g, r, d, again, color, th) => { const base = [H - 170, H - 90, H - 10][d], n = [16, 9, 5][d], S = [0.8, 1.2, 1.9][d]; g.fillStyle = color; ground(g, base, 12, 3); for (let i = 0; i < n; i++) again((q, x) => { g.strokeStyle = color; g.lineCap = 'round'; const limb = (bx: number, by: number, a: number, l: number, w: number, k: number) => { const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + Math.cos(a + 0.4) * l * 0.5, by + Math.sin(a + 0.4) * l * 0.5, ex, ey); g.stroke(); if (k) { limb(ex, ey, a - 0.45 - q() * 0.3, l * 0.68, w * 0.62, k - 1); limb(ex, ey, a + 0.5 + q() * 0.3, l * 0.66, w * 0.6, k - 1); } else { g.lineWidth = 1.6 * S; for (let m = 0; m < 3; m++) { g.beginPath(); g.moveTo(ex + m * 7 * S, ey); g.lineTo(ex + m * 7 * S + 5, ey + (50 + q() * 120) * S); g.stroke(); } } }; for (const s of [-1, 0, 1]) { g.lineWidth = 11 * S; g.beginPath(); g.moveTo(x, base - 60 * S); g.quadraticCurveTo(x + s * 26 * S, base - 20 * S, x + s * 46 * S, base + 12); g.stroke(); } limb(x, base - 50 * S, -1.57 + (q() - 0.5) * 0.4, (110 + q() * 60) * S, 21 * S, 3); }, ((i + r() * 0.7) / n) * W, 330); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${th.haze},0.25)`; for (let k = 0; k < 24; k++) g.fillRect(r() * W, base + 20 + r() * 60, 60 + r() * 160, 3); g.globalCompositeOperation = 'source-over'; },
  cosmos: (g, r, d, again, color, th) => { if (d === 0) for (let i = 0; i < 3; i++) again((q, x) => { const y = 200 + q() * 330, R = 70 + q() * 110; g.fillStyle = color; blob(g, x, y, R); g.strokeStyle = `rgba(${th.haze},0.5)`; g.lineWidth = 7; g.save(); g.translate(x, y); g.rotate(-0.4 + q() * 0.5); g.beginPath(); g.ellipse(0, 0, R * 1.75, R * 0.36, 0, 0, 7); g.stroke(); g.restore(); g.fillStyle = `rgba(${th.haze},0.22)`; g.beginPath(); g.arc(x, y, R, 2.6, 5.4); g.quadraticCurveTo(x - R * 0.1, y - R * 0.1, x + Math.cos(2.6) * R, y + Math.sin(2.6) * R); g.fill(); }, 250 + i * 690 + r() * 160, 340); halls(g, r, d, again, color, th); },
};
/** Colonnades and broken arches; in the void they hang on drifting rock. */
function halls(g: Ctx, r: () => number, depth: number, again: (f: (r: () => number, x: number) => void, x: number, m: number) => void, color: string, theme: Theme) {
  const S = [0.8, 1.25, 1.9][depth], base = [H - 170, H - 90, H - 10][depth], n = [16, 9, 5][depth], hollow = theme.style === 'void' || theme.style === 'cosmos';
  if (!hollow || depth === 2) g.fillRect(0, base, W, H - base);
  for (let i = 0; i < n; i++) again((q, x) => {
    g.fillStyle = color; g.strokeStyle = color; const w = 22 * S, h = (190 + q() * 260) * S, y = hollow && depth < 2 ? base - q() * 330 : base, broken = q() < 0.45;
    if (hollow && depth < 2) { g.beginPath(); g.moveTo(x - 90 * S, y); g.lineTo(x + 100 * S, y - 6); g.lineTo(x + 30 * S, y + 60 * S); g.lineTo(x - 10 * S, y + 120 * S); g.lineTo(x - 46 * S, y + 50 * S); g.fill(); }
    for (const o of q() < 0.5 ? [-40, 40] : [0]) { const cx = x + o * S, ch = broken && o >= 0 ? h * (0.4 + q() * 0.3) : h; g.fillRect(cx - w / 2, y - ch, w, ch + 4); g.fillRect(cx - w * 0.8, y - 14 * S, w * 1.6, 18 * S); if (!(broken && o >= 0)) g.fillRect(cx - w * 0.85, y - ch - 12 * S, w * 1.7, 14 * S); else { g.beginPath(); g.moveTo(cx - w / 2, y - ch + 1); g.lineTo(cx - w * 0.1, y - ch - 16 * S); g.lineTo(cx + w / 2, y - ch + 1); g.fill(); } }
    if (!broken && q() < 0.7) { g.lineWidth = 15 * S; g.beginPath(); g.arc(x, y - h, 40 * S, Math.PI, 0); g.stroke(); }
  }, ((i + r() * 0.7) / n) * W, 220);
  for (let i = 0; i < 60; i++) again((q, x) => { g.fillStyle = color; if (hollow) { const s = (3 + q() * 12) * S, y = q() * H * 0.8; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - s * 1.4); g.lineTo(x + s, y + s * 0.3); g.lineTo(x, y + s); g.fill(); } else blob(g, x, base - 6 + q() * 20, 14 + q() * 34, 8 + q() * 18); }, r() * W, 60);
}

/** Leaning roofs, dead chimneys and a steeple, tileable. */
function town(g: Ctx, r: () => number, depth: number, again: (f: (r: () => number, x: number) => void, x: number, m: number) => void, color: string, theme: Theme) {
  const n = [15, 9, 5][depth], S = [0.75, 1.15, 1.7][depth], base = [H - 170, H - 90, H - 10][depth];
  g.fillRect(0, base, W, H - base);
  for (let i = 0; i < n; i++) again((q, x) => {
    const w = (70 + q() * 60) * S, h = (90 + q() * 150) * S, lean = (q() - 0.5) * 22 * S, top = base - h, rh = (50 + q() * 60) * S; g.fillStyle = color;
    g.beginPath(); g.moveTo(x - w / 2, base + 4); g.lineTo(x - w / 2 + lean, top); g.lineTo(x + w / 2 + lean, top); g.lineTo(x + w / 2, base + 4); g.fill();
    g.beginPath(); g.moveTo(x - w * 0.62 + lean, top + 6); g.quadraticCurveTo(x - w * 0.16 + lean, top - rh * 0.4, x + lean * 1.6, top - rh); g.quadraticCurveTo(x + w * 0.2 + lean, top - rh * 0.4, x + w * 0.62 + lean, top + 6); g.fill();
    g.fillRect(x + w * 0.18 + lean, top - rh * 0.85, 13 * S, rh * 0.8);
    if (q() < 0.55) { g.globalCompositeOperation = 'source-atop'; const lit = q() < 0.3; for (let k = 0; k < 3; k++) { const wx = x - w * 0.3 + k * w * 0.24 + lean * 0.5, wy = top + h * (0.18 + 0.24 * (k % 2)); g.fillStyle = lit ? 'rgba(255,200,110,0.8)' : `rgba(${theme.haze},0.13)`; g.fillRect(wx, wy, 9 * S, 14 * S); } g.globalCompositeOperation = 'source-over'; g.fillStyle = color; }
  }, ((i + r() * 0.7) / n) * W, 240);
  if (depth < 2) for (let i = 0; i < 2; i++) again((q, x) => { const w = 54 * S, h = (330 + q() * 90) * S; g.fillStyle = color; g.fillRect(x - w / 2, base - h, w, h); g.beginPath(); g.moveTo(x - w * 0.75, base - h + 4); g.lineTo(x + (q() - 0.5) * 18, base - h - 210 * S); g.lineTo(x + w * 0.75, base - h + 4); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(x, base - h + 44 * S, 13 * S, 24 * S, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }, 300 + i * 1000 + r() * 200, 160);
  for (let i = 0; i < 7; i++) again((q, x) => { g.strokeStyle = color; g.lineCap = 'round'; const br = (bx: number, by: number, a: number, l: number, d: number) => { const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; g.lineWidth = d * 2.6 * S; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke(); if (d > 1) { br(ex, ey, a - 0.3 - q() * 0.4, l * 0.72, d - 1); br(ex, ey, a + 0.3 + q() * 0.4, l * 0.7, d - 1); } }; br(x, base + 6, -1.57 + (q() - 0.5) * 0.4, 62 * S, 4); }, r() * W, 200);
}

function layer(theme: Theme, seed: number, color: string, depth: 0 | 1 | 2): HTMLCanvasElement {
  const [c, g] = makeCanvas(W, H), r = seeded(seed);
  g.fillStyle = color; g.strokeStyle = color;
  const wrap = (x: number, m: number, f: (x: number) => void) => { f(x); if (x < m) f(x + W); if (x > W - m) f(x - W); };
  const again = (f: (r: () => number, x: number) => void, x: number, m: number) => { const s = Math.floor(r() * 1e9); wrap(x, m, (xx) => f(seeded(s), xx)); };
  if (theme.cave) {
    const ceil = [250, 180, 120][depth], floor = [H - 260, H - 170, H - 90][depth];
    const wave = (x: number, k: number) => Math.sin((x / W) * Math.PI * 2 * 3 + k) * 34 + Math.sin((x / W) * Math.PI * 2 * 7 + k * 2) * 18;
    g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= W; x += 16) g.lineTo(x, ceil + wave(x, depth)); g.lineTo(W, 0); g.fill();
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, floor + wave(x, depth + 4)); g.lineTo(W, H); g.fill();
    for (let i = 0; i < 26; i++) again((q, x) => {
      const w = 14 + q() * 44, len = 60 + q() * 260, up = q() > 0.55, y = up ? floor + 40 : ceil - 40, d = up ? -1 : 1;
      g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.2, y + d * len * 0.4, x, y + d * len); g.quadraticCurveTo(x + w * 0.2, y + d * len * 0.4, x + w, y); g.fill();
    }, r() * W, 80);
    for (let i = 0; i < 5; i++) again((q, x) => { // columns
      const w = 34 + q() * 60; g.beginPath(); g.moveTo(x - w * 1.6, 0); g.quadraticCurveTo(x - w * 0.4, H * 0.45, x - w * 1.5, H); g.lineTo(x + w * 1.5, H); g.quadraticCurveTo(x + w * 0.4, H * 0.5, x + w * 1.6, 0); g.fill();
    }, r() * W, 180);
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 26; i++) { const x = 60 + r() * (W - 120), y = 260 + r() * 560; radial(g, x, y, 26 + r() * 40, [[0, `rgba(${theme.haze},${0.5 - depth * 0.1})`], [1, `rgba(${theme.haze},0)`]]); }
    g.globalCompositeOperation = 'source-over';
    if (theme.style === 'crystal') for (let i = 0; i < 16; i++) again((q, x) => { const up = q() > 0.4, y = up ? floor + 30 : ceil - 20, n = 3 + Math.floor(q() * 3); for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * 0.34 + (q() - 0.5) * 0.1, l = (50 + q() * 110) * (up ? -1 : 1), w = 8 + q() * 10; g.save(); g.translate(x + k * 7, y); g.rotate(up ? a : -a); g.fillStyle = `rgba(${theme.haze},${0.5 - depth * 0.1})`; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w * 0.8, l * 0.75); g.lineTo(0, l); g.lineTo(w * 0.8, l * 0.75); g.lineTo(w, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w * 0.8, l * 0.75); g.lineTo(0, l); g.lineTo(-w * 0.1, 0); g.fill(); g.restore(); } }, r() * W, 120);
  } else if (SCENES[theme.style ?? '']) SCENES[theme.style!](g, r, depth, again, color, theme);
  else if (theme.style && theme.style !== 'town') halls(g, r, depth, again, color, theme);
  else if (theme.town) town(g, r, depth, again, color, theme);
  else {
    const n = [24, 11, 5][depth], w = [15, 30, 54][depth], base = [H - 150, H - 80, H - 10][depth];
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, base - 30 + Math.sin((x / W) * Math.PI * 2 * (2 + depth)) * 26 + Math.sin((x / W) * Math.PI * 2 * 9) * 8);
    g.lineTo(W, H); g.fill();
    for (let i = 0; i < n; i++) again((q, x) => tree(g, q, x, w * (0.6 + q() * 0.8), base + 20, -40 + q() * 120, depth === 2 ? 0.7 : 1), ((i + r() * 0.8) / n) * W, 320);
    for (let i = 0; i < 420; i++) again((q, x) => { const k = q(); blob(g, x, -10 + k * k * (130 - depth * 14), 10 + q() * 30, 7 + q() * 16, q() * 3); }, r() * W, 90);
    for (let i = 0; i < 130; i++) again((q, x) => blob(g, x, base - 16 + q() * 30, 16 + q() * 40, 12 + q() * 34), r() * W, 60);
    if (depth === 1) for (let i = 0; i < 3; i++) again((q, x) => { // drowned arches of an older city
      const w2 = 46 + q() * 26, h2 = 240 + q() * 120; g.lineWidth = 24; g.beginPath(); g.moveTo(x - w2, base); g.lineTo(x - w2, base - h2 + w2); g.arc(x, base - h2 + w2, w2, Math.PI, q() > 0.4 ? 0 : -0.7); g.lineTo(x + w2, base); g.stroke();
    }, r() * W, 160);
  }
  // Mist pooling at the feet of each layer separates the planes.
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = linear(g, H * 0.35, H, [[0, `rgba(${theme.haze},0)`], [1, `rgba(${theme.haze},${[0.6, 0.34, 0.15][depth]})`]]); g.fillRect(0, 0, W, H);
  g.fillStyle = linear(g, 0, H * 0.5, [[0, `rgba(4,8,14,${0.2 + depth * 0.2})`], [1, 'rgba(4,8,14,0)']]); g.fillRect(0, 0, W, H);
  return soften(rimmed(c, `rgb(${theme.haze})`, [2, 3, 4][depth], [0.35, 0.5, 0.42][depth]), [4, 2, 1][depth]);
}

/** Tree line, sky and eclipse behind a room. Everything scrolls at its own rate. */
export class Backdrop {
  private parts: { s: Phaser.GameObjects.TileSprite; fx: number; fy: number }[] = [];
  private objs: Phaser.GameObjects.GameObject[] = [];
  private rays: Phaser.GameObjects.Image[] = [];
  corona: Phaser.GameObjects.Image | null = null;
  private mark: Phaser.GameObjects.Image | null = null; private markX = 0;
  private t = 0; private cx = 0; private cy = 0;

  /** Pictures of the place last seen are kept, so walking between its rooms does not draw them again. */
  private static kept = { theme: '', keys: [] as string[] };
  constructor(scene: Phaser.Scene, private theme: Theme, room: string) {
    const id = theme.id, K = Backdrop.kept, again = K.theme === id && K.keys.every((q) => scene.textures.exists(q)); if (!again) { K.keys.forEach((q) => scene.textures.exists(q) && scene.textures.remove(q)); K.theme = id; K.keys = []; } void room;
    const k = (n: string) => { const s = `bd_${id}_${n}`; if (!K.keys.includes(s)) K.keys.push(s); return s; }, add = (sc: Phaser.Scene, key: string, c: () => HTMLCanvasElement) => { if (!sc.textures.exists(key)) sc.textures.addCanvas(key, c()); };
    const [sky, g] = makeCanvas(640, 512);
    g.fillStyle = linear(g, 0, 512, theme.sky); g.fillRect(0, 0, 640, 512);
    const r = seeded(id.length * 77);
    if (!theme.cave) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.5})`; blob(g, r() * 640, r() * 210, r() * 0.9 + 0.2); }
    for (let i = 0; i < 26; i++) { const y = 120 + r() * 330; g.save(); g.translate(r() * 640, y); g.scale(5, 0.7); radial(g, 0, 0, 26 + r() * 26, [[0, `rgba(${theme.haze},0.09)`], [1, `rgba(${theme.haze},0)`]]); g.restore(); }
    add(scene, k('sky'), () => sky);
    this.objs.push(scene.add.image(0, 0, k('sky')).setOrigin(0).setDisplaySize(VIEW_W, VIEW_H).setScrollFactor(0).setDepth(DEPTH.backdrop));

    if (theme.eclipse) {
      const { x, y, r: R } = theme.eclipse;
      const [cc, q] = makeCanvas(1024, 1024);
      radial(q, 512, 512, 512, [[0, 'rgba(255,226,170,1)'], [0.165, 'rgba(255,224,165,1)'], [0.2, 'rgba(255,196,125,0.6)'], [0.28, 'rgba(250,160,95,0.34)'], [0.45, 'rgba(240,130,80,0.13)'], [0.7, 'rgba(230,110,80,0.04)'], [1, 'rgba(230,120,80,0)']]);
      q.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 70; i++) { const a = r() * 6.28, l = 130 + r() * r() * 330; q.save(); q.translate(512, 512); q.rotate(a); const gr = q.createLinearGradient(80, 0, l, 0); gr.addColorStop(0, 'rgba(255,200,130,0.2)'); gr.addColorStop(1, 'rgba(255,180,110,0)'); q.fillStyle = gr; q.beginPath(); q.moveTo(70, -7); q.lineTo(l, 0); q.lineTo(70, 7); q.fill(); q.restore(); }
      add(scene, k('corona'), () => soften(cc, 4));
      const [d, dq] = makeCanvas(512, 512); dq.fillStyle = '#05060c'; blob(dq, 256, 256, 180); dq.strokeStyle = 'rgba(255,236,200,0.95)'; dq.lineWidth = 3; dq.beginPath(); dq.arc(256, 256, 180, -2.5, -0.4); dq.stroke();
      dq.fillStyle = '#fff3d6'; blob(dq, 256 + Math.cos(-0.9) * 178, 256 + Math.sin(-0.9) * 178, 9);
      add(scene, k('disc'), () => d);
      this.corona = scene.add.image(x, y, k('corona')).setScale((R / 180) * 2.05).setScrollFactor(0).setDepth(DEPTH.backdrop + 1).setBlendMode('ADD');
      this.objs.push(this.corona, scene.add.image(x, y, k('disc')).setScale(R / 180).setScrollFactor(0).setDepth(DEPTH.backdrop + 2));
    }
    if (hasLandmark(theme)) { add(scene, k('mark'), () => soften(rimmed(landmark(theme)!, `rgb(${theme.haze})`, 4, 0.6), 2)); const hide = theme.eclipse && theme.eclipse.x > 640; this.mark = scene.add.image(0, 0, k('mark')).setOrigin(0.5, 1).setScrollFactor(0).setDepth(DEPTH.backdrop + 11).setScale(0.62).setAlpha(theme.cave ? 0.75 : 0.95); this.markX = hide ? 400 : theme.eclipse ? 950 : 640; this.objs.push(this.mark); }
    ([[theme.far, 0.12, 0], [theme.mid, 0.3, 1], [theme.near, 0.55, 2]] as const).forEach(([col, f, d]) => {
      add(scene, k(`l${d}`), () => layer(theme, id.length * 131 + d * 17 + 5, col, d));
      const s = scene.add.tileSprite(0, 0, VIEW_W, H, `bd_${id}_l${d}`).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.backdrop + 10 + d * 10);
      this.parts.push({ s, fx: f, fy: 0.35 + d * 0.32 }); this.objs.push(s);
    });
    if (theme.rays) {
      const [rc, q] = makeCanvas(256, 512), gr = q.createLinearGradient(0, 0, 0, 512);
      gr.addColorStop(0, 'rgba(255,236,190,0.9)'); gr.addColorStop(1, 'rgba(255,236,190,0)'); q.fillStyle = gr;
      q.beginPath(); q.moveTo(90, 0); q.lineTo(166, 0); q.lineTo(236, 512); q.lineTo(20, 512); q.fill();
      add(scene, k('ray'), () => soften(rc, 16));
      for (let i = 0; i < 4; i++) { const im = scene.add.image(0, -60, `bd_${id}_ray`).setOrigin(0.5, 0).setScrollFactor(0).setDepth(DEPTH.backdrop + 25 + (i % 2) * 8).setBlendMode('ADD').setScale(0.8 + (i % 3) * 0.5, 1.7).setRotation(0.32); this.rays.push(im); this.objs.push(im); }
    }
  }
  update(dt: number, camX: number, camY: number, maxY: number) {
    this.t += dt; this.cx = camX; this.cy = maxY > 0 ? clamp(camY / maxY, 0, 1) : 1;
    for (const p of this.parts) { p.s.tilePositionX = this.cx * p.fx; p.s.y = -(H - VIEW_H) * (this.cy * p.fy + (1 - p.fy)); }
    if (this.mark) this.mark.setPosition(((((this.markX - this.cx * 0.07 + 500) % 2280) + 2280) % 2280) - 500, VIEW_H - 20 + (1 - this.cy) * 60);
    this.rays.forEach((r, i) => { r.x = ((((i * 435 - this.cx * 0.42) % 1740) + 1740) % 1740) - 230; r.alpha = this.theme.rays * (0.6 + 0.4 * Math.sin(this.t * 0.35 + i * 1.7)); });
    if (this.corona) { this.corona.rotation = this.t * 0.012; this.corona.alpha = 0.9 + 0.1 * Math.sin(this.t * 0.8); }
  }
  /** Title screen: thin the trees so the eclipse reads. */
  thin() { this.parts[2].s.setVisible(false); this.parts[1].s.setAlpha(0.78); }
  setLite(on: boolean) { this.rays.forEach((r) => r.setVisible(!on)); this.parts[0].s.setVisible(!on); }
  tint(c: number) { this.parts.forEach((p) => p.s.setTint(c)); this.mark?.setTint(c); }
  destroy() { this.objs.forEach((o) => o.destroy()); }
}
