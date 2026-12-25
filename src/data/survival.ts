/** Medicine and adrenaline: every number that can be tuned, in one place. */
export type Remedy = 'medicine' | 'adrenaline';
export type Tier = 'normal' | 'strong' | 'elite' | 'boss';

export const SURVIVAL = {
  /** The rules below are written for 100 health. Someone with more health has them scaled up by the same share. */
  base: 100, scale: true,
  medicine: { heal: 20, limit: 5, time: 1.7, at: 0.72, cooldown: 0.4 },
  adrenaline: {
    /** Below this, health returns to full. From here up, health fills and the bonus is added. */
    threshold: 75, bonus: 50,
    /** Seconds the bonus stays whole, then how fast it drains. */
    hold: 12, decay: 4,
    limit: 2, time: 2.1, at: 0.55, cooldown: 1,
    /** Foes slow down while the needle is in. */
    slow: 1.5,
  },
  /** Chances from 0 to 1, and how many. `mercy`: after this many kills without medicine, the next one gives it. */
  drops: {
    normal: { medicine: 0.24, adrenaline: 0, count: 1 },
    strong: { medicine: 0.6, adrenaline: 0.15, count: 1 },
    elite: { medicine: 0.75, adrenaline: 1, count: 1 },
    boss: { medicine: 1, adrenaline: 1, count: 2 },
  } satisfies Record<Tier, { medicine: number; adrenaline: number; count: number }>,
  mercy: 5,
  /** Foes that count as strong. Named champions are elite, and keepers are bosses. */
  strong: ['brute', 'knight', 'voidmage'],
};
/** Fighting well without being hit. Blows to fill it, seconds it keeps, where each step begins, and what a step adds to damage. */
export const FLOW = { full: 16, keep: 4.5, steps: [5, 10, 16], power: 0.05 };
export const REMEDY: Record<Remedy, { name: string; text: string; icon: string }> = {
  medicine: { name: 'Medicine', text: 'Salve and clean linen. Closes a wound for 20 in every 100 health, and does nothing for someone already whole.', icon: '<path d="M9 3h6v3H9zM8 6h8l1 4v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10zM12 11.500v6M9 14.500h6"/>' },
  adrenaline: { name: 'Adrenaline', text: 'A needle of bottled dawn. Below three quarters health it makes you whole. Above that it also lends you half as much again, for a while.', icon: '<path d="M18 3l3 3M19.500 4.500 16 8M12.500 5.500l6 6M14 7l-8.500 8.500 3 3L17 10M7 17l-4 4M10 11l2 2M8 13l2 2"/>' },
};
