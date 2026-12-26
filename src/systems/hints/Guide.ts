import { SIGNATURES } from '../../entities/bosses/Signatures';
import { TILE } from '../../core/GameConfig';
import { run } from '../../core/RunState';
import type { Foe, Futile } from '../../core/World';
import { ENVS, glyphs } from '../../data/realm';
import type { Player } from '../../entities/player/Player';
import { doorTo, objective } from '../../ui/MapView';
import { ui } from '../../ui/UI';
import { Cell } from '../physics/Grid';
import { envOf, needs } from '../world/Areas';
import { ROOMS, type RoomDef, type RoomObject } from '../world/Rooms';

/** What the guide needs to see of the room it is watching. */
export interface GuideWorld { room: RoomDef; player: Player; foes: Foe[]; fighting: boolean; bossId: string | null; shut(gate: string): boolean; barred(o: RoomObject): boolean; pressX: number }
/** Something worth pointing the camera at once the words are read. */
export interface Look { x: number; y: number }
export interface Advice { lines: string[]; look: Look | null }

const k = (a: string) => ui.kbd(a), has = (f: string) => run.has(f), can = (a: keyof typeof run.data.abilities) => run.data.abilities[a];
/** What each sealed way is waiting for. */
const NEEDS: Record<string, string[]> = {
  gate_glade: ['brazier_glade'], gate_stag: ['brazier_burrow', 'brazier_canopy'], gate_chapel: ['lantern_lane', 'lantern_cellars', 'lantern_roofs'], gate_maw: ['crystal_gallery', 'crystal_nest'], gate_sanctum: ['seal_archive', 'seal_cistern'], gate_shadow: ['sigil_causeway', 'sigil_spire'],
  ...Object.fromEntries(ENVS.map((e) => [`${e.id}_gate`, glyphs(e.id)])),
};
const WEAK = {
  wall: 'When it charges, stand near a wall and move aside at the last moment. It will crash and lie stunned.', flame: 'It cannot bear fire. Hit it with Flame again and again and it will be overwhelmed.', bells: 'There are bells in this room. When it is close to one, strike the bell. The sound stuns it.',
  back: 'It blocks everything from the front while it is resting. Dodge through it and strike its back, or hit it in the middle of its own attack.', poise: 'Heavy blows wear it down. Hold the attack button for charged strikes, or use the greatsword, until it staggers.',
};
const FIRST: Record<string, string> = {
  stag: 'Do not stand under it: the hide is thick there, and it kicks out and leaps over you. Strike from the side. When it lands or hits a tree, strike two or three times and step back. Watch its shoulders. When it lowers its head it is about to charge: jump over it, then strike while it turns.', guardian: 'Its shield stops everything from the front. Lead it under one of the two bells and strike the bell to stun it, or break the shield with charged blows.',
  devourer: 'Watch the floor. A lit ring shows where it will come up or bite: step out of it, then strike while its head is down. When it opens its mouth and breathes in, throw Flame into it. It swallows the fire and lies stunned.', sentinel: 'Break its stone hands first. While they are gone its core is open.', warden: 'It fights the way you do. Do not swing without pause. Block or dodge its combination, then answer with two or three cuts.',
};

/** The room and object that carry an id. */
function find(id: string): [RoomDef, RoomObject] | null { for (const r of Object.values(ROOMS)) { const o = r.objects.find((q) => q.props.id === id && q.type !== 'gate' && q.type !== 'exit'); if (o) return [r, o]; } return null; }
const mid = (o: RoomObject): Look => ({ x: o.x + o.w / 2, y: o.y + o.h / 2 });
const door = doorTo;
const KEEPER: Record<string, string> = { stag: 'the Hollow Stag', guardian: 'the Fallen Guardian', devourer: 'the Cave Devourer', sentinel: 'the Ruin Sentinel', warden: 'the Shadow Warden' };

