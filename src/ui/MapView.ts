import { run } from '../core/RunState';
import { bossFlag, ENVS, glyphs } from '../data/realm';
import { Cell } from '../systems/physics/Grid';
import { ROOMS, type RoomDef } from '../systems/world/Rooms';

/** The map reveals itself in blocks as you move; unexplored ground is never drawn. */
export const FOG = 6;
export const fogKey = (cx: number, cy: number) => `${Math.floor(cx / FOG)},${Math.floor(cy / FOG)}`;

export function objective(): { room: string; type: string; id: string } | null {
  // A room with its own puzzle comes first while you stand in it.
  const R = ROOMS[run.data.room]; if (R && !run.has(`${R.id}_door`)) { const o = R.objects.filter((q) => q.props.main && q.props.opens === `${R.id}_door` && !run.has(String(q.props.id))).sort((a, b) => Number(a.props.main) - Number(b.props.main))[0]; if (o) return { room: R.id, type: o.type, id: String(o.props.id) }; }
  if (run.has('boss_guardian')) {
    const chain: [string, string, string, string][] = [['crystal_gallery', 'gallery', 'glyph', 'crystal_gallery'], ['crystal_nest', 'nest', 'glyph', 'crystal_nest'], ['boss_devourer', 'maw', 'devourer', ''], ['seal_archive', 'archive', 'glyph', 'seal_archive'], ['seal_cistern', 'cistern', 'glyph', 'seal_cistern'], ['boss_sentinel', 'sanctum', 'sentinel', ''], ['sigil_causeway', 'causeway', 'glyph', 'sigil_causeway'], ['sigil_spire', 'spire', 'glyph', 'sigil_spire'], ['boss_warden', 'gatehouse', 'warden', ''], ...ENVS.flatMap((e): [string, string, string, string][] => { const [a, b] = glyphs(e.id); return [[a, `${e.id}_a`, 'glyph', a], [b, `${e.id}_c`, 'glyph', b], [bossFlag(e.id), `${e.id}_d`, 'keeper', '']]; })];
    const n = chain.find(([f]) => !run.has(f)); return n ? { room: n[1], type: n[2], id: n[3] } : null;
  }
  if (run.has('boss_stag')) {
    if (!run.has('chest_vessel') && !run.data.explored.lane) return { room: 'glade', type: 'exit', id: 'cliff' };
    for (const [room, id] of [['lane', 'lantern_lane'], ['cellars', 'lantern_cellars'], ['roofs', 'lantern_roofs']]) if (!run.has(id)) return { room, type: 'lantern', id };
    return { room: 'chapel', type: 'guardian', id: '' };
  }
  if (!run.data.abilities.flame) return { room: 'glade', type: 'ember', id: 'ember' }; if (!run.has('brazier_burrow')) return { room: 'burrow', type: 'brazier', id: 'brazier_burrow' }; if (!run.has('brazier_canopy')) return { room: 'canopy', type: 'brazier', id: 'brazier_canopy' }; return { room: 'clearing', type: 'stag', id: '' };
}
/** Small key in the corner: every region visited, in order, with this one lit. */
function overview(g: CanvasRenderingContext2D, w: number, ids: string[], here: string) {
  const names = [...new Set(Object.values(ROOMS).map((r) => r.region))].filter((n) => ids.some((i) => ROOMS[i].region === n)); if (names.length < 2) return; g.font = '26px "Alegreya Sans"'; g.textAlign = 'right';
  names.forEach((n, i) => { const y = 34 + i * 38, on = n === here; g.fillStyle = on ? '#fff0d8' : '#8a96a0'; g.fillText(n, w - 40, y); g.fillStyle = on ? '#ffb45c' : '#4a5a66'; g.beginPath(); g.arc(w - 18, y - 8, on ? 9 : 6, 0, 7); g.fill(); if (i) { g.strokeStyle = '#4a5a66'; g.lineWidth = 2; g.beginPath(); g.moveTo(w - 18, y - 36); g.lineTo(w - 18, y - 17); g.stroke(); } });
}
const find = (goal: NonNullable<ReturnType<typeof objective>>) => ROOMS[goal.room].objects.find((q) => q.type === goal.type && (!goal.id || q.props.id === goal.id));
/** First door on the shortest way from one room to another. */
export function doorTo(from: string, to: string) {
  const seen = new Set([from]); let q = ROOMS[from].objects.filter((o) => o.type === 'exit').map((o) => [String(o.props.to), o] as const);
  while (q.length) { const next: typeof q = []; for (const [id, first] of q) { if (id === to) return first; if (seen.has(id) || !ROOMS[id]) continue; seen.add(id); for (const o of ROOMS[id].objects) if (o.type === 'exit') next.push([String(o.props.to), first] as const); } q = next; } return null;
}
/** Draws the map. Returns where the next goal was marked, in canvas pixels. */
export function drawMap(c: HTMLCanvasElement): { x: number; y: number } | null {
  const g = c.getContext('2d')!, d = run.data; g.clearRect(0, 0, c.width, c.height); const region = ROOMS[d.room].region, all = Object.entries(d.explored).filter(([id, v]) => v.length && ROOMS[id]), seen = all.filter(([id]) => ROOMS[id].region === region); if (!seen.length) return null; const goal = objective();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [id, v] of seen) { const r = ROOMS[id]; for (const k of v) { const [a, b] = k.split(',').map(Number); x0 = Math.min(x0, r.mapX + a * FOG); y0 = Math.min(y0, r.mapY + b * FOG); x1 = Math.max(x1, r.mapX + (a + 1) * FOG); y1 = Math.max(y1, r.mapY + (b + 1) * FOG); } }
  // The goal always fits on the page, even before that ground has been seen: the thing itself, else a known way in, else the first door on the road.
  const aim = ((): [RoomDef, number, number] | null => {
    if (!goal) return null; const mid = (r: RoomDef, o: RoomDef['objects'][number]): [RoomDef, number, number] => [r, (o.x + o.w / 2) / 48, (o.y + o.h / 2) / 48 - (o.h ? 0 : 1)];
    if (ROOMS[goal.room].region === region && d.explored[goal.room]?.length) { const o = find(goal); if (o) return mid(ROOMS[goal.room], o); }
    for (const [id] of seen) for (const e of ROOMS[id].objects) if (e.type === 'exit' && e.props.to === goal.room && d.explored[id].includes(fogKey(Math.min(e.x / 48, ROOMS[id].w - 1), e.y / 48 + 1))) return mid(ROOMS[id], e);
    const o = doorTo(d.room, goal.room); return o ? mid(ROOMS[d.room], o) : null;
  })();
  if (aim) { const gx = aim[0].mapX + aim[1], gy = aim[0].mapY + aim[2]; x0 = Math.min(x0, gx - 3); x1 = Math.max(x1, gx + 3); y0 = Math.min(y0, gy - 4); y1 = Math.max(y1, gy + 2); }
  const S = Math.min(16, (c.width - 160) / (x1 - x0), (c.height - 190) / (y1 - y0)), ox = (c.width - (x1 - x0) * S) / 2 - x0 * S, oy = (c.height - 70 - (y1 - y0) * S) / 2 - y0 * S; const X = (r: RoomDef, x: number) => ox + (r.mapX + x) * S, Y = (r: RoomDef, y: number) => oy + (r.mapY + y) * S;
  overview(g, c.width, all.map(([id]) => id), region);
  for (const [id, v] of seen) {
    const r = ROOMS[id], set = new Set(v), vis = (x: number, y: number) => set.has(fogKey(x, y)), at = (x: number, y: number) => (x < 0 || x >= r.w || y >= r.h ? 1 : y < 0 ? 0 : r.cells[y * r.w + x]); const here = id === d.room;
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { if (!vis(x, y)) continue; const q = at(x, y); if (q !== Cell.Solid) { g.fillStyle = here ? '#2f4f5c' : '#1f3542'; g.fillRect(X(r, x), Y(r, y), S + 0.7, S + 0.7); if (q === Cell.OneWay) { g.fillStyle = '#7f9a98'; g.fillRect(X(r, x), Y(r, y), S + 0.7, Math.max(2, S * 0.28)); } if (q === Cell.Water) { g.fillStyle = '#4a94b0'; g.fillRect(X(r, x), Y(r, y), S + 0.7, S + 0.7); } if (q === Cell.Thorns) { g.fillStyle = '#a44a92'; g.fillRect(X(r, x), Y(r, y) + S * 0.5, S + 0.7, S * 0.5); } } }
    g.strokeStyle = here ? '#f0d8b0' : '#8a9aa4'; g.lineWidth = 2.4; g.beginPath(); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { if (!vis(x, y) || at(x, y) === Cell.Solid) continue; const a = X(r, x), b = Y(r, y); if (at(x, y - 1) === 1) { g.moveTo(a, b); g.lineTo(a + S, b); } if (at(x, y + 1) === 1) { g.moveTo(a, b + S); g.lineTo(a + S, b + S); } if (at(x - 1, y) === 1 && x > 0) { g.moveTo(a, b); g.lineTo(a, b + S); } if (at(x + 1, y) === 1 && x < r.w - 1) { g.moveTo(a + S, b); g.lineTo(a + S, b + S); } } g.stroke();
    const ks = v.map((k) => k.split(',').map(Number)), top = Math.min(...ks.map((k) => k[1])) * FOG, mid = ((Math.min(...ks.map((k) => k[0])) + Math.max(...ks.map((k) => k[0])) + 1) / 2) * FOG; g.font = '30px Marcellus'; g.textAlign = 'center'; g.fillStyle = here ? '#fff0d8' : '#aab6c0'; g.fillText(r.title, X(r, mid), Y(r, top) - 14);
    for (const o of r.objects) { const px = X(r, (o.x + o.w / 2) / 48), py = Y(r, (o.y + o.h / 2) / 48); if (!vis(Math.floor(o.x / 48), Math.max(0, Math.floor(o.y / 48) - (o.h ? 0 : 1)))) continue; if (o.type === 'shrine') { g.fillStyle = run.has(String(o.props.id)) ? '#ffb45c' : '#7a6a50'; g.fillRect(px - 8, py - 20, 16, 16); } if (o.type === 'gate' && !run.has(String(o.props.id)) && !o.props.open && !String(o.props.id).startsWith('gate_arena') && !String(o.props.id).startsWith('gate_nave') && !String(o.props.id).endsWith('_lid')) { g.fillStyle = '#c98bff'; g.fillRect(px - 5, py - 20, 10, 40); } if ((o.type === 'stag' && !run.has('boss_stag')) || (o.type === 'guardian' && !run.has('boss_guardian')) || (o.type === 'keeper' && !run.has(bossFlag(String(o.props.boss)))) || (['devourer', 'sentinel', 'warden'].includes(o.type) && !run.has(`boss_${o.type}`))) { g.strokeStyle = '#ff7a6a'; g.lineWidth = 4; g.beginPath(); g.arc(px, py - 12, 12, 0, 7); g.stroke(); } }
  }
  const at = aim && { x: X(aim[0], aim[1]), y: Y(aim[0], aim[2]) };
  {
    if (at) { g.save(); g.translate(at.x, at.y); const gl = g.createRadialGradient(0, 0, 4, 0, 0, 46); gl.addColorStop(0, 'rgba(143,224,160,.55)'); gl.addColorStop(1, 'rgba(143,224,160,0)'); g.fillStyle = gl; g.fillRect(-46, -46, 92, 92); g.rotate(Math.PI / 4); g.fillStyle = '#10301f'; g.fillRect(-13, -13, 26, 26); g.strokeStyle = '#8fe0a0'; g.lineWidth = 5; g.strokeRect(-13, -13, 26, 26); g.fillStyle = '#d8ffe0'; g.fillRect(-4, -4, 8, 8); g.restore(); }
  }
  const me = ROOMS[d.room], mx = X(me, d.x / 48), my = Y(me, d.y / 48) - 12; g.fillStyle = '#ffb45c55'; g.beginPath(); g.arc(mx, my, 20, 0, 7); g.fill(); g.fillStyle = '#fff3d8'; g.beginPath(); g.arc(mx, my, 9, 0, 7); g.fill();
  return at;
}
