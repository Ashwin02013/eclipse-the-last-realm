import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { RunData } from '../../core/RunState';
import { newRun } from '../../core/RunState';
import { ITEMS, type Slot } from '../../data/items';
import { SURVIVAL } from '../../data/survival';
import { DEFAULT_KEYS, type Bindings } from '../input/Input';

/** Where the player keeps the thumb controls. `at` holds moves as fractions of the screen, and a size for each piece. */
export interface TouchSettings { fixed: boolean; alpha: number; size: number; at: Record<string, { x: number; y: number; s: number }> }
export interface Settings { touch: TouchSettings; master: number; music: number; sfx: number; shake: boolean; numbers: boolean; arrows: boolean; lite: boolean; keys: Bindings }
const PHONE = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
export const DEFAULT_SETTINGS: Settings = { touch: { fixed: true, alpha: 1, size: 1, at: {} }, master: 0.8, music: 0.7, sfx: 0.85, shake: true, numbers: true, arrows: true, lite: PHONE, keys: DEFAULT_KEYS };
const VERSION = 1, KEY = (s: number) => `eclipse.slot${s}`, SET = 'eclipse.settings';
export type SlotInfo = { state: 'empty' } | { state: 'ok'; data: RunData; recovered: boolean } | { state: 'corrupt' };

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const memory = new Map<string, string>();
const NATIVE = Capacitor.isNativePlatform();
/** In the phone apps, saves are also kept in the app's own storage, which the system never clears. */
export async function restoreNative(): Promise<void> {
  if (!NATIVE) return; let found = false;
  for (const k of (await Preferences.keys()).keys) if (k.startsWith('eclipse.') && localStorage.getItem(k) === null) { const { value } = await Preferences.get({ key: k }); if (value !== null) { localStorage.setItem(k, value); found = true; } }
  if (found) location.reload();
}
/** Falls back to memory where the browser forbids storage. */
const store = {
  persistent: true,
  get(k: string) { try { return localStorage.getItem(k) ?? memory.get(k) ?? null; } catch { this.persistent = false; return memory.get(k) ?? null; } },
  set(k: string, v: string) { memory.set(k, v); if (NATIVE) void Preferences.set({ key: k, value: v }); try { localStorage.setItem(k, v); return true; } catch { this.persistent = false; return false; } },
  del(k: string) { memory.delete(k); if (NATIVE) void Preferences.remove({ key: k }); try { localStorage.removeItem(k); } catch { /* storage blocked */ } },
};

function decode(raw: string | null): RunData | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as { v: number; h: string; d: string };
    if (o.v !== VERSION || hash(o.d) !== o.h) return null;
    const d = JSON.parse(o.d) as RunData, base = newRun(d.slot, d.mode);
    if (typeof d.room !== 'string' || !Number.isFinite(d.hp) || !Array.isArray(d.items)) return null;
    const eq: Record<string, string | null> = { ...base.equipped, ...d.equipped };
    // Older saves wore rings in the charm slot; anything in the wrong place moves to the right one.
    for (const [slot, id] of Object.entries(eq)) { const it = id ? ITEMS[id] : null; if (id && !it) eq[slot] = null; else if (it && it.kind !== slot) { eq[slot] = null; eq[it.kind as Slot] ??= id; } }
    eq.weapon ??= 'sword'; for (const [k, top] of [['medicine', SURVIVAL.medicine.limit], ['adrenaline', SURVIVAL.adrenaline.limit]] as const) d[k] = Math.max(0, Math.min(top, Math.floor(Number(d[k]) || 0))); for (const k of ['bonus', 'bonusT'] as const) d[k] = Math.max(0, Number(d[k]) || 0);
    return { ...base, ...d, abilities: { ...base.abilities, ...d.abilities, double: true, breath: d.abilities?.breath ?? !!d.abilities?.double }, equipped: eq as RunData['equipped'] };
  } catch { return null; }
}

export const Save = {
  get persistent() { return store.persistent; },
  /** The previous good save is kept as a backup before each write. */
  write(d: RunData): boolean {
    if (!d.slot) return true; // the Trial is never saved
    d.savedAt = Date.now();
    const body = JSON.stringify(d), prev = store.get(KEY(d.slot));
    if (prev && decode(prev)) store.set(`${KEY(d.slot)}.bak`, prev);
    return store.set(KEY(d.slot), JSON.stringify({ v: VERSION, h: hash(body), d: body }));
  },
  read(slot: number): SlotInfo {
    const raw = store.get(KEY(slot)), bak = store.get(`${KEY(slot)}.bak`);
    if (!raw && !bak) return { state: 'empty' };
    const d = decode(raw); if (d) return { state: 'ok', data: d, recovered: false };
    const b = decode(bak); if (b) return { state: 'ok', data: b, recovered: true };
    return { state: 'corrupt' };
  },
  erase(slot: number) { store.del(KEY(slot)); store.del(`${KEY(slot)}.bak`); },
  latest(): RunData | null {
    let best: RunData | null = null;
    for (let i = 1; i <= 3; i++) { const s = this.read(i); if (s.state === 'ok' && (!best || s.data.savedAt > best.savedAt)) best = s.data; }
    return best;
  },
  /** Best Trial of Keepers result per difficulty. */
  trial(): Record<string, { n: number; t: number }> { try { return JSON.parse(store.get('eclipse.trial') ?? '{}') as Record<string, { n: number; t: number }>; } catch { return {}; } },
  recordTrial(mode: string, n: number, t: number): boolean { const all = this.trial(), b = all[mode], best = !b || n > b.n || (n === b.n && t < b.t); if (best) { all[mode] = { n, t }; store.set('eclipse.trial', JSON.stringify(all)); } return best; },
  settings(): Settings { try { const s = JSON.parse(store.get(SET) ?? '{}') as Partial<Settings>; return { ...structuredClone(DEFAULT_SETTINGS), ...s, touch: { ...structuredClone(DEFAULT_SETTINGS.touch), ...(s.touch ?? {}) }, keys: { ...structuredClone(DEFAULT_KEYS), ...(s.keys ?? {}) } }; } catch { return structuredClone(DEFAULT_SETTINGS); } },
  writeSettings(s: Settings) { store.set(SET, JSON.stringify(s)); },
};