/** Watches for a player who keeps trying something that cannot work, and explains what would. */
export class Guide {
  /** Defeats by the same keeper, kept while the game is open. */
  static losses: Record<string, number> = {};
  private score = new Map<string, number>(); private tip: { id: string; make: () => Advice } | null = null; private quiet = new Map<string, number>(); private t = 0; private vy = 0; private act: unknown = null; private jumps: { t: number; x: number; y: number }[] = []; private mark = -1; private idle = 0; private under: { t: number; x: number; y: number }[] = [];
  constructor(private w: GuideWorld) { const b = w.bossId; if (b && (Guide.losses[b] ?? 0) >= 2) this.offer(`boss_${b}`, () => this.boss(b)); }
  get active() { return !!this.tip; }
  /** Called when a blow or a step achieved nothing. */
  futile(f: Futile) { const n: Record<Futile, number> = { thorns: 0.95, blight: 1.4, floor: 1.1, brazier: 1.1, shade: 0.75, shield: 0.5, surge: 0.9 }; this.add(f, n[f], () => this.about(f)); }

  step(dt: number) {
    this.t += dt; const { player, room } = this.w, m = player.motor, b = m.body, push = this.w.pressX, jumped = b.vy < -500 && this.vy > -300, struck = player.act !== this.act && player.act?.k === 'strike'; this.vy = b.vy; this.act = player.act;
    for (const [id, s] of this.score) this.score.set(id, Math.max(0, s - dt * 0.12)); let blocked = false;
    for (const o of room.objects) {
      if (!this.closed(o)) continue; const dx = o.x + o.w / 2 - b.x, air = b.grounded ? 0 : 130, near = Math.abs(dx) < o.w / 2 + 44 + air && b.y > o.y - 30 - air && b.y < o.y + o.h + 60; if (!near) continue; blocked = true; const id = String(o.props.id ?? (o.type === 'grille' || o.type === 'curtain' ? `${o.type}${o.x}` : o.type)), toward = Math.abs(push) > 0.3 && Math.sign(push) === Math.sign(dx);
      this.add(id, (toward ? dt : 0) + (jumped ? 0.7 : 0) + (struck ? 0.6 : 0), () => this.barrier(o));
    }
    // Jumping at the same bare wall over and over.
    if (jumped && !blocked) { this.jumps = this.jumps.filter((j) => this.t - j.t < 9 && Math.abs(j.x - b.x) < 60 && Math.abs(j.y - b.y) < 130); this.jumps.push({ t: this.t, x: b.x, y: b.y }); if (this.jumps.length >= 6 && Math.abs(push) > 0.3 && this.wallAhead(Math.sign(push))) { this.jumps = []; this.offer('wall', () => this.wall()); } }
    // Jumping under a ledge that a second leap would reach.
    if (jumped && !this.w.fighting) { this.under = this.under.filter((j) => this.t - j.t < 12 && Math.abs(j.x - b.x) < 260 && Math.abs(j.y - b.y) < 24); if (!player.motor.usedDouble) this.under.push({ t: this.t, x: b.x, y: b.y }); if (this.under.length >= 5) { const l = this.ledge(); this.under = []; if (l) this.offer('leap', () => this.leap(l)); } }
    // Nothing new for a long time: say where the road goes.
    if (this.w.fighting) this.idle = 0; else { const n = Object.keys(run.data.flags).length * 1000 + Object.values(run.data.explored).reduce((a, v) => a + v.length, 0); if (n !== this.mark) { this.mark = n; this.idle = 0; } this.idle += dt; if (this.idle > 150) { this.idle = 0; this.offer('lost', () => this.lost()); } }
    if (this.tip && !this.tip.id.startsWith('boss_') && this.tip.id !== 'lost') { const o = room.objects.find((q) => String(q.props.id ?? q.type) === this.tip!.id && ['gate', 'wall', 'floor', 'bars'].includes(q.type)); if (o && !this.closed(o)) this.tip = null; }
  }
  /** Hands over the advice and rests for a while before offering the same again. */
  take(): Advice | null { const t = this.tip; if (!t) return null; this.tip = null; this.quiet.set(t.id, this.t + 12); this.score.set(t.id, 0); return t.make(); }

