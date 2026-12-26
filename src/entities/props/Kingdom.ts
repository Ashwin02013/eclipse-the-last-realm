import { DEPTH, TILE } from '../../core/GameConfig';
import { bus } from '../../core/EventBus';
import type { Hit, HitResult, World } from '../../core/World';
import type { Light } from '../../effects/Lighting';
import { audio } from '../../systems/audio/Audio';
import { ride } from '../../systems/physics/Draft';
import { Cell } from '../../systems/physics/Grid';
import type { RoomObject } from '../../systems/world/Rooms';
import { overlap, rnd } from '../../utils/math';
import { Target, type Prop } from './Props';

/** What the machines of one room share. Built new each time the room is entered. */
export class Works { side = 0; quiet = 0; full = 1; flipT = 0; }

/** Valley: stones come down in a wave that runs along the zone. They break on the first thing solid, so any roof is a shelter. */
export class Rockfall implements Prop {
  static readonly CYCLE = 4.6; static readonly WARN = 0.85;
  x: number; y: number; private g; private n: number; private land: number[] = []; private t0: number; private was: number[] = [];
  constructor(private w: World, private o: RoomObject, private dmg: number) {
    this.x = o.x + o.w / 2; this.y = o.y; this.g = w.scene.add.graphics().setDepth(DEPTH.prop + 1); this.n = Math.max(3, Math.round(o.w / 110)); this.t0 = Number(o.props.phase ?? 0) * (Rockfall.CYCLE / 2);
    for (let i = 0; i < this.n; i++) { const x = this.cx(i); let y = o.y; while (y < o.y + o.h && !w.grid.solidPx(x, y + 2)) y += TILE; this.land.push(Math.min(y, o.y + o.h)); this.was.push(0); }
  }
  private cx(i: number) { return this.o.x + ((i + 0.5) / this.n) * this.o.w; }
  step(dt: number) {
    const { g, w } = this, P = w.player.body, C = Rockfall.CYCLE, near = Math.abs(P.x - this.x) < this.o.w / 2 + 700; g.clear(); if (!near) return;
    for (let i = 0; i < this.n; i++) {
      const x = this.cx(i), t = (w.time + this.t0 + C - (i / this.n) * C * 0.72) % C, F = this.land[i], top = this.o.y, fall = Math.sqrt((2 * (F - top)) / 1500), was = this.was[i]; this.was[i] = t; if (Math.abs(x - P.x) > 760) continue;
      if (t < Rockfall.WARN) { const k = t / Rockfall.WARN; g.fillStyle(0xffb070, 0.12 + 0.35 * k).fillEllipse(x, F - 2, 40 + 34 * k, 11); if (Math.random() < 0.25) w.fx.burst('dust', x + rnd(-16, 16), F - rnd(180, 420), 1, 0xc89878); continue; }
      const u = t - Rockfall.WARN; if (u > fall) { if (was && was - Rockfall.WARN <= fall && was > Rockfall.WARN) { w.fx.burst('shard', x, F - 8, 12, 0x8a6a54); w.fx.burst('dust', x, F, 6, 0xc89878); if (Math.abs(x - P.x) < 520) { audio.play('wall', 0.4, 0.75); w.fx.shake(2.5); } } continue; }
      const y = top + 750 * u * u, a = u * 5 + i, r = 25; g.fillStyle(0xffb070, 0.45).fillEllipse(x, F - 2, 74, 12).fillStyle(0x140e0e, 1).fillCircle(x, y - r, r + 3).fillStyle(0x6a5044, 1).fillCircle(x, y - r, r).fillStyle(0xb08a6c, 1).fillEllipse(x - Math.cos(a) * 7, y - r - 8, 24, 14).lineStyle(2.4, 0xff8a40, 0.9).lineBetween(x + Math.cos(a) * 16, y - r + Math.sin(a) * 16, x - Math.cos(a) * 12, y - r - Math.sin(a) * 12);
      if (overlap({ x: x - 21, y: y - 2 * r, w: 42, h: 2 * r }, w.player.hurtRect())) w.player.takeBlow({ dmg: this.dmg, x: x + (P.x >= x ? -6 : 6), knock: 200, parryable: false });
    } void dt;
  }
  destroy() { this.g.destroy(); }
}

