import { TILE } from '../../core/GameConfig';
import { run } from '../../core/RunState';
import { Cell } from '../physics/Grid';
import type { RoomDef, RoomObject } from '../world/Rooms';

/** A leap is counted in these: a full one carries six blocks up, or fewer up and more across. */
const FULL = 19, UP = 3, L = FULL + 1, FAR = 65535;

/** Steps to one place from everywhere in a room, over ground the hero can really cross: ledges, leaps, lifts, water, vents and paired doors. */
export class Steps {
  private open: Uint8Array; private rest: Uint8Array; private d: Uint16Array; private link = new Map<number, number>(); readonly w: number; readonly h: number;
  constructor(room: RoomDef, cells: Uint8Array, target: RoomObject) {
    const w = (this.w = room.w), h = (this.h = room.h), can = run.data.abilities, at = (x: number, y: number) => (x < 0 || x >= w || y >= h ? Cell.Solid : y < 0 ? Cell.Empty : (cells[y * w + x] as Cell));
    this.open = new Uint8Array(w * h); this.rest = new Uint8Array(w * h); this.d = new Uint16Array(w * h * L).fill(FAR); const { open, rest, d } = this, mark = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < w && y < h && open[y * w + x]) rest[y * w + x] = 1; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = at(x, y); if (c === Cell.Solid || at(x, y - 1) === Cell.Solid) continue; const i = y * w + x, under = at(x, y + 1); open[i] = 1; if (c === Cell.Water || (c !== Cell.Thorns && (under === Cell.Solid || under === Cell.OneWay)) || (can.wall && (at(x - 1, y) === Cell.Solid || at(x + 1, y) === Cell.Solid))) rest[i] = 1; }
    for (const o of room.objects) {
      const x = Math.floor(o.x / TILE), y = Math.floor(o.y / TILE), n = Math.max(1, Math.round(o.w / TILE));
      if (o.type === 'crumble' || o.type === 'veil') for (let i = 0; i < n; i++) mark(x + i, y - 1);
      if (o.type === 'lift') { const dx = Number(o.props.dx), dy = Number(o.props.dy), s = Math.max(Math.abs(dx), Math.abs(dy), 1); for (let k = 0; k <= s; k++) for (let i = 0; i < n; i++) mark(x + i + Math.round((dx * k) / s), y - 1 + Math.round((dy * k) / s)); }
      if (o.type === 'draft') for (let k = 0; k <= Math.round(o.h / TILE); k++) for (let i = 0; i < n; i++) mark(x + i, y - 1 + k);
      if (o.type === 'vent' || o.type === 'cap') for (let k = 0; k < 8; k++) for (let i = -1; i < 1; i++) mark(Math.floor(o.x / TILE + 0.5) + i, y - 1 - k);
      if (o.type === 'portal') { const id = Number(o.props.id), to = room.objects.find((q) => q.type === 'portal' && Number(q.props.id) === (id % 2 ? id + 1 : id - 1)); if (to) this.link.set((y - 1) * w + x, (Math.floor(to.y / TILE) - 1) * w + Math.floor(to.x / TILE)); }
    }
    // Outward from the target, every step taken backwards.
    let q: number[] = []; const put = (i: number, f: number, v: number) => { const s = i * L + f; if (d[s] > v) { d[s] = v; q.push(s); } }, any = (i: number, v: number) => { if (rest[i]) put(i, FULL, v); else for (let f = 0; f <= FULL; f++) put(i, f, v); };
    const x0 = Math.floor(target.x / TILE) - (target.w ? 0 : 1), x1 = target.w ? Math.ceil((target.x + target.w) / TILE) - 1 : x0 + 2, y1 = Math.max(0, Math.ceil((target.y + target.h) / TILE) - 1), y0 = target.h ? Math.max(0, Math.floor(target.y / TILE)) : y1 - 3;
    for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) if (open[y * w + x]) any(y * w + x, 0);
    for (let v = 1; q.length; v++) {
      const now = q; q = [];
      for (const s of now) {
        const i = Math.floor(s / L), f = s % L, x = i % w, safe = rest[i] === 1, from = (j: number, cost: number) => { if (!open[j]) return; if (rest[j]) { if (safe || f === FULL - cost) put(j, FULL, v); } else if (safe) for (let g = cost; g <= FULL; g++) put(j, g, v); else if (f + cost <= FULL) put(j, f + cost, v); };
        if (x > 0) from(i - 1, 1); if (x < w - 1) from(i + 1, 1); if (i >= w) from(i - w, 0); if (i + w < w * h) from(i + w, UP);
        if (safe) for (const [a, b] of this.link) if (b === i && rest[a]) put(a, FULL, v);
      }
    }
  }
  private cell(px: number, py: number) { const x = Math.floor(px / TILE), y = Math.floor((py - 3) / TILE); return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; }
  /** The state someone standing here is in. The edge of a ledge counts as the ledge. */
  private stand(px: number, py: number) { for (const o of [0, -18, 18]) { const i = this.cell(px + o, py); if (i >= 0 && this.rest[i]) return i * L + FULL; } return -1; }
  /** Steps left from here, or null when there is no way. */
  left(px: number, py: number): number | null { const s = this.stand(px, py); return s < 0 || this.d[s] === FAR ? null : this.d[s]; }
  /** Which way the road runs from here, looking a few steps ahead. */
  way(px: number, py: number): number | null {
    let s = this.stand(px, py); if (s < 0 || this.d[s] === FAR) return null; const { w, h, d, open, rest } = this; let i = Math.floor(s / L);
    for (let n = 0; n < 7 && d[s] > 0; n++) {
      let next = -1; const f = s % L, x = i % w, go = (j: number, cost: number) => { if (next >= 0 || !open[j] || f < cost) return; const t = j * L + (rest[j] ? FULL : f - cost); if (d[t] < d[s]) next = t; };
      if (x > 0) go(i - 1, 1); if (x < w - 1) go(i + 1, 1); if (i + w < w * h) go(i + w, 0); if (i >= w) go(i - w, UP); if (next < 0) break; s = next; i = Math.floor(s / L);
    }
    const dx = (i % w) * TILE + TILE / 2 - px, dy = Math.floor(i / w) * TILE + TILE - py; return Math.hypot(dx, dy) < 20 ? null : Math.atan2(dy, dx);
  }
}
