import { TILE } from '../../core/GameConfig';
import type { Rect } from '../../utils/math';
import { Cell, type Grid } from './Grid';

const EPS = 0.01;

/** Axis-aligned mover against the tile grid. x is the centre, y is the feet. */
export class Body {
  vx = 0; vy = 0;
  grounded = false; hitWall: -1 | 0 | 1 = 0; hitCeil = false; onOneWay = false;
  dropping = false;
  constructor(public x: number, public y: number, public w: number, public h: number) {}

  rect(pad = 0): Rect { return { x: this.x - this.w / 2 - pad, y: this.y - this.h - pad, w: this.w + pad * 2, h: this.h + pad * 2 }; }
  get cy() { return this.y - this.h / 2; }

  private columnSolid(grid: Grid, px: number): boolean {
    const cx = Math.floor(px / TILE);
    const top = Math.floor((this.y - this.h + EPS) / TILE), bot = Math.floor((this.y - EPS) / TILE);
    for (let cy = top; cy <= bot; cy++) if (grid.at(cx, cy) === Cell.Solid) return true;
    return false;
  }
  touching(grid: Grid, dir: number): boolean { return this.columnSolid(grid, this.x + dir * (this.w / 2 + 2)); }

  move(grid: Grid, dt: number): void {
    const half = this.w / 2;
    this.hitWall = 0; this.hitCeil = false;
    const dx = this.vx * dt;
    if (dx !== 0) {
      this.x += dx;
      const dir = dx > 0 ? 1 : -1;
      const edge = this.x + dir * (half - EPS);
      if (this.columnSolid(grid, edge)) {
        const cx = Math.floor(edge / TILE);
        this.x = dir > 0 ? cx * TILE - half : (cx + 1) * TILE + half;
        this.hitWall = dir; this.vx = 0;
      }
    }
    const prev = this.y;
    this.y += this.vy * dt;
    const l = Math.floor((this.x - half + EPS) / TILE), r = Math.floor((this.x + half - EPS) / TILE);
    this.grounded = false; this.onOneWay = false;
    if (this.vy >= 0) {
      const cy = Math.floor((this.y + EPS) / TILE);
      const top = cy * TILE;
      let solid = false, oneWay = false;
      for (let cx = l; cx <= r; cx++) {
        const c = grid.at(cx, cy);
        if (c === Cell.Solid) solid = true;
        else if (c === Cell.OneWay && !this.dropping && prev <= top + 1) oneWay = true;
      }
      if (solid || oneWay) { this.y = top; this.vy = 0; this.grounded = true; this.onOneWay = !solid; }
    } else {
      const cy = Math.floor((this.y - this.h) / TILE);
      for (let cx = l; cx <= r; cx++) if (grid.at(cx, cy) === Cell.Solid) {
        this.y = (cy + 1) * TILE + this.h; this.vy = 0; this.hitCeil = true; break;
      }
    }
  }
  /** Is there floor just ahead? Stops walkers from stepping off ledges. */
  floorAhead(grid: Grid, dir: number, dist = 12): boolean {
    const c = grid.atPx(this.x + dir * (this.w / 2 + dist), this.y + 6);
    return c === Cell.Solid || c === Cell.OneWay;
  }
}
