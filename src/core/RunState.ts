import { FLOW } from '../data/survival';
import { MODES, type ModeId, type ModeRules } from './GameConfig';
import { ITEMS, type Slot, type Stats } from '../data/items';
import { SKILLS } from '../data/skills';
import { BOSS_FLAGS } from '../data/realm';

export interface QuestState { done: boolean; claimed: boolean; count: number }
export interface RunData {
  slot: number; mode: ModeId; playtime: number; savedAt: number;
  room: string; x: number; y: number;
  checkpoint: { room: string; x: number; y: number };
  /** What adrenaline has lent on top of normal health, and the seconds before it starts to drain. */
  bonus: number; bonusT: number; medicine: number; adrenaline: number;
  hp: number; baseHp: number; energy: number; baseEnergy: number;
  xp: number; level: number; glints: number; flasks: number; maxFlasks: number;
  abilities: { flame: boolean; double: boolean; breath: boolean; wall: boolean; slam: boolean; ward: boolean; step: boolean; celestial: boolean; glide: boolean; cinder: boolean; still: boolean };
  mats: Record<string, number>; cycle: number; mods: string[]; trial: { i: number } | null;
  /** Seconds spent in each area. */
  areas: Record<string, number>;
  /** Skill points kept from earlier cycles. */
  carried: number;
  items: string[]; temper: Record<string, number>;
  equipped: { weapon: string } & Record<Exclude<Slot, 'weapon'>, string | null>;
  skills: string[];
  flags: Record<string, boolean>;
  quests: Record<string, QuestState>;
  explored: Record<string, string[]>;
  kills: number; deaths: number;
}

/** Rules a player may add on top of a difficulty. */
export const MODS: { id: string; name: string; text: string }[] = [
  { id: 'glass', name: 'Glass Sun', text: 'You deal twice the damage and take twice the damage.' },
  { id: 'fury', name: 'Fury', text: 'Everything attacks sooner and more often.' },
  { id: 'narrow', name: 'Narrow Guard', text: 'The parry window is much shorter.' },
  { id: 'dry', name: 'Dry Road', text: 'Shrines refill only one draught.' },
  { id: 'iron', name: 'One Candle', text: 'One life. Falling ends the journey and erases it.' },
];

export function newRun(slot: number, mode: ModeId): RunData {
  const f = MODES[mode].flasks;
  return {
    slot, mode, playtime: 0, savedAt: 0, room: 'glade', x: 0, y: 0, checkpoint: { room: 'glade', x: 0, y: 0 },
    bonus: 0, bonusT: 0, medicine: 0, adrenaline: 0, hp: 100, baseHp: 100, energy: 60, baseEnergy: 60, xp: 0, level: 1, glints: 0, flasks: f, maxFlasks: f,
    abilities: { flame: false, double: true, breath: false, wall: false, slam: false, ward: false, step: false, celestial: false, glide: false, cinder: false, still: false }, mats: {}, cycle: 0, mods: [], trial: null, carried: 0, items: ['sword'], temper: {},
    equipped: { weapon: 'sword', helm: null, armour: null, gloves: null, boots: null, ring: null, charm: null }, skills: [], flags: {}, quests: {}, explored: {}, areas: {}, kills: 0, deaths: 0,
  };
}