/** Caverns: the whole floor of melt breathes. Low long enough to cross, then up to the top of the zone. */
export class Surge implements Prop {
  x: number; y: number; private g; private low: number; private rise: number; private high: number; private t = 0; private said = false; level = 0;
  constructor(private w: World, private o: RoomObject) { this.x = o.x + o.w / 2; this.y = o.y + o.h; this.low = Number(o.props.low ?? 5.5); this.rise = Number(o.props.rise ?? 2); this.high = Number(o.props.high ?? 2.4); this.g = w.scene.add.graphics().setDepth(DEPTH.front); }
  step(dt: number) {
    const { o, g, w } = this, C = this.low + this.rise * 2 + this.high; this.t = (this.t + dt) % C; const t = this.t, k = t < this.low ? 0 : t < this.low + this.rise ? (t - this.low) / this.rise : t < this.low + this.rise + this.high ? 1 : Math.max(0, 1 - (t - this.low - this.rise - this.high) / this.rise), warn = t > this.low - 1.5 && t < this.low, P = w.player.body, near = P.x > o.x - 700 && P.x < o.x + o.w + 700 && P.y > o.y - 700;
    if (warn && !this.said) { this.said = true; if (near) { audio.play('warn', 0.6, 0.6); audio.play('splash', 0.5, 0.4); w.fx.shake(4); } } if (t < 0.1) this.said = false;
    this.level = k * k * (3 - 2 * k); const h = 5 + (o.h - 5) * this.level, top = o.y + o.h - h; g.clear(); if (!near) return;
    const a = Math.max(o.x, P.x - 760), b = Math.min(o.x + o.w, P.x + 760); g.fillStyle(0x7a1c08, 0.94).fillRect(a, top, b - a, h).fillStyle(0xf0501a, 0.85).fillRect(a, top, b - a, Math.min(h, 34)).fillStyle(0xffd070, 1); for (let x = Math.floor(a / 40) * 40; x < b; x += 40) if (x >= o.x && x + 40 <= o.x + o.w) g.fillEllipse(x + 20, top + Math.sin(x * 0.03 + w.time * 3) * 3, 46, warn ? 12 : 8);
    // How high it will come, so a safe stone can be told from an unsafe one.
    g.lineStyle(2, 0xffc070, warn ? 0.7 : 0.22); for (let x = Math.floor(a / 44) * 44; x < b; x += 44) if (x >= o.x) g.lineBetween(x, o.y, Math.min(x + 22, o.x + o.w), o.y);
    w.light.flash(Math.min(b, Math.max(a, P.x)), top, 720, 0xff7030, 0.55 + 0.35 * this.level); if (Math.random() < 0.3) w.fx.burst('ember', rnd(a, b), top, 1, 0xffa040);
    if (P.x > o.x && P.x < o.x + o.w && this.level > 0.05 && P.y > top + 12 && P.y < o.y + o.h + 6) w.player.surged(14);
  }
  destroy() { this.g.destroy(); }
}