  private add(id: string, n: number, make: () => Advice) { if (n <= 0) return; const s = (this.score.get(id) ?? 0) + n; this.score.set(id, s); if (s >= 2.5) this.offer(id, make); }
  private offer(id: string, make: () => Advice) { if (this.tip?.id === id || (this.quiet.get(id) ?? 0) > this.t) return; this.tip = { id, make }; }
  private closed(o: RoomObject) { const id = String(o.props.id ?? ''); return o.type === 'gate' ? this.w.shut(id) : o.type === 'wall' ? !has(id) : o.type === 'grille' || o.type === 'curtain' ? this.w.barred(o) : o.type === 'bars'; }
  private wallAhead(dir: number) { const b = this.w.player.motor.body, r = this.w.room; for (let i = 1; i <= 2; i++) { const x = Math.floor(b.x / TILE) + dir * i, y = Math.floor((b.y - 20) / TILE); if (x < 0 || x >= r.w || (y >= 0 && y < r.h && r.cells[y * r.w + x] === Cell.Solid)) return true; } return false; }

  // Directions
  private toward(l: Look) { const b = this.w.player.motor.body, dx = l.x - b.x, dy = l.y - b.y; return Math.abs(dy) > Math.abs(dx) * 1.2 && Math.abs(dy) > 3 * TILE ? (dy < 0 ? 'above you' : 'below you') : dx < 0 ? 'back to the left' : 'further to the right'; }
  /** Where something is, in words, and what to show. */
  private where(r: RoomDef, o: RoomObject): [string, Look | null] {
    if (r.id === this.w.room.id) { const l = mid(o); return [`${this.toward(l)}, in this area`, l]; }
    const d = door(this.w.room.id, r.id); if (!d) return [`in ${r.title}`, null]; const R = this.w.room, x = d.x / TILE, side = x <= 2 ? 'on the far left' : x + d.w / TILE >= R.w - 2 ? 'on the far right' : d.y / TILE < R.h / 2 ? 'at the top' : 'at the bottom', near = String(d.props.to) === r.id, twins = R.objects.filter((q) => q.type === 'exit' && q !== d && (side.endsWith('left') ? q.x / TILE <= 2 : side.endsWith('right') ? (q.x + q.w) / TILE >= R.w - 2 : false)), which = twins.length ? (twins.every((q) => q.y < d.y) ? ', the lower one' : twins.every((q) => q.y > d.y) ? ', the upper one' : '') : '';
    return [`in ${r.title}. ${near ? 'Leave' : 'To get there, first leave'} this area by the way ${side}${which}`, mid(d)];
  }
  private ember(): Advice { const e = find('ember')!, [s, look] = this.where(...e); return { lines: ['This needs fire, and you do not have the Flame yet.', `There is a glowing ember ${s}. It rests on top of a raised stone block, so it is easy to jump past.`, `Stand beside it and ${ui.useIt}. Then come back here with the ${k('ability')} button.`], look }; }

