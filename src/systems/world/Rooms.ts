import { TILE } from '../../core/GameConfig';
import { Grid } from '../physics/Grid';
import { CHAPTER_MAPS } from '../../worlds/chapters';
import glade from '../../worlds/chapter1/glade.json';
import rootway from '../../worlds/chapter1/rootway.json';
import burrow from '../../worlds/chapter1/burrow.json';
import canopy from '../../worlds/chapter1/canopy.json';
import clearing from '../../worlds/chapter1/clearing.json';
import moonwell from '../../worlds/chapter1/moonwell.json';
import lane from '../../worlds/chapter1/lane.json';
import square from '../../worlds/chapter1/square.json';
import cellars from '../../worlds/chapter1/cellars.json';
import roofs from '../../worlds/chapter1/roofs.json';
import chapel from '../../worlds/chapter1/chapel.json';
import throat from '../../worlds/chapter1/throat.json';
import gallery from '../../worlds/chapter1/gallery.json';
import nest from '../../worlds/chapter1/nest.json';
import maw from '../../worlds/chapter1/maw.json';
import court from '../../worlds/chapter1/court.json';
import atrium from '../../worlds/chapter1/atrium.json';
import archive from '../../worlds/chapter1/archive.json';
import cistern from '../../worlds/chapter1/cistern.json';
import sanctum from '../../worlds/chapter1/sanctum.json';
import causeway from '../../worlds/chapter1/causeway.json';
import threshold from '../../worlds/chapter1/threshold.json';
import spire from '../../worlds/chapter1/spire.json';
import gatehouse from '../../worlds/chapter1/gatehouse.json';

interface TiledProp { name: string; value: string | number | boolean }
interface TiledObject { type: string; x: number; y: number; width: number; height: number; properties?: TiledProp[] }
interface TiledLayer { type: string; data?: number[]; objects?: TiledObject[] }
interface TiledMap { width: number; height: number; properties: TiledProp[]; layers: TiledLayer[] }

export interface RoomObject { type: string; x: number; y: number; w: number; h: number; props: Record<string, string | number | boolean> }
export interface RoomDef {
  id: string; title: string; region: string; theme: string; music: string; mapX: number; mapY: number;
  w: number; h: number; cells: Uint8Array; objects: RoomObject[];
}
const props = (l?: TiledProp[]) => Object.fromEntries((l ?? []).map((p) => [p.name, p.value]));

/** Reads a Tiled JSON export: one tile layer for collision, one object layer for everything placed. */
export function parseTiled(m: TiledMap): RoomDef {
  const p = props(m.properties);
  const tiles = m.layers.find((l) => l.type === 'tilelayer')!, objs = m.layers.find((l) => l.type === 'objectgroup')!;
  return {
    id: String(p.id), title: String(p.title), region: String(p.region ?? 'Whispering Woods'), theme: String(p.theme), music: String(p.music), mapX: Number(p.mapX), mapY: Number(p.mapY),
    w: m.width, h: m.height, cells: Uint8Array.from(tiles.data!),
    objects: objs.objects!.map((o) => ({ type: o.type, x: o.x, y: o.y, w: o.width, h: o.height, props: props(o.properties) })),
  };
}
export const ROOMS: Record<string, RoomDef> = Object.fromEntries(
  [glade, rootway, burrow, canopy, clearing, moonwell, lane, square, cellars, roofs, chapel, throat, gallery, nest, maw, court, atrium, archive, cistern, sanctum, causeway, threshold, spire, gatehouse, ...CHAPTER_MAPS].map((m) => parseTiled(m as unknown as TiledMap)).map((r) => [r.id, r]),
);
export const makeGrid = (r: RoomDef) => new Grid(r.w, r.h, r.cells.slice());

export function exitSpawn(r: RoomDef, exitId: string): { x: number; y: number; dir: 1 | -1 } {
  const e = r.objects.find((o) => o.type === 'exit' && o.props.id === exitId)!;
  if (e.props.sx) return { x: (Number(e.props.sx) + 0.5) * TILE, y: Number(e.props.sy) * TILE, dir: 1 };
  const dir = e.x < (r.w * TILE) / 2 ? 1 : -1;
  return { x: e.x + (dir > 0 ? e.w + 40 : -40), y: e.y + e.h, dir };
}
