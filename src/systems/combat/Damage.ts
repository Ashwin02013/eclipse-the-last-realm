import { run } from '../../core/RunState';
/** One place for every player damage number. Openings (stagger, backs) always crit. */
export function playerDamage(base: number, mult: number, opening: boolean): { dmg: number; crit: boolean } {
  const crit = opening || Math.random() < 0.08 + run.stat('crit') + (run.skill('eye') ? 0.1 : 0);
  return { dmg: Math.max(1, Math.round(base * mult * (crit ? 1.6 : 1) * (0.94 + Math.random() * 0.12))), crit };
}
export const flameDamage = () => 15 * run.flameBonus * (1 + 0.06 * (run.data.level - 1));
export const incoming = (dmg: number) => Math.max(1, Math.round(dmg * run.rules.damageTaken * (1 - Math.min(0.5, run.stat('guard')))));