/** Roost: a column of hot air. */
export class Draft implements Prop {
  x: number; y: number; private g; private L: Light; private hum = 0;
  constructor(private w: World, private o: RoomObject, private tint: number) { this.x = o.x + o.w / 2; this.y = o.y + o.h; this.g = w.scene.add.graphics().setDepth(DEPTH.glow); this.L = w.light.add({ x: this.x, y: o.y + o.h - 120, r: 420, color: tint, a: 0.7 }); }
  step(dt: number) {
    const { o, g, w } = this, P = w.player, b = P.body; g.clear(); if (Math.abs(b.x - this.x) > 900) return; const t = w.time;
    g.fillStyle(this.tint, 0.1).fillRect(o.x, o.y, o.w, o.h).fillStyle(0xffe8c0, 0.08).fillRect(o.x + o.w * 0.2, o.y, o.w * 0.6, o.h); for (let i = 0; i < 14; i++) { const u = (t * 0.55 + i / 14) % 1, x = o.x + o.w * (0.5 + 0.4 * Math.sin(i * 2.4 + t)), y = o.y + o.h * (1 - u), L = 60 + (i % 3) * 26; g.lineStyle(4, 0xfff0d0, 0.7 * Math.sin(u * Math.PI)).lineBetween(x, y, x + Math.sin(t * 2 + i) * 6, y - L); }
    g.fillStyle(this.tint, 0.75).fillTriangle(this.x - 15, o.y + o.h - 14, this.x + 15, o.y + o.h - 14, this.x, o.y + o.h - 38 - 6 * Math.sin(t * 5)); if (Math.random() < 0.35) w.fx.burst('ember', o.x + rnd(0, o.w), o.y + o.h - rnd(0, o.h * 0.7), 1, this.tint);
    this.hum -= dt; if (P.alive && !P.frozen && ride(P.motor, o, w.input.y > 0.5, dt)) { b.ride = null; if (Math.abs(w.input.x) < 0.2) b.vx = (this.x - b.x) * 4; if (this.hum <= 0) { this.hum = 0.55; audio.play('dash', 0.3, 0.7); } }
  }
  destroy() { this.g.destroy(); this.w.light.remove(this.L); }
}

const SIDE = [0xff6a50, 0x58c8ff];
/** Fortress: every red grille stands while every blue one is open, and the other way round. */
export class Grille implements Prop {
  x: number; y: number; readonly col: number; private g; private k: number; private shut = false;
  constructor(private w: World, private o: RoomObject, private works: Works) { this.x = o.x + o.w / 2; this.y = o.y + o.h; this.col = Number(o.props.col); this.g = w.scene.add.graphics().setDepth(DEPTH.prop + 1); this.k = this.col === works.side ? 1 : 0; this.fill(this.k === 1); }
  get closed() { return this.shut; }
  private fill(s: boolean) { this.shut = s; const { x, y, w, h } = this.o; for (let j = y / TILE; j < (y + h) / TILE; j++) for (let i = x / TILE; i < (x + w) / TILE; i++) this.w.grid.set(i, j, s ? Cell.Solid : Cell.Empty); }
  step(dt: number) {
    const want = this.col === this.works.side, { x, y, w, h } = this.o, b = this.w.player.body, inside = Math.abs(b.x - this.x) < w / 2 + 16 && b.y > y && b.y - 80 < y + h; if (want && !this.shut && !inside) this.fill(true); if (!want && this.shut) this.fill(false);
    this.k += ((want ? 1 : 0) - this.k) * Math.min(1, dt * 11); const g = this.g, c = SIDE[this.col], H = h * this.k; g.clear().fillStyle(0x0c0c14, 1).fillRect(x - 10, y - 8, w + 20, 14).fillStyle(c, 0.9).fillRect(x - 6, y - 4, w + 12, 4).fillStyle(0x0c0c14, 0.85).fillRect(x - 8, y + h - 4, w + 16, 6).fillStyle(c, 0.5).fillRect(x - 6, y + h - 3, w + 12, 2);
    if (H > 3) { for (const q of [0.12, 0.5, 0.88]) g.lineStyle(9, 0x0e0e18, 1).lineBetween(x + w * q, y, x + w * q, y + H).lineStyle(3.4, c, 0.95).lineBetween(x + w * q - 1, y, x + w * q - 1, y + H); for (let q = 40; q < H; q += 62) g.lineStyle(7, 0x0e0e18, 1).lineBetween(x - 4, y + q, x + w + 4, y + q).lineStyle(2, c, 0.7).lineBetween(x - 4, y + q - 1, x + w + 4, y + q - 1); }
    this.w.light.flash(this.x, y + h * 0.5, 230, c, 0.25 + 0.35 * this.k);
  }
  destroy() { this.g.destroy(); }
}
/** The lever that swaps them. Its lamp shows which colour is standing now. */
export class Flip extends Target {
  readonly solidTarget = true; private g; private k = 0; constructor(w: World, x: number, y: number, private works: Works) { super(w, x, y, 54, 76); this.g = w.scene.add.graphics().setDepth(DEPTH.prop); }
  takeHit(h: Hit): HitResult { if (this.works.flipT > 0) return 'immune'; this.works.flipT = 0.5; this.works.side ^= 1; const { fx } = this.w; audio.play('gate', 0.9, 1.15); audio.play('parry', 0.5, 0.7); fx.shake(6); fx.burst('spark', h.x, h.y, 12, SIDE[this.works.side ^ 1]); fx.ring(this.body.x, this.body.y - 40, 300, SIDE[this.works.side ^ 1], 600); fx.number(this.body.x, this.body.y - 112, this.works.side ? 'Red opens' : 'Blue opens', this.works.side ? '#ff9a80' : '#90dcff', true); return 'hit'; }
  step(dt: number) { this.k += ((this.works.side ? 1 : -1) - this.k) * Math.min(1, dt * 12); }
  render() { const { x, y } = this.body, a = this.k * 0.62, tx = x + Math.sin(a) * 52, ty = y - 16 - Math.cos(a) * 52, open = SIDE[this.works.side ^ 1]; this.g.clear().fillStyle(0x12121c, 1).fillRoundedRect(x - 30, y - 22, 60, 24, 7).fillStyle(0x4c4e62, 1).fillRoundedRect(x - 26, y - 19, 52, 9, 4).fillStyle(SIDE[1], 0.9).fillCircle(x - 17, y - 5, 4).fillStyle(SIDE[0], 0.9).fillCircle(x + 17, y - 5, 4).lineStyle(11, 0x12121c, 1).lineBetween(x, y - 16, tx, ty).lineStyle(5, 0xb0b4c8, 1).lineBetween(x, y - 16, tx, ty).fillStyle(0x12121c, 1).fillCircle(tx, ty, 13).fillStyle(open, 1).fillCircle(tx, ty, 9).fillStyle(0xffffff, 0.7).fillCircle(tx - 3, ty - 3, 3); this.w.light.flash(tx, ty, 260, open, 0.8); }
  destroy() { this.g.destroy(); }
}

