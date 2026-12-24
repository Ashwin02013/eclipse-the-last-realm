import { run } from '../../core/RunState';
import { ENV } from '../../data/realm';
import { ROOMS } from './Rooms';

/** Every area in story order. Five make a chapter. */
export const AREAS = [...new Set(Object.values(ROOMS).map((r) => r.region))];
export const envId = (room: string) => room.replace(/_[a-f]$/, '');
export const envOf = (room: string) => ENV[envId(room)];
export const areaNo = (region: string) => AREAS.indexOf(region) + 1;
export const chapterNo = (region: string) => Math.floor(AREAS.indexOf(region) / 5) + 1;
export interface Progress { rooms: number; allRooms: number; finds: number; allFinds: number }
/** How much of an area has been seen and gathered. */
export function progress(region: string): Progress {
  const rs = Object.values(ROOMS).filter((r) => r.region === region), f = rs.flatMap((r) => r.objects.filter((o) => ['chest', 'cache', 'mote'].includes(o.type)));
  return { rooms: rs.filter((r) => run.has(`seen_${r.id}`) || run.data.explored[r.id]).length, allRooms: rs.length, finds: f.filter((o) => run.has(String(o.props.id))).length, allFinds: f.length };
}
/** What a door in this room is still waiting for. */
export function needs(gate: string): string[] {
  const out: string[] = []; for (const r of Object.values(ROOMS)) for (const o of r.objects) if (o.props.opens === gate && !o.props.time) out.push(String(o.props.id)); return out;
}
