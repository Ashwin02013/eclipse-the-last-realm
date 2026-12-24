import type Phaser from 'phaser';
import { DEPTH, TILE } from '../../core/GameConfig';
import { seeded } from '../../utils/math';
import { blob, linear, makeCanvas, radial, type Ctx } from '../../utils/canvas';
import { Cell, type Grid } from '../physics/Grid';
import { paintCap, paintFlora, paintRock } from './Ground';
import type { Theme } from './Themes';

/** Ground that plants still grow on. */
const LIVING = new Set(['grass', 'reed', 'coral', 'nerve']);
const CHUNK = 1008; // 21 tiles

/** Bakes a room's collision grid into painted terrain, chunk by chunk, so the grid never shows. */
export class Terrain {
  private imgs: Phaser.GameObjects.Image[] = [];
  private keys: string[] = [];
  private dist: Uint8Array;
  /** Spots on open ground where swaying plants and lights can stand. */
  readonly tufts: { x: number; y: number; k: number }[] = [];
  readonly glows: { x: number; y: number }[] = [];

  constructor(private scene: Phaser.Scene, private grid: Grid, private theme: Theme, private id: string) {
    this.dist = this.depthMap();
    for (let cy = 0; cy * CHUNK < grid.h * TILE; cy++) for (let cx = 0; cx * CHUNK < grid.w * TILE; cx++) this.bake(cx, cy);
  }
  private rand(x: number, y: number, k = 0) { return seeded((x + 3) * 73856093 ^ (y + 7) * 19349663 ^ k * 83492791); }
  private solid(x: number, y: number) { return y < 0 ? this.grid.at(x, 0) === Cell.Solid : x < 0 ? this.grid.at(0, y) === Cell.Solid : x >= this.grid.w ? this.grid.at(this.grid.w - 1, y) === Cell.Solid : this.grid.at(x, y) === Cell.Solid; }

