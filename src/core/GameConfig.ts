export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 48;
/** Simulation runs at a fixed rate so feel and physics never depend on frame rate. */
export const STEP = 1 / 120;

export const DEPTH = {
  backdrop: -100, terrain: 0, prop: 5, npc: 8, enemy: 10, player: 12, water: 14, fx: 20, front: 25,
  light: 40, glow: 45, fog: 48, foreground: 50, vignette: 60, text: 70,
} as const;

export type ModeId = 'story' | 'normal' | 'hard';
export interface ModeRules {
  name: string; blurb: string;
  damageTaken: number; enemyHp: number; aggression: number; parryWindow: number; flasks: number; reviveOnce: boolean;
}
export const MODES: Record<ModeId, ModeRules> = {
  story: { name: 'Story', blurb: 'Gentler wounds, a wider parry, and the Flame revives you once between shrines.', damageTaken: 0.5, enemyHp: 0.8, aggression: 0.75, parryWindow: 0.26, flasks: 4, reviveOnce: true },
  normal: { name: 'Normal', blurb: 'The journey as intended.', damageTaken: 1, enemyHp: 1, aggression: 1, parryWindow: 0.18, flasks: 3, reviveOnce: false },
  hard: { name: 'Hard', blurb: 'Relentless foes, a narrow parry, fewer draughts. Falling costs half your glints.', damageTaken: 1.5, enemyHp: 1.3, aggression: 1.35, parryWindow: 0.13, flasks: 2, reviveOnce: false },
};