/** The active playthrough. Exactly one exists while a slot is loaded. */
class RunHolder {
  data: RunData = newRun(0, 'normal');
  /** Fills as blows land; a full measure calls the celestial form. Not saved. */
  charge = 0; celestial = 0;
  /** Combat flow. Not saved. */
  flow = 0;
  get flowTier() { return FLOW.steps.filter((n) => this.flow >= n).length; }
  /** How much harder this room hits than it was built to. Set by the scene for later cycles. */
  heat = 1;
  /** Difficulty, with any modifiers and New Game Plus cycles folded in. */
  get rules(): ModeRules {
    const r = { ...MODES[this.data.mode] }, m = this.data.mods, c = this.data.cycle; r.damageTaken *= (1 + 0.25 * c) * this.heat; r.enemyHp *= 1 + 0.55 * c; r.aggression *= 1 + 0.08 * c;
    if (m.includes('glass')) r.damageTaken *= 2; if (m.includes('fury')) r.aggression *= 1.4; if (m.includes('narrow')) r.parryWindow *= 0.6; return r;
  }
  /** Total of one bonus across everything worn. */
  stat(k: keyof Stats): number { let n = 0; for (const [slot, id] of Object.entries(this.data.equipped)) if (slot !== 'weapon' && id) n += ITEMS[id]?.[k] ?? 0; return n; }
  skill(id: string) { return this.data.skills.includes(id); }
  /** One point per level and two per keeper freed. Derived, so older saves receive theirs too. */
  get skillPoints() { return this.data.level - 1 + 2 * BOSS_FLAGS.filter((b) => this.data.flags[b]).length + this.data.carried - this.data.skills.length; }
  canLearn(id: string) { const s = SKILLS.find((x) => x.id === id)!; return this.skillPoints > 0 && !this.skill(id) && SKILLS.every((x) => x.path !== s.path || x.tier >= s.tier || this.skill(x.id)); }
  get maxHp() { return this.data.baseHp + (this.data.level - 1) * 8 + this.stat('hp') + (this.skill('skin') ? 25 : 0); }
  get maxEnergy() { return this.data.baseEnergy + (this.data.level - 1) * 3 + this.stat('energy'); }
  get flameBonus() { return 1 + this.stat('flame'); }
  get flameCost() { return this.celestial > 0 ? 0 : this.skill('kindle') ? 12 : 18; }
  /** Energy regained per second. */
  get regen() { return 3.2 + this.stat('regen'); }
  attackPower(weapon: string) {
    const w = ITEMS[weapon];
    return (w?.damage ?? 10) * (1 + 0.15 * (this.data.temper[weapon] ?? 0)) * (1 + 0.06 * (this.data.level - 1)) * (1 + this.stat('power')) * (this.skill('edge') ? 1.1 : 1) * (this.celestial > 0 ? 1.6 : 1) * (1 + FLOW.power * this.flowTier) * (this.data.mods.includes('glass') ? 2 : 1);
  }
  xpNeeded(level = this.data.level) { return Math.round(60 * Math.pow(level, 1.35)); }
  /** Draughts a shrine gives back. */
  get refill() { return this.data.mods.includes('dry') ? 1 : this.data.maxFlasks; }
  has(flag: string) { return !!this.data.flags[flag]; }
  set(flag: string) { this.data.flags[flag] = true; }
}
export const run = new RunHolder();

/** New Game Plus: the road starts over, and you keep what you are. */
export function nextCycle(d: RunData): RunData {
  const n = newRun(d.slot, d.mode), keep = Object.fromEntries(Object.entries(d.flags).filter(([k]) => k.startsWith('bought_') || k.startsWith('end_')));
  return { ...n, playtime: d.playtime, baseHp: d.baseHp, baseEnergy: d.baseEnergy, xp: d.xp, level: d.level, glints: d.glints, maxFlasks: d.maxFlasks, flasks: d.maxFlasks, abilities: { ...d.abilities }, mats: { ...d.mats }, medicine: d.medicine, adrenaline: d.adrenaline, cycle: d.cycle + 1, mods: d.mods, items: d.items, temper: d.temper, equipped: { ...d.equipped }, skills: d.skills, carried: d.carried + 2 * BOSS_FLAGS.filter((b) => d.flags[b]).length, flags: keep, kills: d.kills, deaths: d.deaths };
}
const TRIAL_GEAR: [at: number, slot: Exclude<Slot, 'weapon'>, item: string][] = [
  [0, 'armour', 'barkmail'], [0, 'boots', 'voidboots'], [2, 'helm', 'cinderhelm'], [3, 'ring', 'mossward'], [5, 'gloves', 'mitts'], [6, 'charm', 'furnaceheart'], [8, 'armour', 'obsidianplate'], [10, 'gloves', 'regentgloves'], [11, 'helm', 'wolfhood'], [14, 'charm', 'heartofice'], [15, 'armour', 'gravecoat'], [17, 'helm', 'pearlcrown'], [19, 'ring', 'bloodband'], [20, 'gloves', 'galecloak'], [22, 'helm', 'starcrown'], [23, 'armour', 'noonmail'], [24, 'ring', 'noonring'],
];
/** Fixed equipment for the Trial of Keepers, so every attempt starts equal and grows on the way. */
export function trialRun(mode: ModeId, i: number, prev?: RunData): RunData {
  const d = prev ?? newRun(0, mode); d.trial = { i }; d.level = 5 + Math.round(i * 1.3); d.xp = 0; d.flags = {};
  if (!prev) { for (const k of Object.keys(d.abilities) as (keyof RunData['abilities'])[]) d.abilities[k] = true; d.items = ['sword', 'greatsword', 'bow', 'spear', 'twins', 'staff']; d.maxFlasks = d.flasks = MODES[mode].flasks + 1; }
  d.baseHp = 110 + i * 7; for (const w of ['sword', 'greatsword', 'bow', 'spear', 'twins', 'staff']) d.temper[w] = Math.min(6, Math.floor(i / 4)); for (const [at, slot, item] of TRIAL_GEAR) if (i >= at) { if (!d.items.includes(item)) d.items.push(item); if (i === at) d.equipped[slot] = item; } return d;
}
