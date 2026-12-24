import { run } from '../../core/RunState';
import { SURVIVAL as S, type Remedy, type Tier } from '../../data/survival';

/** The one place where the player's health is worked out. Normal health is `data.hp`; what adrenaline lends is `data.bonus`. */
const per = (max: number) => (S.scale ? max / S.base : 1);
export const medicated = (hp: number, max: number) => Math.min(hp + S.medicine.heal * per(max), max);
export const injected = (hp: number, max: number) => ({ hp: max, bonus: hp >= S.adrenaline.threshold * per(max) ? S.adrenaline.bonus * per(max) : 0 });

export const health = {
  get max() { return run.maxHp; },
  get bonusMax() { return S.adrenaline.bonus * per(run.maxHp); },
  get effective() { return run.data.hp + run.data.bonus; },
  /** Seconds until the bonus is gone. */
  get left() { const d = run.data; return d.bonus <= 0 ? 0 : Math.max(0, d.bonusT) + d.bonus / (S.adrenaline.decay * per(run.maxHp)); },
  count: (k: Remedy) => run.data[k],

  /** The bonus takes the blow first. True when this was the last of it. */
  hurt(n: number): boolean {
    const d = run.data, soak = Math.min(d.bonus, Math.max(0, n)); d.bonus -= soak; if (d.bonus < 0.01) d.bonus = d.bonusT = 0;
    d.hp = Math.max(0, d.hp - (n - soak)); return d.hp <= 0;
  },
  /** Any ordinary healing: never past full, and never into the bonus. Returns what it really gave. */
  mend(n: number): number { const d = run.data, was = d.hp; d.hp = Math.max(was, Math.min(run.maxHp, was + n)); return d.hp - was; },
  /** Holds the bonus for a while, then lets it drain. */
  tick(dt: number) {
    const d = run.data; if (d.bonus <= 0) return; d.bonus = Math.min(d.bonus, this.bonusMax);
    if (d.bonusT > 0) d.bonusT -= dt; else d.bonus = Math.max(0, d.bonus - S.adrenaline.decay * per(run.maxHp) * dt);
    if (d.bonus <= 0) d.bonus = d.bonusT = 0;
  },
  fade() { run.data.bonus = run.data.bonusT = 0; },

  /** Why a remedy cannot be used right now, or null when it can. */
  refuse(k: Remedy): string | null {
    const d = run.data; if (d.hp <= 0) return 'dead'; if (d[k] <= 0) return `No ${k}`;
    if (k === 'medicine') return d.hp >= run.maxHp - 0.5 ? 'Already whole' : null;
    return d.bonus > 0 && d.bonusT > 0 && d.bonus >= this.bonusMax - 0.5 ? 'Already burning' : null;
  },
  /** Takes one from the bag and applies it. The only way either is ever spent. */
  use(k: Remedy): { gave: number; now: number; bonus: number } | null {
    if (this.refuse(k)) return null; const d = run.data, max = run.maxHp, was = this.effective; d[k]--;
    if (k === 'medicine') d.hp = medicated(d.hp, max);
    else { const r = injected(d.hp, max); d.hp = r.hp; d.bonus = r.bonus; d.bonusT = r.bonus ? S.adrenaline.hold : 0; }
    return { gave: this.effective - was, now: this.effective, bonus: d.bonus };
  },
  /** Puts remedies in the bag, up to its limit. Returns how many fitted. */
  stow(k: Remedy, n = 1): number { const d = run.data, was = d[k]; d[k] = Math.max(was, Math.min(S[k].limit, was + n)); return d[k] - was; },
};

let dry = 0;
/** What one kill gives. */
export function spoils(tier: Tier): Record<Remedy, number> {
  const t = S.drops[tier]; let medicine = Math.random() < t.medicine ? t.count : 0; const adrenaline = Math.random() < t.adrenaline ? 1 : 0;
  if (medicine) dry = 0; else if (++dry >= S.mercy) { medicine = 1; dry = 0; } return { medicine, adrenaline };
}