  private depthMap() {
    const { w, h } = this.grid, d = new Uint8Array(w * h).fill(9);
    const q: number[] = [];
    for (let i = 0; i < w * h; i++) if (this.grid.cells[i] !== Cell.Solid) { d[i] = 0; q.push(i); }
    for (let k = 0; k < q.length; k++) {
      const i = q[k], x = i % w, y = (i / w) | 0; if (d[i] >= 8) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } }
    }
    return d;
  }

  private bake(cx: number, cy: number) {
    const { theme: th, grid } = this;
    const x0 = cx * 21, y0 = cy * 21, tw = Math.min(21, grid.w - x0), tH = Math.min(21, grid.h - y0);
    let any = false;
    for (let y = y0 - 5; y < y0 + tH + 5 && !any; y++) for (let x = x0 - 3; x < x0 + tw + 3; x++) if (grid.at(x, y) !== Cell.Empty) { any = true; break; }
    if (!any) return;
    const w = tw * TILE, h = tH * TILE;
    const [out, o] = makeCanvas(w, h); o.translate(-x0 * TILE, -y0 * TILE);
    const [body, g] = makeCanvas(w, h); g.translate(-x0 * TILE, -y0 * TILE);
    const each = (m: number, f: (x: number, y: number) => void) => { for (let y = y0 - m; y < y0 + tH + m; y++) for (let x = x0 - m; x < x0 + tw + m; x++) f(x, y); };

    // Mass
    g.fillStyle = th.deep;
    each(1, (x, y) => {
      if (!this.solid(x, y)) return;
      const X = x * TILE, Y = y * TILE, r = this.rand(x, y);
      const u = !this.solid(x, y - 1), d = !this.solid(x, y + 1), l = !this.solid(x - 1, y), R = !this.solid(x + 1, y), c = 13;
      g.beginPath(); g.roundRect(X - 0.5, Y - 0.5, TILE + 1, TILE + 1, [u && l ? c : 0, u && R ? c : 0, d && R ? c : 0, d && l ? c : 0]); g.fill();
      for (let i = 0; i < 4; i++) {
        const t = (i + r()) * 12;
        if (l) blob(g, X + 2, Y + t, 4 + r() * 4, 7 + r() * 7); if (R) blob(g, X + TILE - 2, Y + t, 4 + r() * 4, 7 + r() * 7);
        if (d) blob(g, X + t, Y + TILE - 1, 7 + r() * 8, 4 + r() * 7);
        if (u) blob(g, X + t, Y + 3, 9 + r() * 7, 4 + r() * 2);
      }
    });
    // Light falls off into the rock
    g.globalCompositeOperation = 'source-atop';
    const [lm, q] = makeCanvas(tw + 4, tH + 4);
    for (let y = 0; y < tH + 4; y++) for (let x = 0; x < tw + 4; x++) {
      const gx = Math.min(grid.w - 1, Math.max(0, x0 + x - 2)), gy = Math.min(grid.h - 1, Math.max(0, y0 + y - 2));
      const d = this.dist[gy * grid.w + gx]; q.globalAlpha = d <= 1 ? 1 : d === 2 ? 0.55 : d === 3 ? 0.3 : d === 4 ? 0.15 : d === 5 ? 0.07 : 0; q.fillStyle = th.soil; q.fillRect(x, y, 1, 1);
    }
    g.imageSmoothingQuality = 'high'; g.drawImage(lm, (x0 - 2) * TILE, (y0 - 2) * TILE, (tw + 4) * TILE, (tH + 4) * TILE);
    each(1, (x, y) => {
      if (!this.solid(x, y)) return;
      const d = this.grid.at(x, y) === Cell.Solid && x >= 0 && y >= 0 && x < grid.w && y < grid.h ? this.dist[y * grid.w + x] : 9; if (d > 6) return;
      const X = x * TILE, Y = y * TILE, r = this.rand(x, y, 2);
      paintRock(g, th.look.rock, X, Y, x, y, r, d, th);
      if (!this.solid(x - 1, y)) this.rim(g, X - 5, Y, 12, 48, th.edge, 0.5); if (!this.solid(x + 1, y)) this.rim(g, X + 41, Y, 12, 48, th.edge, 0.5);
      if (!this.solid(x, y - 1)) paintCap(g, th.look.cap, X, Y, x, r, th);
    });
    g.globalCompositeOperation = 'source-over';

    // Things that stand behind the ground line
    each(6, (x, y) => this.decor(o, x, y));
    o.drawImage(body, x0 * TILE, y0 * TILE);
    each(5, (x, y) => this.trim(o, x, y));

    const key = `ter_${this.id}_${cx}_${cy}`; this.keys.push(key);
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    this.scene.textures.addCanvas(key, out);
    this.imgs.push(this.scene.add.image(x0 * TILE, y0 * TILE, key).setOrigin(0).setDepth(DEPTH.terrain));
  }
  private rim(g: Ctx, x: number, y: number, w: number, h: number, c: string, a: number) { g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
  private open(x: number, y: number) { return this.solid(x, y) && !this.solid(x, y - 1) && this.grid.at(x, y - 1) === Cell.Empty && y > 0; }

  private decor(g: Ctx, x: number, y: number) {
    if (!this.open(x, y)) return;
    const th = this.theme, r = this.rand(x, y, 5), X = x * TILE, Y = y * TILE, k = r();
    if (th.style === 'ruin' || th.style === 'void' || th.style === 'columns' || th.style === 'gothic' || th.style === 'machine' || th.style === 'cosmos') { // fallen columns
      g.fillStyle = th.trunk; if (k < 0.09) { const h = 70 + r() * 130, w = 30; g.fillRect(X + 9, Y - h, w, h + 8); g.fillRect(X + 2, Y - 14, w + 14, 20); g.fillStyle = th.edge; g.globalAlpha = 0.4; for (const f of [2, 11, 20]) g.fillRect(X + 9 + f, Y - h + 6, 2, h - 20); g.globalAlpha = 1; g.fillStyle = th.trunk; g.beginPath(); g.moveTo(X + 9, Y - h + 1); g.lineTo(X + 18, Y - h - 14); g.lineTo(X + 28, Y - h - 4); g.lineTo(X + 39, Y - h + 1); g.fill(); } else if (k < 0.24) for (let i = 0; i < 5; i++) { const s = 6 + r() * 13; g.fillRect(X + r() * 48, Y - s * 0.8, s, s); }
      return;
    }
    if (th.town) { // graves and leaning fences
      g.fillStyle = th.trunk; g.strokeStyle = th.trunk;
      if (k < 0.13) { const h = 34 + r() * 22, a = (r() - 0.5) * 0.24; g.save(); g.translate(X + 24, Y + 6); g.rotate(a); if (r() < 0.5) { g.beginPath(); g.moveTo(-15, 0); g.lineTo(-15, -h + 14); g.arc(0, -h + 14, 15, Math.PI, 0); g.lineTo(15, 0); g.fill(); } else { g.fillRect(-4, -h - 8, 8, h + 8); g.fillRect(-15, -h + 6, 30, 8); } g.strokeStyle = th.edge; g.globalAlpha = 0.5; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-8, -h * 0.55); g.lineTo(8, -h * 0.55); g.moveTo(-6, -h * 0.4); g.lineTo(5, -h * 0.4); g.stroke(); g.restore(); }
      else if (k < 0.36) for (let i = 0; i < 4; i++) { const px = X + i * 12 + 4, h = 30 + r() * 15; g.lineWidth = 4; g.beginPath(); g.moveTo(px, Y + 5); g.lineTo(px + (r() - 0.5) * 7, Y - h); g.stroke(); if (!i) { g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y - 14); g.lineTo(X + 48, Y - 17 + r() * 5); g.moveTo(X, Y - 25); g.lineTo(X + 48, Y - 26 + r() * 5); g.stroke(); } }
      return;
    }
    if (th.style === 'volcano' || th.style === 'peaks' || th.style === 'ice') { // spires of rock or ice
      if (k < 0.14) { g.fillStyle = th.trunk; const h = 50 + r() * 120; g.beginPath(); g.moveTo(X - 12, Y + 6); g.lineTo(X + 14 + r() * 10, Y - h); g.lineTo(X + 34, Y - h * 0.45); g.lineTo(X + 58, Y + 6); g.fill(); g.strokeStyle = th.edge; g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 20, Y - h + 8); g.lineTo(X + 24, Y - h * 0.3); g.stroke(); g.globalAlpha = 1; } return;
    }
    if (!th.cave && k < 0.075 && this.solid(x + 1, y) && this.solid(x - 1, y)) { // great trunk behind the path
      const w = 34 + r() * 34, hgt = 260, cx = X + 24, lean = (r() - 0.5) * 60;
      g.fillStyle = linear(g, Y - hgt, Y, [[0, th.trunk + '00'], [0.35, th.trunk], [1, th.trunk]]);
      g.beginPath(); g.moveTo(cx - w * 1.9, Y + 12); g.quadraticCurveTo(cx - w * 0.7, Y - 22, cx - w * 0.55, Y - 120); g.lineTo(cx - w * 0.45 + lean, Y - hgt); g.lineTo(cx + w * 0.45 + lean, Y - hgt); g.lineTo(cx + w * 0.55, Y - 120); g.quadraticCurveTo(cx + w * 0.7, Y - 22, cx + w * 1.9, Y + 12); g.fill();
      g.strokeStyle = th.edge; g.globalAlpha = 0.28; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const f = -0.35 + i * 0.22; g.beginPath(); g.moveTo(cx + w * f * 1.8, Y); g.quadraticCurveTo(cx + w * f, Y - 60, cx + w * f + lean * 0.4, Y - 150 - r() * 50); g.stroke(); } g.globalAlpha = 1;
    } else if (k > 0.965) { // broken pillar
      const h = 80 + r() * 90, w = 34; g.fillStyle = th.trunk; g.fillRect(X + 4, Y - h, w, h + 8); g.fillStyle = th.edge; g.globalAlpha = 0.45; g.fillRect(X + 4, Y - h, 4, h); for (let i = 1; i < h / 26; i++) g.fillRect(X + 4, Y - i * 26, w, 2); g.globalAlpha = 1;
      g.fillStyle = th.trunk; g.fillRect(X - 2, Y - 14, w + 12, 20); g.beginPath(); g.moveTo(X + 4, Y - h); g.lineTo(X + 14, Y - h - 12); g.lineTo(X + 24, Y - h - 3); g.lineTo(X + 38, Y - h); g.fill();
    } else if (k < 0.3) { // bush
      g.fillStyle = th.trunk; for (let i = 0; i < 12; i++) blob(g, X + 24 + (r() - 0.5) * 80, Y - r() * 24, 10 + r() * 14, 8 + r() * 9);
      g.fillStyle = th.moss; g.globalAlpha = 0.5; for (let i = 0; i < 9; i++) blob(g, X + 24 + (r() - 0.5) * 70, Y - 8 - r() * 24, 5 + r() * 6, 3 + r() * 3, r()); g.globalAlpha = 1;
    }
  }

  private trim(g: Ctx, x: number, y: number) {
    const th = this.theme, r = this.rand(x, y, 9), X = x * TILE, Y = y * TILE, c = this.grid.at(x, y);
    if (x < 0 || y < 0 || x >= this.grid.w || y >= this.grid.h) return;
    if (c === Cell.OneWay) {
      const lf = this.grid.at(x - 1, y) === Cell.OneWay, rt = this.grid.at(x + 1, y) === Cell.OneWay;
      g.fillStyle = th.deep; g.beginPath(); g.roundRect(X + (lf ? -1 : 2), Y, 48 + (lf ? 1 : -2) + (rt ? 1 : -2), 15 + r() * 3, [lf ? 0 : 9, rt ? 0 : 9, rt ? 0 : 12, lf ? 0 : 12]); g.fill();
      g.fillStyle = th.soil; g.fillRect(X + (lf ? 0 : 5), Y + 3, 48 - (lf ? 0 : 5) - (rt ? 0 : 5), 5);
      if (th.look.cap === 'moss' || th.look.cap === 'flesh' || th.look.cap === 'snow') { g.fillStyle = th.moss; for (let i = 0; i < 5; i++) blob(g, X + 6 + i * 9, Y + 2, 7, 3 + r() * 3); g.fillStyle = th.look.cap === 'snow' ? '#ffffff' : th.mossLit; for (let i = 0; i < 5; i++) blob(g, X + 5 + i * 9.5, Y, 6, 1.6); }
      else { g.fillStyle = th.edge; g.fillRect(X + (lf ? 0 : 4), Y, 48 - (lf ? 0 : 4) - (rt ? 0 : 4), 5); g.fillStyle = th.mossLit; g.globalAlpha = 0.8; g.fillRect(X + (lf ? 0 : 4), Y - 0.5, 48 - (lf ? 0 : 4) - (rt ? 0 : 4), 2); g.globalAlpha = 1; g.fillStyle = th.deep; g.fillRect(X + (x % 2) * 24, Y, 1.8, 13); }
      if (r() < 0.5) this.vine(g, X + 10 + r() * 28, Y + 12, 20 + r() * 46, r);
    }
    if (c === Cell.Thorns && th.hazard) {
      const top = this.grid.at(x, y - 1) !== Cell.Thorns, [hot, cool] = { lava: ['#fff0a0', '#e0481a'], ice: ['#f0ffff', '#4a90b8'], bog: ['#d8f070', '#4a5a1c'], void: ['#ffd0ff', '#5a1c90'] }[th.hazard];
      if (th.hazard === 'ice') for (let i = 0; i < 4; i++) { const bx = X + 6 + i * 12, h = 26 + r() * 26; g.fillStyle = linear(g, Y + 48 - h, Y + 48, [[0, hot], [1, cool]]); g.beginPath(); g.moveTo(bx - 7, Y + 50); g.lineTo(bx + (r() - 0.5) * 8, Y + 48 - h); g.lineTo(bx + 7, Y + 50); g.fill(); }
      else { g.fillStyle = linear(g, Y + 8, Y + 50, [[0, hot], [0.18, cool], [1, th.deep]]); g.beginPath(); g.moveTo(X, Y + 50); for (let q = 0; q <= 48; q += 8) g.lineTo(X + q, Y + 12 + Math.sin((X + q) * 0.09) * 3 + Math.sin((X + q) * 0.031) * 3); g.lineTo(X + 48, Y + 50); g.fill(); for (let i = 0; i < 2; i++) { g.fillStyle = hot; g.globalAlpha = 0.6; blob(g, X + r() * 48, Y + 16 + r() * 8, 2 + r() * 4, 1.6); g.globalAlpha = 1; } }
      if (top && x % 2 === 0) this.addGlow(X + 24, Y + 10); return;
    }
    if (c === Cell.Thorns) for (let i = 0; i < 5; i++) {
      const bx = X + 4 + i * 10 + r() * 4, h = 26 + r() * 24, b = (r() - 0.5) * 22, gr = linear(g, Y + 48 - h, Y + 48, [[0, '#ff7fd0'], [0.35, '#7a2f7c'], [1, '#1a0c22']]);
      g.fillStyle = gr; g.beginPath(); g.moveTo(bx - 6, Y + 52); g.quadraticCurveTo(bx - 2, Y + 30, bx + b, Y + 48 - h); g.quadraticCurveTo(bx + 5, Y + 32, bx + 7, Y + 52); g.fill();
    }
    if (c === Cell.Solid && !this.solid(x, y + 1) && y < this.grid.h - 1 && r() < 0.42) this.vine(g, X + r() * 44, Y + 46, 24 + r() * 90, r);
    if (!this.open(x, y)) return;
    if (paintFlora(g, th.look.flora, X, Y, r, th)) this.addGlow(X + 24, Y - 14);
    const inside = x % 1 === 0;
    if (inside && LIVING.has(th.look.flora) && r() < 0.3) this.addTuft(X + 8 + r() * 32, Y + 3, Math.floor(r() * 3));
    if (LIVING.has(th.look.flora) && r() < (th.cave ? 0.2 : 0.06)) { // glowing caps
      const n = 2 + Math.floor(r() * 3), bx = X + 12 + r() * 20;
      for (let i = 0; i < n; i++) { const mx = bx + i * 9 - 8, h = 8 + r() * 16; g.strokeStyle = '#cfe8dc'; g.globalAlpha = 0.7; g.lineWidth = 2.4; g.beginPath(); g.moveTo(mx, Y + 3); g.lineTo(mx + 1, Y - h); g.stroke(); g.globalAlpha = 1; radial(g, mx + 1, Y - h, 16, [[0, th.plant + '88'], [1, th.plant + '00']]); g.fillStyle = th.plant; g.beginPath(); g.ellipse(mx + 1, Y - h, 6.5, 5, 0, Math.PI, 0); g.fill(); }
      this.addGlow(bx, Y - 12);
    }
  }
  private seen = new Set<string>();
  private addTuft(x: number, y: number, k: number) { const s = `t${x | 0},${y}`; if (!this.seen.has(s)) { this.seen.add(s); this.tufts.push({ x, y, k }); } }
  private addGlow(x: number, y: number) { const s = `g${x | 0},${y}`; if (!this.seen.has(s)) { this.seen.add(s); this.glows.push({ x, y }); } }
  private vine(g: Ctx, x: number, y: number, len: number, r: () => number) {
    const f = this.theme.look.flora;
    if (f === 'frost' || f === 'crystal') { const w = 4 + r() * 5, l = len * 0.55; g.fillStyle = linear(g, y - 4, y + l, [[0, this.theme.moss], [1, this.theme.mossLit]]); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(x - w, y - 4); g.lineTo(x + 1, y + l); g.lineTo(x + w, y - 4); g.fill(); g.globalAlpha = 1; return; }
    if (!LIVING.has(f)) { if (r() < 0.55) return; g.strokeStyle = this.theme.edge; g.globalAlpha = 0.75; g.lineWidth = 2; for (let k = 0; k * 9 < len; k++) { g.beginPath(); g.ellipse(x, y + 3 + k * 9, k % 2 ? 1.2 : 3.6, 6, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; return; }
    g.strokeStyle = this.theme.moss; g.globalAlpha = 0.8; g.lineWidth = 2; const b = (r() - 0.5) * 22;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + b, y + len * 0.5, x + b * 0.4, y + len); g.stroke(); g.fillStyle = this.theme.moss;
    for (let t = 0.2; t < 1; t += 0.16) blob(g, x + b * t + (r() - 0.5) * 8, y + len * t, 4, 2.2, r() * 3); g.globalAlpha = 1;
  }
  destroy() { this.imgs.forEach((i) => i.destroy()); this.keys.forEach((k) => this.scene.textures.remove(k)); }
}
