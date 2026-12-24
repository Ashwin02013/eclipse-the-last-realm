import { SURVIVAL, type Remedy } from '../data/survival';
import { linear, makeCanvas, type Ctx } from '../utils/canvas';

/** The window that shows a treatment from the hero's own eyes: the forearm, the hand, and what it holds. */
const W = 864, H = 486, INK = '#120e16';
const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const span = (p: number, a: number, b: number) => ease((p - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
type P = [number, number];
/** A closed smooth shape through its points. */
function shape(g: Ctx, pts: P[]) { const n = pts.length, m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.beginPath(); const s = m(pts[n - 1], pts[0]); g.moveTo(s[0], s[1]); pts.forEach((q, i) => { const e = m(q, pts[(i + 1) % n]); g.quadraticCurveTo(q[0], q[1], e[0], e[1]); }); g.closePath(); }
const ink = (g: Ctx, w = 5) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
const SKIN: [number, string][] = [[0, '#f0c8a2'], [0.45, '#d9a880'], [1, '#8d5f4c']];

class CloseUp {
  private el: HTMLElement | null = null; private g!: Ctx; private item: Remedy = 'medicine'; private t = 0; private p = 0;
  /** Called every frame with what is being used and how far along it is, or null. */
  update(item: Remedy | null, p: number, dt: number) {
    if (!item) { if (this.el?.classList.contains('on')) this.el.classList.remove('on'); return; }
    if (!this.el) { const hud = document.querySelector('.hud'); if (!hud) return; this.el = document.createElement('div'); this.el.className = 'close'; const [c, g] = makeCanvas(W, H); this.g = g; this.el.append(c); hud.append(this.el); }
    this.item = item; this.p = p; this.t += dt; this.el.classList.toggle('on', p > 0.05 && p < 0.97); this.draw();
  }
  private draw() {
    const g = this.g, p = this.p, t = this.t, dose = this.item === 'adrenaline', at = SURVIVAL[this.item].at, hot = dose ? span(p, at, at + 0.12) : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    const bg = g.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.62); bg.addColorStop(0, dose ? '#3a2a2c' : '#26343a'); bg.addColorStop(1, '#090b12'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const x = (i * 137 + t * 9 * (1 + (i % 3))) % (W + 80) - 40, y = 60 + ((i * 83) % 330), r = 16 + (i % 4) * 11, b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, dose ? 'rgba(255,170,80,.16)' : 'rgba(150,230,190,.13)'); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const sway = Math.sin(t * 1.7) * 3, jab = dose ? span(p, at - 0.05, at) * (1 - span(p, at, at + 0.05)) : 0, rise = (1 - span(p, 0.04, 0.2)) * 260 + span(p, 0.9, 1) * 260;
    g.save(); g.translate(sway, rise + jab * 9 + Math.sin(t * 2.3) * 2); g.save(); if (dose) g.translate(0, 40); this.arm(g, hot); g.restore(); if (dose) this.needle(g, p, at); else this.linen(g, p, at); g.restore();
    if (hot > 0) { const v = g.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.6), k = hot * (0.45 + 0.2 * Math.sin(t * 13)); v.addColorStop(0, 'rgba(255,150,50,0)'); v.addColorStop(1, `rgba(255,140,40,${k})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  }
  /** The left forearm, laid across the view: sleeve and bracer pushed back, wrist, and a closed hand. */
  private arm(g: Ctx, hot: number) {
    // hand
    g.fillStyle = linear(g, 236, 420, SKIN); shape(g, [[640, 282], [690, 256], [744, 252], [786, 272], [806, 312], [800, 360], [768, 392], [716, 398], [664, 384], [634, 362]]); g.fill(); ink(g);
    for (let i = 0; i < 4; i++) { const y = 268 + i * 31, x = 806 - Math.abs(i - 1.3) * 9; g.fillStyle = linear(g, y - 6, y + 34, SKIN); shape(g, [[x - 66, y - 2], [x - 16, y - 4], [x + 4, y + 12], [x - 6, y + 28], [x - 44, y + 32], [x - 72, y + 24]]); g.fill(); ink(g, 4); }
    g.fillStyle = linear(g, 330, 412, SKIN); shape(g, [[668, 356], [716, 340], [762, 338], [790, 352], [784, 374], [742, 384], [700, 402], [664, 396]]); g.fill(); ink(g, 4); g.fillStyle = 'rgba(255,238,220,.55)'; shape(g, [[762, 345], [782, 351], [780, 364], [762, 364]]); g.fill();
    // forearm
    const arm: P[] = [[60, 236], [200, 216], [340, 220], [480, 244], [600, 268], [668, 276], [676, 330], [668, 380], [590, 388], [470, 410], [330, 436], [190, 446], [60, 440]];
    g.fillStyle = linear(g, 214, 446, [[0, '#f3cda8'], [0.3, '#e2b48c'], [0.7, '#b98264'], [1, '#7a4f42']]); shape(g, arm); g.fill(); ink(g);
    g.save(); shape(g, arm); g.clip(); g.lineCap = 'round';
    const vein = (c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(300, 330); g.bezierCurveTo(390, 292, 450, 338, 540, 314); g.bezierCurveTo(590, 302, 620, 322, 664, 316); g.moveTo(452, 322); g.bezierCurveTo(500, 352, 548, 346, 600, 356); g.stroke(); };
    vein('rgba(84,88,130,.22)', 7); if (hot > 0) { g.shadowColor = '#ffa030'; g.shadowBlur = 22; vein(`rgba(255,${170 + Math.round(40 * Math.sin(this.t * 13))},70,${hot * 0.9})`, 6); g.shadowBlur = 0; }
    g.strokeStyle = 'rgba(110,62,50,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(652, 288); g.quadraticCurveTo(642, 326, 654, 372); g.moveTo(638, 290); g.quadraticCurveTo(630, 326, 640, 372); g.stroke(); g.fillStyle = 'rgba(255,240,220,.16)'; shape(g, [[260, 232], [420, 240], [600, 276], [430, 262], [260, 256]]); g.fill(); g.restore();
    // sleeve and bracer
    g.fillStyle = linear(g, 200, 470, [[0, '#4a5c88'], [0.5, '#2e3b60'], [1, '#171e36']]); shape(g, [[-60, 190], [120, 184], [196, 196], [214, 260], [214, 400], [194, 462], [100, 474], [-60, 480]]); g.fill(); ink(g); g.strokeStyle = 'rgba(12,16,32,.6)'; g.lineWidth = 6; for (const x of [40, 90, 136]) { g.beginPath(); g.moveTo(x, 200); g.quadraticCurveTo(x + 26, 320, x - 4, 462); g.stroke(); }
    g.fillStyle = linear(g, 196, 460, [[0, '#a8744e'], [0.45, '#6e4632'], [1, '#33211c']]); shape(g, [[168, 200], [220, 198], [262, 206], [276, 250], [278, 400], [264, 444], [214, 456], [168, 456], [186, 400], [188, 260]]); g.fill(); ink(g); g.strokeStyle = '#e8a94e'; g.lineWidth = 5; for (const x of [198, 256]) { g.beginPath(); g.moveTo(x, 206); g.quadraticCurveTo(x + 14, 326, x, 448); g.stroke(); } g.fillStyle = '#ffce86'; for (const y of [262, 326, 390]) { g.beginPath(); g.arc(236, y, 7, 0, 7); g.fill(); ink(g, 3); }
  }
  /** The right hand closed round something upright. `front` draws the fingers, otherwise the palm behind it. */
  private fist(g: Ctx, front: boolean, thumb: number) {
    if (!front) {
      g.fillStyle = linear(g, -190, 90, [[0, '#4a5c88'], [1, '#1b2340']]); shape(g, [[150, -120], [330, -190], [760, -230], [900, -120], [760, 40], [330, 70], [170, 50]]); g.fill(); ink(g);
      g.fillStyle = linear(g, -130, 70, [[0, '#a8744e'], [0.5, '#6e4632'], [1, '#33211c']]); shape(g, [[108, -84], [170, -112], [214, -104], [226, -20], [214, 54], [164, 62], [112, 44]]); g.fill(); ink(g); g.strokeStyle = '#e8a94e'; g.lineWidth = 5; g.beginPath(); g.moveTo(140, -92); g.quadraticCurveTo(154, -20, 142, 50); g.stroke();
      g.fillStyle = linear(g, -90, 80, SKIN); shape(g, [[-34, -64], [30, -86], [104, -74], [130, -16], [118, 44], [40, 74], [-30, 62]]); g.fill(); ink(g); return;
    }
    for (let i = 3; i >= 0; i--) { const y = -58 + i * 34, w = [62, 68, 64, 54][i]; g.fillStyle = linear(g, y - 4, y + 38, SKIN); shape(g, [[-w * 0.72, y + 2], [-10, y - 6], [58, y - 4], [88, y + 10], [84, y + 32], [30, y + 38], [-w * 0.7, y + 34], [-w * 0.98, y + 18]]); g.fill(); ink(g, 4); g.fillStyle = 'rgba(255,240,222,.6)'; shape(g, [[-w * 0.9, y + 10], [-w * 0.62, y + 7], [-w * 0.6, y + 26], [-w * 0.88, y + 25]]); g.fill(); g.strokeStyle = 'rgba(110,62,50,.4)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(26, y + 2); g.quadraticCurveTo(20, y + 16, 27, y + 30); g.stroke(); }
    const y = thumb; g.fillStyle = linear(g, y - 26, y + 60, SKIN); shape(g, [[-34, y - 16], [6, y - 24], [46, y - 10], [84, y + 26], [104, -30], [70, -24], [36, y + 34], [-24, y + 20]]); g.fill(); ink(g, 4); g.fillStyle = 'rgba(255,240,222,.6)'; shape(g, [[-28, y - 12], [0, y - 16], [2, y + 4], [-24, y + 8]]); g.fill();
  }
  private needle(g: Ctx, p: number, at: number) {
    const come = span(p, 0.1, 0.28), show = span(p, 0.26, 0.34) * (1 - span(p, 0.38, at - 0.05)), stab = span(p, at - 0.05, at), push = span(p, at, at + 0.13), out = span(p, at + 0.17, at + 0.26), gone = span(p, at + 0.25, 0.92);
    const x = mix(980, 470, come) + gone * 480, y = mix(-120, 142, come) - show * 6 + stab * 54 - out * 62 - gone * 190, rot = mix(0.7, 0.1, come) - show * 0.34 + gone * 0.5, shake = push > 0 && push < 1 ? Math.sin(this.t * 90) * 1.6 : 0;
    const inn = stab > 0.55 && out < 0.45, tip = inn ? 172 : 226; if (inn) { g.fillStyle = 'rgba(90,40,40,.4)'; g.beginPath(); g.ellipse(456, 334, 30, 10, 0, 0, 7); g.fill(); }
    g.save(); g.translate(x + shake, y); g.rotate(rot); g.scale(0.8, 0.8); this.fist(g, false, 0);
    // needle, collar, chamber, plunger
    g.fillStyle = '#eef4fb'; g.beginPath(); g.moveTo(-3.500, 150); g.lineTo(3.500, 150); g.lineTo(2.500, tip - (inn ? 0 : 8)); g.lineTo(-1.500, tip); g.closePath(); g.fill(); ink(g, 2.500); const brass = g.createLinearGradient(-34, 0, 34, 0); brass.addColorStop(0, '#6e4a20'); brass.addColorStop(0.3, '#ffe2a0'); brass.addColorStop(0.6, '#c99a52'); brass.addColorStop(1, '#5a3a1a');
    g.fillStyle = brass; g.beginPath(); g.moveTo(-15, 130); g.lineTo(15, 130); g.lineTo(6, 154); g.lineTo(-6, 154); g.closePath(); g.fill(); ink(g, 4);
    g.fillStyle = 'rgba(36,30,44,.92)'; g.fillRect(-26, -100, 52, 220); const top = mix(-88, 96, push); g.fillStyle = linear(g, top, 118, [[0, '#ffd070'], [1, '#ff8a20']]); g.save(); g.shadowColor = '#ffa030'; g.shadowBlur = 26; g.fillRect(-20, top, 40, 116 - top); g.restore();
    for (let i = 0; i < 5; i++) { const by = 112 - ((this.t * 46 + i * 41) % 200); if (by > top + 5) { g.fillStyle = 'rgba(255,248,214,.8)'; g.beginPath(); g.arc(-10 + ((i * 17) % 24), by, 2.500 + (i % 3), 0, 7); g.fill(); } }
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-16, -92, 7, 206); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(-26, -100, 52, 220); g.strokeStyle = 'rgba(255,240,210,.7)'; g.lineWidth = 2.500; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(26, 60 + i * 10); g.lineTo(i % 2 ? 17 : 12, 60 + i * 10); g.stroke(); }
    const pl = mix(-176, -122, push); g.fillStyle = brass; g.fillRect(-6, pl, 12, -100 - pl); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(-6, pl, 12, -100 - pl); for (const [yy, ww, hh] of [[pl - 12, 56, 15], [-112, 76, 16], [116, 62, 16]]) { g.fillStyle = brass; g.beginPath(); g.roundRect(-ww / 2, yy, ww, hh, 5); g.fill(); ink(g, 4); }
    this.fist(g, true, pl - 34); g.restore();
    if (push > 0 && push < 1) for (let i = 0; i < 7; i++) { const k = (this.t * 2.4 + i / 7) % 1; g.fillStyle = `rgba(255,190,90,${(1 - k) * 0.8})`; g.beginPath(); g.arc(456 + Math.cos(i * 2.4) * 60 * k, 332 - Math.abs(Math.sin(i * 1.7)) * 46 * k, 4 * (1 - k) + 1, 0, 7); g.fill(); }
  }
  /** A cut, salve over it, then linen wound round and round until it is covered. */
  private linen(g: Ctx, p: number, at: number) {
    const come = span(p, 0.08, 0.22), wrap = Math.max(0, Math.min(1, (p - 0.26) / (at + 0.06 - 0.26))), gone = span(p, at + 0.12, 0.95), TURNS = 6, k = wrap * TURNS, done = Math.floor(k), part = k - done;
    const cx = (i: number) => 372 + i * 34, top = (x: number) => 222 + (x - 340) * 0.17, bot = (x: number) => 436 - (x - 330) * 0.19;
    if (done < TURNS) { g.lineCap = 'round'; g.strokeStyle = '#7a1f22'; g.lineWidth = 11; g.beginPath(); g.moveTo(388, 296); g.quadraticCurveTo(460, 312, 540, 340); g.stroke(); g.strokeStyle = '#d8494a'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(180,240,205,.55)'; const s = span(p, 0.2, 0.28); if (s > 0) { shape(g, [[374, 288], [374 + 90 * s, 288], [374 + 184 * s, 326], [374 + 178 * s, 352], [374 + 80 * s, 326], [372, 310]]); g.fill(); } }
    const band = (i: number, f: number) => { const x = cx(i), a = top(x) - 7, b = mix(a, bot(x) + 7, f); g.fillStyle = linear(g, a, bot(x), [[0, '#fffaf0'], [0.4, '#e8dcc4'], [1, '#9c8a72']]); g.beginPath(); g.moveTo(x - 24, a + 3); g.quadraticCurveTo(x, a - 8, x + 27, a + 6); g.quadraticCurveTo(x + 40, (a + b) / 2, x + 21, b + 3); g.quadraticCurveTo(x, b + 7, x - 28, b); g.quadraticCurveTo(x - 9, (a + b) / 2, x - 24, a + 3); g.fill(); ink(g, 3.500); g.save(); g.clip(); g.strokeStyle = 'rgba(120,100,76,.32)'; g.lineWidth = 1.500; for (let q = 0; q < 14; q++) { g.beginPath(); g.moveTo(x - 32, a + q * 16); g.lineTo(x + 42, a + q * 16 + 5); g.stroke(); } g.restore(); };
    for (let i = 0; i < done; i++) band(i, 1); if (done < TURNS && part > 0) band(done, Math.min(1, part * 1.7));
    if (wrap >= 1) { g.fillStyle = '#fffaf0'; for (const s of [-1, 1]) { shape(g, [[548, 326], [548 + s * 34, 300], [548 + s * 44, 326], [548 + s * 32, 346]]); g.fill(); ink(g, 3.500); } g.beginPath(); g.arc(548, 326, 10, 0, 7); g.fill(); ink(g, 3.500); const q = span(p, at, at + 0.14); if (q > 0 && q < 1) { g.strokeStyle = `rgba(170,245,200,${1 - q})`; g.lineWidth = 8; g.beginPath(); g.ellipse(470, 326, 60 + q * 170, 40 + q * 120, 0.1, 0, 7); g.stroke(); } }
    const i = Math.min(TURNS - 1, k), ang = part * Math.PI * 2, bx = cx(i), hx = mix(980, bx + 46, come) + gone * 500, hy = mix(-60, 300 - Math.cos(ang) * (wrap > 0 && wrap < 1 ? 122 : 60), come) - gone * 120, far = wrap > 0 && wrap < 1 && part > 0.62;
    if (wrap > 0 && wrap < 1 && !far) { g.strokeStyle = '#f3ead6'; g.lineWidth = 26; g.lineCap = 'butt'; g.beginPath(); g.moveTo(bx + 4, top(bx) + part * 120); g.lineTo(hx - 18, hy + 34); g.stroke(); }
    g.save(); g.translate(hx, hy); g.scale(0.9, 0.9); g.rotate(0.14 + Math.sin(ang) * 0.12 * come); if (far) g.globalAlpha = 0.96; this.fist(g, false, 0); g.fillStyle = linear(g, 40, 130, [[0, '#fffaf0'], [1, '#b8a88c']]); g.beginPath(); g.ellipse(-22, 86, 44, 40, 0, 0, 7); g.fill(); ink(g, 4); g.strokeStyle = '#a8977a'; g.lineWidth = 3; for (const r of [10, 20, 30]) { g.beginPath(); g.ellipse(-22, 86, r, r * 0.9, 0, this.t, this.t + 5.4); g.stroke(); } this.fist(g, true, -92); g.restore();
  }
}
export const closeUp = new CloseUp();
