import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import { QUESTS } from '../../data/quests';
import { bossFlag, ENVS, FOLK, glyphs } from '../../data/realm';

const MOTES = ['mote_glade', 'mote_burrow', 'mote_canopy'], FIRES = ['brazier_burrow', 'brazier_canopy'];
const LAMPS = ['lantern_lane', 'lantern_cellars', 'lantern_roofs'], NAMES = ['name_1', 'name_2', 'name_3', 'name_4'];
/** Quests that finish by speaking to someone. */
const HAND_IN: Record<string, string> = { motes: 'Return to Wren', names: 'Return to Tam', tablets: 'Return to Ilse' };
/** Main-quest chains: set the flags, open the gate, wake the keeper's quest. */
const CHAINS: [quest: string, room: string, flags: string[], keeper: string, boss: string][] = [
  ['crystals', 'gallery', ['crystal_gallery', 'crystal_nest'], 'devourer', 'boss_devourer'],
  ['seals', 'atrium', ['seal_archive', 'seal_cistern'], 'sentinel', 'boss_sentinel'],
  ['sigils', 'causeway', ['sigil_causeway', 'sigil_spire'], 'warden', 'boss_warden'],
];
for (const e of ENVS) CHAINS.push([`${e.id}_road`, `${e.id}_a`, glyphs(e.id), `${e.id}_keeper`, bossFlag(e.id)]);
const WANTS = Object.values(FOLK).flatMap((f) => (f.want ? [f.want] : []));
for (const f of Object.values(FOLK)) if (f.want) HAND_IN[f.want.id] = `Return to ${f.name}`;
const count = (ids: string[]) => ids.filter((i) => run.has(i)).length;

/** Turns gameplay events into quest state. Counts come from world flags, so order never matters. */
class QuestLog {
  start(id: string) {
    if (run.data.quests[id]) return;
    run.data.quests[id] = { done: false, claimed: false, count: 0 };
    bus.emit('quest:updated', { id, text: 'New quest' }); this.refresh();
  }
  private set(id: string, n: number) {
    const q = run.data.quests[id], d = QUESTS[id]; if (!q || q.done || n <= q.count) return; q.count = Math.min(n, d.goal);
    if (q.count >= d.goal) { q.done = true; if (!HAND_IN[id]) q.claimed = true; bus.emit('quest:updated', { id, text: HAND_IN[id] ?? 'Quest complete' }); }
    else bus.emit('quest:updated', { id, text: `${q.count} of ${d.goal}` });
  }
  refresh() { for (const w of WANTS) this.set(w.id, run.data.mats[w.mat] ?? 0); this.set('embers', count(FIRES)); this.set('motes', count(MOTES)); this.set('stag', run.has('boss_stag') ? 1 : 0); this.set('lanterns', count(LAMPS)); this.set('names', count(NAMES)); this.set('tablets', count(['tablet_1', 'tablet_2', 'tablet_3'])); for (const [q, , f, k, b] of CHAINS) { this.set(q, count(f)); this.set(k, run.has(b) ? 1 : 0); } this.set('guardian', run.has('boss_guardian') ? 1 : 0); this.set('oath', run.data.items.includes('greatsword') ? 1 : 0); }
  init() {
    bus.on('room:entered', ({ id }) => { if (id === 'rootway' && !run.has('boss_stag')) this.start('embers'); if (id === 'lane') this.start('lanterns'); for (const [q, room, , , b] of CHAINS) if (id === room && !run.has(b)) this.start(q); });
    bus.on('enemy:killed', () => this.refresh());
    bus.on('lore:read', () => this.refresh());
    bus.on('brazier:lit', () => { this.refresh(); if (count(FIRES) === 2) this.start('stag'); if (count(LAMPS) === 3) this.start('guardian'); for (const [, , f, k] of CHAINS) if (count(f) === f.length) this.start(k); });
    bus.on('mote:found', () => { if (!run.data.quests.motes) bus.emit('toast', { text: 'A lantern-mote', sub: `It settles in your palm. ${count(MOTES)} of 3` }); this.refresh(); });
    bus.on('item:gained', ({ id }) => { if (id === 'greatsword') this.start('oath'); this.refresh(); });
    bus.on('boss:end', ({ id, won }) => { if (!won) return; const q = ({ hollow_stag: 'stag', fallen_guardian: 'guardian', cave_devourer: 'devourer', ruin_sentinel: 'sentinel', shadow_warden: 'warden' } as Record<string, string>)[id] ?? (QUESTS[`${id}_keeper`] ? `${id}_keeper` : ''); if (q) this.start(q); this.refresh(); });
  }
}
export const quests = new QuestLog();