/** Throne: a wall of fire that nothing walks through, not even a roll. */
export class Curtain implements Prop {
  x: number; y: number; private g; private k = 1; private snd = 0; constructor(private w: World, private o: RoomObject, private works: Works, private dmg: number) { this.x = o.x + o.w / 2; this.y = o.y + o.h; this.g = w.scene.add.graphics().setDepth(DEPTH.prop + 1); }
  get closed() { return this.works.quiet <= 0; }
  step(dt: number) {
    const { o, g, w, works } = this, b = w.player.body, on = works.quiet <= 0, warn = works.quiet > 0 && works.quiet < 1.4; this.k += ((on ? 1 : warn ? 0.16 + 0.14 * Math.sin(w.time * 40) : 0.04) - this.k) * Math.min(1, dt * 9); g.clear(); if (Math.abs(b.x - this.x) > 900) return; const F = o.y + o.h, t = w.time;
    g.fillStyle(0x140a0a, 1).fillRect(o.x - 6, F - 5, o.w + 12, 7).fillStyle(0xff8030, 0.9).fillRect(o.x - 2, F - 4, o.w + 4, 2.5);
    for (let i = 0; i < 7; i++) { const x = o.x + ((i + 0.5) / 7) * o.w, H = (o.h + 10) * this.k * (0.88 + 0.12 * Math.sin(t * 17 + i * 2.1)), s = Math.sin(t * 11 + i * 1.7) * 9; g.fillStyle(0xf0481a, 0.6).fillTriangle(x - 19, F, x + 19, F, x + s, F - H).fillStyle(0xffb040, 0.62).fillTriangle(x - 11, F, x + 11, F, x + s * 0.7, F - H * 0.82).fillStyle(0xfff4c8, 0.7).fillTriangle(x - 5, F, x + 5, F, x + s * 0.4, F - H * 0.55); }
    if (on) { g.fillStyle(0xff7028, 0.2).fillRect(o.x - 4, o.y, o.w + 8, o.h); if (Math.random() < 0.5) w.fx.burst('ember', o.x + rnd(0, o.w), F - rnd(0, o.h), 1, 0xffa040); } w.light.flash(this.x, F - o.h * 0.4, 420 * Math.max(0.35, this.k), 0xff8038, 0.9);
    this.snd -= dt; if (on && Math.abs(b.x - this.x) < o.w / 2 + 13 && b.y > o.y && b.y - 80 < F) { const s = b.x >= this.x ? 1 : -1; w.player.motor.cancelDodge(); w.player.takeBlow({ dmg: this.dmg, x: this.x, knock: 380, parryable: false }); b.x = this.x + s * (o.w / 2 + 15); b.vx = s * 380; if (this.snd <= 0) { this.snd = 0.5; audio.play('flameHit', 0.7); } }
  }
  destroy() { this.g.destroy(); }
}
/** Struck, it holds every fire in the room down for a few breaths. */
export class Gong extends Target {
  readonly solidTarget = true; private g; private sw = 0; private t = 0; constructor(w: World, x: number, y: number, private works: Works, private time: number) { super(w, x, y, 66, 96); this.g = w.scene.add.graphics().setDepth(DEPTH.prop); }
  takeHit(h: Hit): HitResult { if (this.sw > 0.8) return 'immune'; this.sw = 1; this.works.quiet = this.works.full = this.time; const { fx } = this.w; audio.play('bell', 0.9, 0.7); audio.play('hush', 0.6, 1.2); fx.ring(this.body.x, this.body.y - 58, 520, 0xffd890, 900); fx.shake(5); fx.burst('spark', h.x, h.y, 14, 0xffe0a0); bus.emit('toast', { text: 'The fires hold their breath', sub: 'Cross before they come back' }); return 'hit'; }
  step(dt: number) { this.t += dt; this.sw = Math.max(0, this.sw - dt * 0.8); }
  render() { const { x, y } = this.body, a = Math.sin(this.t * 13) * 0.16 * this.sw, cx = x + Math.sin(a) * 40, cy = y - 56, u = Math.max(0, this.works.quiet / this.works.full); this.g.clear().fillStyle(0x181420, 1).fillRect(x - 38, y - 106, 7, 106).fillRect(x + 31, y - 106, 7, 106).fillRoundedRect(x - 46, y - 112, 92, 11, 4).lineStyle(2, 0x6a5a50, 1).lineBetween(x - 14, y - 101, cx - 12, cy - 28).lineBetween(x + 14, y - 101, cx + 12, cy - 28).fillStyle(0x3a2412, 1).fillCircle(cx, cy, 33).fillStyle(0xc88a3c, 1).fillCircle(cx, cy, 30).fillStyle(0xe8b860, 1).fillCircle(cx - 3, cy - 4, 20).fillStyle(0xa8682a, 1).fillCircle(cx, cy, 9); if (u > 0) { this.g.lineStyle(5, 0xa0e8ff, 0.95).beginPath(); this.g.arc(cx, cy, 39, -1.571, -1.571 + u * 6.283); this.g.strokePath(); } this.w.light.flash(cx, cy, 260, 0xffc070, u > 0 ? 0.5 : 0.85); }
  destroy() { this.g.destroy(); }
}
/** Runs what the room shares. Kept as a prop so it steps once a frame. */
export class Engine implements Prop { x = 0; y = -9999; private tick = 0; constructor(private works: Works) {} step(dt: number) { const s = this.works; s.flipT -= dt; if (s.quiet > 0) { s.quiet -= dt; this.tick -= dt; if (this.tick <= 0) { this.tick = s.quiet < 1.6 ? 0.2 : 0.55; audio.play('tick', 0.5, s.quiet < 1.6 ? 1.3 : 1); } } } destroy() { /* nothing to put away */ } }
