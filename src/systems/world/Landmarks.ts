import { blob, linear, makeCanvas, poly, radial, type Ctx } from '../../utils/canvas';
import { seeded } from '../../utils/math';
import type { Theme } from './Themes';

/** One thing on the horizon that belongs to a single area. Drawn 900 by 900, standing on y = 900. */
type Draw = (g: Ctx, lit: string, r: () => number) => void;
const W = 900, B = 900;
const box = (g: Ctx, x: number, w: number, h: number, y = B) => g.fillRect(x - w / 2, y - h, w, h + 2);
const roof = (g: Ctx, x: number, w: number, y: number, h: number) => { poly(g, [x - w / 2, y + 2, x, y - h, x + w / 2, y + 2]); g.fill(); };
const line = (g: Ctx, w: number, p: number[]) => { g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const ring = (g: Ctx, x: number, y: number, r: number, w: number, a = 0, b = 7) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
const lamp = (g: Ctx, x: number, y: number, r: number, c: string) => { const f = g.fillStyle; radial(g, x, y, r * 5, [[0, c + 'c0'], [1, c + '00']]); g.fillStyle = c; blob(g, x, y, r); g.fillStyle = f; };
const branch = (g: Ctx, x: number, y: number, a: number, l: number, w: number, n: number, r: () => number) => { const ex = x + Math.sin(a) * l, ey = y - Math.cos(a) * l; line(g, w, [x, y, x + Math.sin(a + 0.15) * l * 0.5, y - Math.cos(a + 0.15) * l * 0.5, ex, ey]); if (n) { branch(g, ex, ey, a - 0.3 - r() * 0.35, l * 0.74, w * 0.66, n - 1, r); branch(g, ex, ey, a + 0.3 + r() * 0.35, l * 0.7, w * 0.62, n - 1, r); } };
const crown = (g: Ctx, x: number, y: number, w: number, h: number) => { poly(g, [x - w / 2, y, x - w / 2, y - h * 0.6, x - w / 4, y - h * 0.25, x, y - h, x + w / 4, y - h * 0.25, x + w / 2, y - h * 0.6, x + w / 2, y]); g.fill(); };
/** A seated or standing giant, faceless. */
const giant = (g: Ctx, x: number, s: number, cap: boolean) => { poly(g, [x - 150 * s, B, x - 120 * s, B - 330 * s, x - 170 * s, B - 420 * s, x - 60 * s, B - 520 * s, x + 60 * s, B - 520 * s, x + 170 * s, B - 420 * s, x + 120 * s, B - 330 * s, x + 150 * s, B]); g.fill(); blob(g, x, B - 580 * s, 56 * s, 72 * s); if (cap) crown(g, x, B - 630 * s, 110 * s, 80 * s); };

const MARKS: Record<string, Draw> = {
  // Whispering Woods: a fallen stag of stone, its antlers grown into trees
  woods: (g, _l, r) => { blob(g, 450, 830, 270, 110); poly(g, [610, 800, 690, 560, 760, 540, 800, 600, 760, 660, 720, 840]); g.fill(); for (const [x, a] of [[700, -0.5], [740, 0.35]]) branch(g, x, 560, a, 130, 24, 4, r); },
  canopy: (g, _l, r) => { poly(g, [380, B, 420, 200, 480, 200, 540, B]); g.fill(); branch(g, 450, 230, -0.2, 120, 40, 5, r); for (const y of [420, 560, 700]) { box(g, 450, 260, 14, y); roof(g, 330, 90, y - 60, 40); box(g, 330, 60, 60, y); } },
  clearing: (g, l, r) => { for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.375, x = 450 + Math.sin(a) * 360, h = 180 + Math.cos(a) * 160 + r() * 40; poly(g, [x - 34, B, x - 26, B - h, x + 8, B - h - 26, x + 30, B - h + 10, x + 38, B]); g.fill(); } lamp(g, 450, 800, 9, l); },
  burrow: (g, l) => { for (let i = 0; i < 7; i++) ring(g, 450 + Math.sin(i) * 40, 560, 340 - i * 44, 22, i, i + 4.6); lamp(g, 450, 560, 14, l); }, moonwell: (g, l) => { ring(g, 450, 430, 190, 26, 0.6, 5.6); lamp(g, 450, 430, 22, l); box(g, 450, 60, 260); },
  // Fallen Village: the chapel with its silent bell
  village: (g, l) => { box(g, 450, 170, 470); roof(g, 450, 210, 430, 260); box(g, 600, 230, 240); roof(g, 600, 270, 660, 110); g.globalCompositeOperation = 'destination-out'; g.fillRect(412, 470, 76, 110); g.globalCompositeOperation = 'source-over'; poly(g, [430, 560, 438, 500, 462, 500, 470, 560]); g.fill(); line(g, 9, [450, 170, 450, 100]); line(g, 9, [426, 124, 474, 124]); lamp(g, 640, 790, 5, l); },
  chapel: (g, l) => { ring(g, 450, 420, 210, 30); for (let i = 0; i < 8; i++) line(g, 12, [450, 420, 450 + Math.cos(i * 0.785) * 205, 420 + Math.sin(i * 0.785) * 205]); lamp(g, 450, 420, 26, l); box(g, 210, 60, 640); box(g, 690, 60, 640); },
  cellar: (g, l) => { for (const x of [150, 450, 750]) { ring(g, x, 560, 130, 34, Math.PI, 0); box(g, x - 130, 34, 340); box(g, x + 130, 34, 340); } lamp(g, 450, 690, 7, l); },
  // Ancient Caves: a skeleton the size of a street
  deep: (g, l) => { line(g, 34, [60, 600, 220, 500, 420, 470, 640, 520, 800, 640]); for (let i = 0; i < 9; i++) { const x = 160 + i * 66; g.lineWidth = 17; g.beginPath(); g.moveTo(x, 490 + Math.abs(i - 4) * 12); g.quadraticCurveTo(x - 60, 700, x + 24, 850); g.stroke(); } blob(g, 822, 690, 76, 54); lamp(g, 836, 676, 8, l); },
  maw: (g, l) => { for (let i = 0; i < 12; i++) { const x = 60 + i * 71, h = 170 + Math.sin(i * 1.3) * 70; poly(g, [x - 34, B, x + 8, B - h - 160, x + 34, B]); g.fill(); poly(g, [x - 34, 0, x, h, x + 34, 0]); g.fill(); } lamp(g, 450, 470, 30, l); },
  // Forgotten Ruins: a stone hand holding up a broken arch
  ruins: (g) => { poly(g, [330, B, 350, 640, 300, 520, 340, 500, 390, 600, 400, 420, 440, 410, 456, 590, 480, 390, 522, 396, 520, 600, 560, 440, 600, 456, 580, 640, 600, B]); g.fill(); ring(g, 460, 400, 250, 44, 3.3, 5.7); box(g, 214, 60, 520); },
  archive: (g, l) => { for (let i = 0; i < 5; i++) { const x = 100 + i * 175; box(g, x, 120, 700 - (i % 2) * 150); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) g.fillRect(52 + i * 175, 290 + j * 68, 96, 46); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) for (let k = 0; k < 8; k++) if ((i * 7 + j * 5 + k * 3) % 11 > 2) g.fillRect(54 + i * 175 + k * 11.5, 296 + j * 68 + ((k * 7) % 9), 9, 42); lamp(g, 450, 250, 9, l); },
  sanctum: (g, l) => { giant(g, 450, 1.1, false); for (const x of [150, 750]) box(g, x, 90, 760); lamp(g, 450, 262, 15, l); },
  // Shadow Gate: two leaves of a door with nothing behind them
  dusk: (g, l) => { box(g, 300, 90, 760); box(g, 600, 90, 760); roof(g, 300, 120, 150, 110); roof(g, 600, 120, 150, 110); g.lineWidth = 50; g.beginPath(); g.arc(450, 330, 150, Math.PI, 0); g.stroke(); radial(g, 450, 600, 210, [[0, l + '70'], [1, l + '00']]); }, eclipse: (g, l) => { for (let i = 0; i < 6; i++) { const x = 100 + i * 140; poly(g, [x - 40, B, x - 10, 260 + Math.abs(i - 2.5) * 110, x + 16, 230 + Math.abs(i - 2.5) * 110, x + 44, B]); g.fill(); } lamp(g, 450, 520, 12, l); },
  // The Burning Kingdom
  valley: (g, l) => { giant(g, 450, 0.95, false); line(g, 64, [310, 500, 190, 380, 250, 250]); line(g, 64, [590, 500, 710, 380, 650, 250]); for (let i = 0; i < 6; i++) { box(g, 200 + i * 100, 92, 76 + (i % 2) * 34, 262); } lamp(g, 450, 344, 9, l); },
  caverns: (g, l) => { for (const [x, h] of [[200, 420], [450, 640], [710, 500]]) { poly(g, [x - 130, B, x - 60, B - h, x + 60, B - h, x + 130, B]); g.fill(); radial(g, x, B - h, 110, [[0, l + 'd0'], [1, l + '00']]); } g.strokeStyle = l; line(g, 12, [450, 262, 430, 420, 470, 560, 440, 740, 460, 880]); },
  roost: (g) => { poly(g, [90, B, 250, 420, 350, 330, 430, 400, 640, B]); g.fill(); line(g, 32, [300, 380, 420, 250, 560, 240, 680, 330]); poly(g, [560, 250, 420, 60, 640, 130, 860, 90, 780, 260, 700, 340]); g.fill(); poly(g, [410, 260, 330, 200, 290, 240, 230, 236, 300, 290]); g.fill(); },
  fortress: (g, l) => { for (const [x, w, h] of [[160, 130, 460], [300, 100, 620], [450, 190, 760], [600, 100, 620], [745, 130, 460]]) { box(g, x, w, h); for (let k = 0; k < 4; k++) g.fillRect(x - w / 2 - 6 + k * ((w + 12) / 3.4), B - h - 26, w / 6, 30); } for (const x of [420, 480]) for (const y of [240, 330, 420]) lamp(g, x, y, 4, l); },
  throne: (g, l) => { poly(g, [280, B, 300, 260, 250, 90, 350, 190, 450, 40, 550, 190, 650, 90, 600, 260, 620, B]); g.fill(); radial(g, 450, 480, 170, [[0, l + 'c0'], [1, l + '00']]); box(g, 450, 620, 60); },
  // The Frozen Silence
  lake: (g) => { poly(g, [120, B, 170, 720, 520, 700, 760, 760, 800, B]); g.fill(); for (const [x, h] of [[290, 520], [470, 640], [640, 430]]) { line(g, 15, [x, 740, x + 60, 740 - h]); for (let k = 1; k < 4; k++) line(g, 7, [x + 60 * k * 0.24 - 90, 740 - h * k * 0.24 + 14, x + 60 * k * 0.24 + 90, 740 - h * k * 0.24 - 14]); } },
  icewood: (g, _l, r) => { branch(g, 450, B, 0.06, 230, 80, 6, r); poly(g, [340, B, 420, 700, 490, 700, 580, B]); g.fill(); },
  cathedral: (g, l) => { for (const x of [250, 650]) { box(g, x, 130, 560); roof(g, x, 160, 342, 300); } box(g, 450, 300, 420); roof(g, 450, 340, 482, 190); g.globalCompositeOperation = 'destination-out'; ring(g, 450, 560, 60, 12); g.globalCompositeOperation = 'source-over'; lamp(g, 450, 560, 24, l); },
  citadel: (g, l) => { ring(g, 450, 330, 230, 34); for (let i = 0; i < 12; i++) { const a = i * 0.5236; line(g, i % 3 ? 8 : 18, [450 + Math.cos(a) * 170, 330 + Math.sin(a) * 170, 450 + Math.cos(a) * 208, 330 + Math.sin(a) * 208]); } line(g, 14, [450, 330, 450, 175]); line(g, 18, [450, 330, 540, 390]); box(g, 450, 210, 360); lamp(g, 450, 330, 10, l); },
  glacier: (g, l) => { poly(g, [60, B, 180, 470, 330, 540, 440, 190, 560, 420, 690, 330, 850, B]); g.fill(); radial(g, 450, 580, 190, [[0, l + 'd0'], [0.4, l + '50'], [1, l + '00']]); },
  // The Fallen Empire
  deadcity: (g, l) => { for (let i = 0; i < 9; i++) { const x = 70 + i * 96, h = 260 + ((i * 137) % 330), a = ((i % 3) - 1) * 0.07; g.save(); g.translate(x, B); g.rotate(a); g.fillRect(-42, -h, 84, h + 60); poly(g, [-52, -h + 2, 0, -h - 90, 52, -h + 2]); g.fill(); g.restore(); if (i % 4 === 1) lamp(g, x + 6, B - h + 80, 4, l); } line(g, 7, [90, 560, 280, 600, 470, 520, 660, 590, 840, 540]); },
  marsh: (g, l, r) => { for (const [x, a] of [[250, -0.1], [630, 0.12]]) branch(g, x, B, a, 190, 60, 5, r); for (let i = 0; i < 5; i++) { const x = 220 + i * 110; line(g, 3, [x, 420 + (i % 2) * 60, x, 560 + (i % 2) * 80]); blob(g, x, 590 + (i % 2) * 80, 24, 38); lamp(g, x, 590 + (i % 2) * 80, 5, l); } },
  sunken: (g) => { giant(g, 450, 1.05, true); line(g, 26, [640, 430, 700, 180, 700, 90]); poly(g, [655, 130, 660, 20, 684, 84, 700, 0, 716, 84, 740, 20, 745, 130]); g.fill(); },
  tower: (g, l) => { for (let i = 0; i < 9; i++) { const w = 330 - i * 26, off = Math.sin(i * 1.1) * 24; box(g, 450 + off, w, 92, B - i * 92); } line(g, 9, [470, 80, 700, 130]); line(g, 5, [690, 130, 690, 320]); box(g, 690, 60, 40, 356); for (let i = 0; i < 6; i++) lamp(g, 400 + ((i * 53) % 110), 800 - i * 118, 4, l); },
  domain: (g, l) => { blob(g, 450, 400, 230, 210); box(g, 450, 540, 420); for (const x of [150, 750]) { box(g, x, 70, 700); blob(g, x, 200, 52, 60); line(g, 8, [x, 150, x, 80]); } line(g, 14, [450, 200, 450, 90]); lamp(g, 450, 80, 11, l); },
  // The Final Eclipse
  voidlands: (g, l) => { for (const [x, y, s] of [[230, 640, 1.2], [560, 420, 1.6], [760, 720, 0.8]]) { poly(g, [x - 130 * s, y, x + 140 * s, y - 14, x + 50 * s, y + 90 * s, x - 10 * s, y + 190 * s, x - 60 * s, y + 80 * s]); g.fill(); box(g, x - 30 * s, 34 * s, 150 * s, y); box(g, x + 44 * s, 34 * s, 100 * s, y); } lamp(g, 560, 300, 7, l); },
  sky: (g) => { for (let i = 0; i < 9; i++) { const x = 90 + i * 84, y = 860 - i * 84; g.fillRect(x, y, 110, 26); poly(g, [x + 10, y + 24, x + 55, y + 80, x + 100, y + 24]); g.fill(); } line(g, 18, [830, 190, 830, 40]); poly(g, [780, 70, 880, 40, 880, 64, 780, 92]); g.fill(); },
  dimension: (g, l) => { for (let i = 0; i < 7; i++) { const s = 380 - i * 52; g.save(); g.translate(450, 470); g.rotate(i * 0.14); g.lineWidth = 16; g.strokeRect(-s, -s, s * 2, s * 2); g.restore(); } lamp(g, 450, 470, 16, l); },
  sanctuary: (g, l) => { for (let i = 0; i < 5; i++) { const x = 130 + i * 160, h = 430 + (i === 2 ? 190 : i % 2 ? 90 : 0); box(g, x, 74, h); crown(g, x, B - h, 116, 86); lamp(g, x, B - h - 118, 8, l); } box(g, 450, 760, 120); },
  realm: (g, l) => { poly(g, [330, B, 380, 300, 520, 300, 570, B]); g.fill(); line(g, 26, [390, 340, 240, 240, 190, 110]); line(g, 26, [510, 340, 660, 240, 710, 110]); blob(g, 450, 240, 52, 66); radial(g, 450, 90, 180, [[0, l + 'ff'], [0.25, l + '80'], [1, l + '00']]); },
};
const SAME: Record<string, string> = { roofs: 'village' };
export const hasLandmark = (th: Theme) => !!MARKS[SAME[th.id] ?? th.id];
/** The landmark for a place, lit from behind, or null where the walls are too close to see one. */
export function landmark(th: Theme): HTMLCanvasElement | null {
  const d = MARKS[SAME[th.id] ?? th.id]; if (!d) return null; const [c, g] = makeCanvas(W, B); g.fillStyle = g.strokeStyle = th.mid; d(g, th.mossLit, seeded(th.id.length * 71 + 3));
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = linear(g, 60, B, [[0, `rgba(${th.haze},0.05)`], [0.5, `rgba(${th.haze},0.14)`], [1, `rgba(${th.haze},0.6)`]]); g.fillRect(0, 0, W, B); return c;
}
/** A thin edge of light along the upper left of every shape in a picture. */
export function rimmed(c: HTMLCanvasElement, color: string, px: number, a: number): HTMLCanvasElement {
  const [e, g] = makeCanvas(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-out'; g.drawImage(c, px, px * 1.3); g.fillRect(0, 0, c.width, px * 1.3 + 2); g.fillRect(0, 0, px + 2, c.height); const q = c.getContext('2d')!; q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = a; q.drawImage(e, 0, 0); q.restore(); return c;
}
