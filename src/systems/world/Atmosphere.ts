import type Phaser from 'phaser';
import { DEPTH, TILE, VIEW_H, VIEW_W } from '../../core/GameConfig';
import { rnd, seeded } from '../../utils/math';
import { makeCanvas, soften } from '../../utils/canvas';
import type { Lighting } from '../../effects/Lighting';
import type { Fx } from '../../effects/Fx';
import { audio } from '../audio/Audio';
import { Cell, type Grid } from '../physics/Grid';
import { paintFront } from './Ground';
import type { Theme } from './Themes';

interface P { im: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; ph: number; s: number; z: number }
type Sort = 'ember' | 'gale' | 'leaf' | 'fly' | 'rain' | 'spore' | 'ash';
const M = 80;
/** Places with something overhead. */
const ROOFED = new Set(['woods', 'canopy', 'cellar', 'archive', 'marsh', 'fortress', 'throne', 'cathedral', 'citadel', 'tower', 'domain', 'sanctuary', 'chapel']);

/** Weather that comes and goes. Each spell lasts four minutes of play and follows you from room to room. */
const TURNS: Partial<Record<Theme['weather'], Partial<Theme>[]>> = {
  leaves: [{}, {}, { weather: 'drizzle', ambience: 'rain', fogAlpha: 0.19 }, {}, { weather: 'storm', ambience: 'rain', fogAlpha: 0.21 }],
  storm: [{}, { weather: 'drizzle' }, {}, { weather: 'leaves', ambience: 'forest' }, {}],
  drizzle: [{}, { weather: 'storm', ambience: 'rain' }, {}, {}, { weather: 'ash' }],
  snow: [{}, { weather: 'blizzard' }, {}, {}, { weather: 'motes' }],
  blizzard: [{}, { weather: 'snow' }, {}, {}, { weather: 'snow' }],
  ash: [{}, { weather: 'embers' }, {}, { fogAlpha: 0.22 }, {}],
  embers: [{}, { weather: 'ash', fogAlpha: 0.2 }, {}, {}, {}],
};
export function spell(th: Theme, playtime: number): Theme { const turns = th.cave ? undefined : TURNS[th.weather]; return turns ? { ...th, ...turns[Math.floor(playtime / 240) % turns.length] } : th; }