  // Advice
  private barrier(o: RoomObject): Advice {
    const id = String(o.props.id ?? '');
    if (o.type === 'wall') return { lines: ['This wall is cracked. It can be broken.', `Stand next to it and strike with ${k('attack')} three times. A charged blow counts double. Arrows do nothing to it.`], look: null };
    if (o.type === 'grille') { const f = this.nearest('flip'), red = !Number(o.props.col); return { lines: [`This ${red ? 'red' : 'blue'} grille cannot be broken. A lever moves it.`, `Striking a lever opens every red grille and shuts every blue one, or the other way round. The lamp on the lever shows which colour is open.`, ...(f ? [`The nearest lever is ${this.toward(f)}. If it is behind a grille too, look for another road up or down.`] : [])], look: f }; }
    if (o.type === 'curtain') { const g = this.nearest('gong'); return { lines: ['Nothing walks through this fire. A roll will not do it either.', `Strike the gong ${g ? this.toward(g) : 'nearby'} with ${k('attack')}. Every fire in this place goes out for a few breaths.`, `Then run. ${k('dodge')} is faster than running. The gong shows how long is left.`], look: g }; }
    if (o.type === 'bars') return can('step') ? { lines: ['You are thinner than these bars now.', `Stand facing them, hold ${k('up')} and press ${k('dodge')} to step through as a shadow.`], look: null } : { lines: ['These bars cannot be broken or jumped.', `You will learn to pass them later, from the keeper of ${ROOMS.sanctum.title}. There is nothing wrong with leaving this for now.`], look: null };
    if (id.startsWith('gate_arena_') && id.includes('_ring')) return { lines: ['The ground is shut while anything in here still stands.', `Fight with your back to a wall. ${k('dodge')} takes you through a blow. A foe that glows gold is helpless: strike it with ${k('attack')} for a finishing blow.`, `${k('heal')} closes wounds when nothing is near.`], look: null };
    if (o.props.key) { const q = find(String(o.props.key))!, [s, look] = this.where(...q); return has(String(o.props.key)) ? { lines: ['You have the key.', `Stand at the door and ${ui.useIt}.`], look: null } : { lines: ['This door is locked. It wants a key, and nothing else will move it.', `The key is ${s}.`], look }; }
    const tune = this.w.room.objects.find((q) => q.type === 'chime' && q.props.opens === id); if (tune) { const m = this.w.room.objects.find((q) => q.type === 'mural'); return { lines: ['Four bells open this. They must be struck in the right order.', `A carving${m ? ` ${this.toward(mid(m))}` : ''} shows the order. Read it, then strike the bells with ${k('attack')}.`, 'One wrong bell and they all fall quiet. You can begin again at once.'], look: m ? mid(m) : null }; }
    if (id.endsWith('_lid')) return this.barrier(this.w.room.objects.find((q) => q.props.id === id.replace('_lid', '_door'))!);
    if (id === 'door_court' || id.endsWith('_tdoor')) { const b = this.w.room.objects.filter((q) => q.props.opens === id).sort((p, q) => Math.abs(p.x - this.w.player.motor.body.x) - Math.abs(q.x - this.w.player.motor.body.x))[0]; return { lines: ['This door only opens for a few breaths at a time.', `Strike the small bell ${this.toward(mid(b))} with ${k('attack')}, then run back at once. ${k('dodge')} is faster than running.`], look: mid(b) }; }
    const need = (NEEDS[id] ?? needs(id)).filter((f) => !has(f)); if (!need.length) return this.w.bossId ? this.boss(this.w.bossId) : this.lost();
    const items = need.map((f) => ({ f, at: find(f)! })), fire = items.some((q) => q.at[1].type === 'brazier' || q.at[1].type === 'lantern'); if (fire && !can('flame')) return this.ember();
    const verb = (q: RoomObject) => (q.type === 'brazier' ? `Light the fire bowl with ${k('ability')}` : q.type === 'lantern' ? `Light the old lantern with ${k('ability')}` : q.props.look === 'lever' ? 'Pull the lever by striking it' : q.props.look === 'crystal' ? 'Strike the great crystal' : q.props.look === 'seal' ? 'Break the glowing seal' : 'Strike the glowing mark'); let look: Look | null = null;
    const lines = [need.length > 1 ? `This way is sealed. You cannot jump over it or cut through it. ${need.length} things must be done to open it.` : 'This way is sealed. You cannot jump over it or cut through it. One thing will open it.'];
    items.forEach((q, i) => { const [s, l] = this.where(...q.at); look ??= l; lines.push(`${items.length > 1 ? `${i + 1}. ` : ''}${verb(q.at[1])}. It is ${s}.`); }); return { lines, look };
  }
  private about(f: Futile): Advice {
    const hz = envOf(this.w.room.id)?.hazard, o = (t: string) => this.w.room.objects.find((q) => q.type === t);
    if (f === 'thorns') { const what = { lava: 'the molten rock', ice: 'the ice spikes', bog: 'the poisoned bog', void: 'the void below' }[hz ?? ''] ?? 'the purple thorns', extra = this.w.room.objects.some((q) => q.type === 'veil') ? ['Some bridges here vanish and return. Wait for one to appear, then cross at once.'] : this.w.room.objects.some((q) => q.type === 'crumble') ? ['The cracked ledges here fall a moment after you land. Keep moving.'] : []; return { lines: [`You cannot walk through ${what}. You have to go over.`, `Run, press ${k('jump')} just before the edge, and press ${k('jump')} again at the top of the leap. If you still fall short, press ${k('dodge')} in the air.`, ...extra], look: null }; }
    if (f === 'blight') return can('ward') ? { lines: ['The air here is poisoned, but you can keep it off.', `Stand still, hold ${k('up')} and press ${k('ability')} to raise the Ember Ward. Then walk through before it fades.`], look: null } : { lines: ['The air down there is poisoned. You cannot survive it yet.', `The keeper of ${ROOMS.maw.title} holds a ward against it. Leave this for later.`], look: null };
    if (f === 'surge') return { lines: ['The melt here rises and sinks, over and over.', 'Wait on a stone above the dashed line. It shows how high the melt will come.', 'Move just after it has sunk. The ground shakes shortly before it rises again.'], look: null };
    if (f === 'floor') return can('slam') ? { lines: ['This ground is cracked.', `Jump, then hold ${k('down')} and press ${k('ability')} in the air. You will come down hard enough to break it.`], look: null } : { lines: ['The ground here sounds hollow, but swords will not break it.', `The guardian of ${ROOMS.chapel.title} will teach you how to fall hard enough. Come back after that.`], look: null };
    if (f === 'brazier') return can('flame') ? { lines: ['A sword cannot light this.', `Face it and press ${k('ability')} to throw Flame at it.`], look: null } : this.ember();
    if (f === 'shade') { const l = o('lantern') ?? o('lamp'); return { lines: ['Shades cannot be cut in the dark.', `Light a lamp with ${k('ability')} and fight beside it, or hit the shade itself with ${k('ability')}. While it is lit, your blade will bite.`], look: l ? mid(l) : null }; }
    return { lines: ['This one blocks everything from the front.', `Dodge through it with ${k('dodge')} and strike its back, or hold ${k('attack')} for a charged blow that breaks its guard.`], look: null };
  }
  /** The nearest ledge three to six blocks up that has room to stand on. */
  private ledge(): Look | null {
    const b = this.w.player.motor.body, r = this.w.room, at = (x: number, y: number) => (x < 0 || y < 0 || x >= r.w || y >= r.h ? Cell.Solid : (r.cells[y * r.w + x] as Cell)), X = Math.floor(b.x / TILE), Y = Math.floor((b.y - 3) / TILE) + 1; let best: Look | null = null, far = 99;
    for (let dx = -7; dx <= 7; dx++) for (let up = 3; up <= 6; up++) { const c = at(X + dx, Y - up); if ((c !== Cell.OneWay && c !== Cell.Solid) || at(X + dx, Y - up - 1) !== Cell.Empty || at(X + dx, Y - up - 2) !== Cell.Empty) continue; const d = Math.abs(dx) + up; if (d < far) { far = d; best = { x: (X + dx + 0.5) * TILE, y: (Y - up) * TILE }; } } return best;
  }
  private nearest(type: string): Look | null { const b = this.w.player.motor.body, o = this.w.room.objects.filter((q) => q.type === type).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; return o ? mid(o) : null; }
  private leap(l: Look): Advice { return { lines: ['You can get up there. It takes two leaps.', `Press ${k('jump')}, and when you are at the top of the jump, press it again.`, `The nearest ledge is ${Math.abs(l.x - this.w.player.motor.body.x) < 1.6 * TILE ? 'right above you' : l.x < this.w.player.motor.body.x ? 'up to the left' : 'up to the right'}. Go from ledge to ledge.`], look: l }; }
  private wall(): Advice {
    const up = can('double') ? this.ledge() : null; if (up && !can('wall')) return this.leap(up);
    const O = this.w.room.objects, b = this.w.player.motor.body, near = (t: string) => O.filter((q) => q.type === t).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0], p = near('portal'), v = near('vent'), c = near('cap');
    if (p && Math.abs(p.x - b.x) < 14 * TILE) return { lines: ['This wall is too high to jump.', `Use the glowing door ${this.toward(mid(p))}. Stand in it and ${ui.useIt}. It leads to the other side.`], look: mid(p) };
    if (can('wall')) return { lines: ['You can climb this.', `Jump at the wall and keep holding toward it. Then hold ${k('up')} to climb, or press ${k('jump')} to spring away.`], look: null };
    if (v && Math.abs(v.x - b.x) < 14 * TILE) return { lines: ['This is too high to jump.', `There is a vent ${this.toward(mid(v))}. Stand in its breath and it will carry you up.`], look: mid(v) }; if (c && Math.abs(c.x - b.x) < 14 * TILE) return { lines: ['This is too high to jump.', `There is a wide mushroom cap ${this.toward(mid(c))}. Land on it and it will throw you upward.`], look: mid(c) };
    const g = this.lost(); return { lines: ['This wall is too high for you now. Later you will learn to climb it.', ...g.lines], look: g.look };
  }
  /** Glints that would help and are not being used. */
  private stronger(): string[] { const d = run.data, t = d.temper[d.equipped.weapon] ?? 0; return !d.trial && t < 3 && d.glints >= 60 + t * 55 ? [`You are carrying ${d.glints} glints. ${run.data.explored.gallery ? 'Perrin in the Crystal Gallery' : 'Wren at Rootway Crossing'} can temper your weapon: 15% more damage each time. You can travel there from any shrine.`] : []; }
  private boss(id: string): Advice {
    const e = ENVS.find((q) => q.id === id), tip = e ? WEAK[e.boss.weak as keyof typeof WEAK] : FIRST[id]; return { lines: [`${e ? e.boss.name : 'This keeper'} is strong, but there is a way.`, tip, ...this.stronger(), ...(e ? [`${SIGNATURES[e.id].name}: ${SIGNATURES[e.id].tip}`] : []), `Raise ${k('guard')} just as a blow lands to parry it. That opens any keeper for a moment. Drink with ${k('heal')} when you are far away from it, not beside it.`], look: null };
  }
  /** The next step in a few words for the screen, and in full for the map. */
  next(): { short: string; full: string } | null {
    const g = objective(); if (!g) return null; const r = ROOMS[g.room], o = r.objects.find((q) => q.type === g.type && (!g.id || q.props.id === g.id)); if (!o) return null; const e = envOf(r.id), here = r.id === this.w.room.id;
    const what = g.type === 'ember' ? 'Take the glowing ember' : g.type === 'brazier' ? 'Light the fire bowl' : g.type === 'lantern' ? 'Light the old lantern' : g.type === 'glyph' ? (o.props.look === 'lever' ? 'Strike the lever' : 'Strike the glowing mark') : g.type === 'key' ? 'Find the key' : g.type === 'chime' ? 'Strike the bells in the carved order' : g.type === 'exit' ? 'Climb to the high opening' : `Defeat ${KEEPER[g.type] ?? e?.boss.name ?? 'the keeper'}`;
    const place = here ? this.toward(mid(o)) : `in ${r.title}`; let way = here ? `It is ${place}.` : ''; if (!here) { const s = this.where(r, o)[0]; way = s.slice(s.indexOf('. ') + 2) + '.'; } return { short: `${what} ${place}`, full: `${what} ${place}. ${way}${g.type === 'brazier' || g.type === 'lantern' ? ` Face it and use ${k('ability')}.` : ''}` };
  }
  /** The next step of the story. */
  private lost(): Advice {
    const g = objective(); if (!g) return { lines: ['There is nothing blocking your way. Go where you like.'], look: null }; const r = ROOMS[g.room], o = r.objects.find((q) => q.type === g.type && (!g.id || q.props.id === g.id)); if (!o) return { lines: [`Your road leads to ${r.title}.`], look: null };
    const [s, look] = this.where(r, o), what = g.type === 'ember' ? 'Find the glowing ember. It gives you the Flame. It is' : g.type === 'brazier' ? 'Light the fire bowl' : g.type === 'lantern' ? 'Light the old lantern' : g.type === 'glyph' ? (o.props.look === 'lever' ? 'Strike the lever' : 'Wake the glowing mark') : g.type === 'key' ? 'Find the key' : g.type === 'chime' ? 'Strike the bells in the order the carving shows. The next one is' : g.type === 'exit' ? 'Climb to the high opening' : 'A keeper is waiting'; return { lines: ['If you are not sure where to go next:', `${what} ${s}.`, `The green diamond on the ${k('map')} shows the way too.`], look };
  }
}
