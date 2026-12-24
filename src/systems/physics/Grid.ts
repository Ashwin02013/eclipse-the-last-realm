import { TILE } from '../../core/GameConfig';

export const enum Cell { Empty = 0, Solid = 1, OneWay = 2, Thorns = 3, Water = 4 }

/** Something that carries whoever stands on it. `x` and `y` are the middle of its top edge. */
export interface Mover { x: number; y: number; w: number; py: number }
export class Grid {
  readonly movers: Mover[] = [];
  /** Solid cells a shadowstep may pass through. */
  readonly phase = new Set<number>();
  constructor(readonly w: number, readonly h: number, readonly cells: Uint8Array) {}
  /** Outside the map: sides and floor are walls. The sky is open for a few tiles, then closed so nobody climbs out. */
  at(cx: number, cy: number): Cell {
    if (cy < -3) return Cell.Solid;
    if (cx < 0 || cx >= this.w || cy >= this.h) return Cell.Solid;
    if (cy < 0) return this.cells[cx] === Cell.Solid ? Cell.Solid : Cell.Empty;
    return this.cells[cy * this.w + cx];
  }
  set(cx: number, cy: number, v: Cell) { this.cells[cy * this.w + cx] = v; }
  atPx(x: number, y: number): Cell { return this.at(Math.floor(x / TILE), Math.floor(y / TILE)); }
  solidPx(x: number, y: number) { return this.atPx(x, y) === Cell.Solid; }
  /** Can something at a see b with no solid cell between them? */
  clear(ax: number, ay: number, bx: number, by: number): boolean {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 20);
    for (let i = 1; i < n; i++) if (this.solidPx(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return false;
    return true;
  }
}