/** Weather, fog, water and foreground. Particles wrap around the camera, so nothing is allocated in play. */
export class Atmosphere {
  private sets: { k: Sort; list: P[] }[] = []; private fogs: Phaser.GameObjects.TileSprite[] = []; private fg: Phaser.GameObjects.TileSprite[] = []; private t = 0; private bolt = rnd(5, 12); private water: { g: Phaser.GameObjects.Graphics; x: number; y: number; w: number; h: number }[] = []; private key: string; flash = 0; wind = 0;
  /** Raindrops breaking on whatever they land on. */
  private drops: { im: Phaser.GameObjects.Image; t: number }[] = [];
  private lite = false;
  private splashes: { x: number; t: number; w: number }[] = [];
  constructor(private scene: Phaser.Scene, private theme: Theme, id: string, private grid: Grid, private light: Lighting, private fx: Fx) {
    const add = (k: Sort, n: number, tex: string, tint: number, add2: boolean, depth: number) => { const list: P[] = []; for (let i = 0; i < n; i++) { const im = scene.add.image(0, 0, tex).setTint(tint).setDepth(depth); if (add2) im.setBlendMode('ADD'); list.push({ im, x: rnd(0, VIEW_W + M * 2), y: rnd(0, VIEW_H + M * 2), vx: 0, vy: 0, ph: rnd(0, 9), s: rnd(0.6, 1.4), z: rnd(0.7, 1.25) }); } this.sets.push({ k, list }); };
    if (theme.weather === 'leaves') { add('leaf', 26, 'p_leaf', 0x9acb7a, false, DEPTH.fx); add('fly', 22, 'glow', 0xffe09a, true, DEPTH.glow); }
    if (theme.weather === 'storm') { add('rain', 230, 'p_spark', 0x9cbce0, true, DEPTH.glow); add('leaf', 10, 'p_leaf', 0x6a9a8a, false, DEPTH.fx); }
    if (theme.weather === 'drizzle') add('rain', 120, 'p_spark', 0xa8b8dc, true, DEPTH.glow);
    if (theme.weather === 'embers') { add('ember', 46, 'glow', 0xff9a4a, true, DEPTH.glow); add('ash', 18, 'p_dot', 0x9a8078, false, DEPTH.fx); }
    if (theme.weather === 'snow') add('ash', 120, 'p_dot', 0xf0f8ff, false, DEPTH.glow);
    if (theme.weather === 'blizzard') { add('ash', 120, 'p_dot', 0xf0f8ff, false, DEPTH.glow); add('gale', 80, 'p_spark', 0xc8e0f0, true, DEPTH.glow); }
    if (theme.weather === 'spores') add('spore', 46, 'glow', 0x6ff0dc, true, DEPTH.glow);
    if (theme.weather === 'motes') { add('spore', 50, 'glow', 0xb8ccff, true, DEPTH.glow); }
    if (theme.weather === 'ash') { add('ash', 60, 'p_dot', 0xf0c0a8, false, DEPTH.fx); add('fly', 10, 'glow', 0xffb070, true, DEPTH.glow); }
    if (theme.weather === 'storm' || theme.weather === 'drizzle') for (let i = 0; i < (theme.weather === 'storm' ? 34 : 18); i++) this.drops.push({ im: scene.add.image(0, 0, 'p_dot').setTint(0xb8d4f0).setBlendMode('ADD').setDepth(DEPTH.glow).setAlpha(0), t: rnd(0, 0.4) });
    for (let i = 0; i < 2; i++) this.fogs.push(scene.add.tileSprite(0, VIEW_H - 330 + i * 110, VIEW_W, 256, 'fog').setOrigin(0).setScrollFactor(0).setDepth(i ? DEPTH.fog : DEPTH.terrain - 1).setTint(theme.fog).setAlpha(theme.fogAlpha * (i ? 1.5 : 3.6)));
    this.key = `fg_${id}`; const roofed = theme.cave || ROOFED.has(theme.id); for (const top of roofed ? [false, true] : [false]) { const w = top ? 2048 : 1024, h = 200, key = `${this.key}_${top ? 't' : 'b'}`, [c, g] = makeCanvas(w, h); paintFront(g, theme, w, h, top, seeded(id.length * 991 + (top ? 7 : 0))); if (scene.textures.exists(key)) scene.textures.remove(key); scene.textures.addCanvas(key, soften(c, 6)); this.fg.push(scene.add.tileSprite(0, top ? -46 : VIEW_H - 132, VIEW_W, h, key).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.foreground).setAlpha(top ? 0.8 : 0.94)); }
    const seen = new Set<number>(); // group water cells into pools
    for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) if (grid.at(x, y) === Cell.Water && !seen.has(y * grid.w + x)) { let w = 0, h = 0; while (grid.at(x + w, y) === Cell.Water) w++; while (grid.at(x, y + h) === Cell.Water) h++; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) seen.add((y + j) * grid.w + x + i); this.water.push({ g: scene.add.graphics().setDepth(DEPTH.water), x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE }); }
  }
  /** Reduced effects: no fog or foreground, half the particles. */
  setLite(on: boolean) { this.lite = on; this.fogs.forEach((f) => f.setVisible(!on)); this.fg.forEach((f) => f.setVisible(!on)); this.sets.forEach((s) => s.list.forEach((p, i) => p.im.setVisible(!on || i % 2 === 0))); }
  /** Ripple and spray where something crosses the surface. */
  splash(x: number, y: number, v: number) { const w = this.water.find((q) => x > q.x && x < q.x + q.w && y > q.y - 10 && y < q.y + q.h); if (!w) return; audio.play('splash', Math.min(1, v / 500)); this.splashes.push({ x, t: 0, w: v }); this.fx.burst('blood', x, w.y + 8, 12, 0xa8e0e8); }
  update(dt: number, cx: number, cy: number) {
    this.t += dt; const t = this.t, th = this.theme; this.wind = Math.sin(t * 0.31) * 60 + Math.sin(t * 0.83) * 40 + (th.weather === 'storm' ? -190 : th.weather === 'blizzard' ? -260 : 24);
    for (const { k, list } of this.sets) for (const p of list) {
      switch (k) {
        case 'leaf': p.vx = this.wind * 0.8 + Math.sin(t * 1.4 + p.ph) * 60; p.vy = 46 + Math.sin(t * 2 + p.ph) * 34; p.im.setRotation(t * 1.3 + p.ph).setScale(p.s * 0.8, p.s * 0.8 * Math.sin(t * 2.3 + p.ph)); break;
        case 'fly': p.vx = Math.sin(t * 0.7 + p.ph * 3) * 26; p.vy = Math.cos(t * 0.9 + p.ph * 2) * 20; p.im.setScale(0.1 * p.s).setAlpha(Math.max(0, Math.sin(t * 1.6 + p.ph * 4)) * 0.95); break;
        case 'rain': p.vx = -260 - 60 * p.z; p.vy = 1150 * p.z; p.im.setRotation(Math.atan2(p.vy, p.vx)).setScale(2.3 * p.z, 0.34).setAlpha(0.52 * p.z); break;
        case 'ember': p.vx = Math.sin(t * 0.9 + p.ph * 2) * 34 + this.wind * 0.3; p.vy = -40 - p.s * 34; p.im.setScale(0.07 * p.s).setAlpha(0.4 + 0.5 * Math.abs(Math.sin(t * 2.2 + p.ph * 3))); break;
        case 'gale': p.vx = -760 * p.z; p.vy = 130 * p.z; p.im.setRotation(Math.atan2(p.vy, p.vx)).setScale(1.6 * p.z, 0.35).setAlpha(0.26 * p.z); break;
        case 'spore': p.vx = Math.sin(t * 0.4 + p.ph) * 16; p.vy = -10 - p.s * 8; p.im.setScale(0.08 * p.s).setAlpha(0.35 + 0.35 * Math.sin(t * 1.2 + p.ph * 3)); break;
        case 'ash': p.vx = this.wind * 0.5 + Math.sin(t + p.ph) * 20; p.vy = 36 * p.s; p.im.setScale(0.22 * p.s).setAlpha(0.5); break;
      }
      p.x += p.vx * dt; p.y += p.vy * dt; const W = VIEW_W + M * 2, H = VIEW_H + M * 2; p.im.setPosition(cx - M + ((((p.x - cx * p.z) % W) + W) % W), cy - M + ((((p.y - cy * p.z) % H) + H) % H));
    }
    for (const d of this.drops) { d.t -= dt; if (d.t <= 0) { d.t = rnd(0.16, 0.3); const x = cx + rnd(0, VIEW_W); let y = cy + rnd(0, VIEW_H * 0.6); for (let i = 0; i < 20 && this.grid.solidPx(x, y); i++) y -= TILE; if (this.grid.solidPx(x, y)) { d.im.setAlpha(0); continue; } y = Math.floor(y / TILE) * TILE; let n = 0; while (n++ < 18 && !this.grid.solidPx(x, y + 4)) y += TILE; d.im.setPosition(x, y - 2); } const u = Math.max(0, d.t / 0.3); d.im.setScale(0.3 + (1 - u) * 1, 0.24 * u + 0.05).setAlpha(this.lite ? 0 : 0.75 * u); }
    this.fogs.forEach((f, i) => { f.tilePositionX = cx * (i ? 1.05 : 0.8) + t * (i ? 16 : -9); f.alpha = th.fogAlpha * (i ? 1.5 : 3.6) * (0.85 + 0.15 * Math.sin(t * 0.4 + i)); }); this.fg.forEach((f, i) => { f.tilePositionX = cx * (i ? 1.7 : 1.45); });
    if (th.weather === 'storm') { this.bolt -= dt; if (this.bolt <= 0) { this.bolt = rnd(8, 18); this.flash = 1; audio.play('thunder', 0.7); } }
    if (this.flash > 0) { this.flash -= dt * 1.8; const f = Math.max(0, this.flash) * (Math.sin(t * 60) > -0.3 ? 1 : 0.3); this.light.flash(cx + VIEW_W / 2, cy + 100, 1500, 0xc8dcff, f); }
    this.splashes.forEach((s) => (s.t += dt)); this.splashes = this.splashes.filter((s) => s.t < 1.6);
    for (const q of this.water) {
      const g = q.g; g.clear(); if (q.x > cx + VIEW_W || q.x + q.w < cx || q.y > cy + VIEW_H) continue;
      const surf = (x: number) => q.y + 9 + Math.sin(x * 0.03 + t * 1.7) * 2.2 + Math.sin(x * 0.071 - t * 2.3) * 1.3 + this.splashes.reduce((a, s) => { const d = Math.abs(x - s.x), f = s.t * 190; return a + (Math.abs(d - f) < 40 ? Math.cos(((d - f) / 40) * 1.57) * 7 * (1 - s.t / 1.6) : 0); }, 0);
      const top: { x: number; y: number }[] = []; for (let x = q.x; x <= q.x + q.w; x += 12) top.push({ x, y: surf(x) });
      const deep = th.cave ? 0x1c3a86 : 0x12495a, lit = th.cave ? 0xc0d4ff : 0xb8f0e0;
      g.fillStyle(deep, 0.55).fillPoints([...top, { x: q.x + q.w, y: q.y + q.h }, { x: q.x, y: q.y + q.h }] as Phaser.Math.Vector2[], true); g.lineStyle(2.5, lit, 0.8).strokePoints(top as Phaser.Math.Vector2[]);
      for (let i = 0; i < 16; i++) { const y = q.y + 18 + i * 5.4, x = q.x + q.w / 2 + Math.sin(t * 0.9 + i * 2.1) * q.w * 0.34, w = 10 + 26 * Math.abs(Math.sin(t * 1.3 + i * 1.7)); if (y < q.y + q.h - 4) g.lineStyle(1.6, lit, 0.26 - i * 0.012).lineBetween(Math.max(q.x, x - w), y, Math.min(q.x + q.w, x + w), y); }
      this.light.flash(q.x + q.w / 2, q.y + 10, q.w * 0.6, th.cave ? 0x90b0ff : 0x60c8b8, 0.5);
    }
  }
  setWeather(tint: number) { this.sets.forEach((s) => s.list.forEach((p) => p.im.setTint(tint))); }
  destroy() { this.drops.forEach((d) => d.im.destroy()); this.sets.forEach((s) => s.list.forEach((p) => p.im.destroy())); this.fogs.forEach((f) => f.destroy()); this.fg.forEach((f) => f.destroy()); this.water.forEach((w) => w.g.destroy()); for (const q of ['t', 'b']) if (this.scene.textures.exists(`${this.key}_${q}`)) this.scene.textures.remove(`${this.key}_${q}`); }
}
