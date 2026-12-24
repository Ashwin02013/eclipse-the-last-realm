/** Gameplay facts that quests, UI, audio and saves react to. */
export interface GameEvents {
  'enemy:killed': { kind: string };
  'boss:start': { id: string; name: string; title: string };
  'boss:hp': { ratio: number };
  'boss:end': { id: string; won: boolean };
  'remedy:used': { item: 'medicine' | 'adrenaline'; gave: number; now: number; bonus: number };
  'item:gained': { id: string };
  'lore:read': { id: string };
  'mote:found': { id: string };
  'brazier:lit': { id: string };
  'ability:gained': { id: string };
  'room:entered': { id: string };
  'npc:talked': { id: string };
  'quest:updated': { id: string; text: string };
  'player:levelup': { level: number };
  'save:done': Record<string, never>;
  'toast': { text: string; sub?: string };
}
type Fn<T> = (p: T) => void;

class Bus {
  private map = new Map<string, Set<Fn<never>>>();
  on<K extends keyof GameEvents>(k: K, fn: Fn<GameEvents[K]>): () => void {
    let s = this.map.get(k);
    if (!s) this.map.set(k, (s = new Set()));
    s.add(fn as Fn<never>);
    return () => s!.delete(fn as Fn<never>);
  }
  emit<K extends keyof GameEvents>(k: K, p: GameEvents[K]): void {
    this.map.get(k)?.forEach((f) => (f as Fn<GameEvents[K]>)(p));
  }
}
export const bus = new Bus();
