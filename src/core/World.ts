import type Phaser from 'phaser';
import type { Grid } from '../systems/physics/Grid';
import type { Body } from '../systems/physics/Body';
import type { Fx } from '../effects/Fx';
import type { Lighting } from '../effects/Lighting';
import type { Input } from '../systems/input/Input';
import type { Rect } from '../utils/math';
import type { Shots } from '../systems/combat/Shots';
import type { Tier } from '../data/survival';
import type { Player } from '../entities/player/Player';

/** A blow landing on an enemy. */
export interface Hit { dmg: number; dir: number; knock: number; poise: number; crit: boolean; kind: 'melee' | 'arrow' | 'flame' | 'plunge' | 'slam'; guardBreak: boolean; x: number; y: number; lift?: number }
export type HitResult = 'hit' | 'blocked' | 'immune';
/** A blow aimed at the player. */
export interface Blow { dmg: number; x: number; knock: number; parryable: boolean; source?: Foe; effect?: Affliction; /** Too strong to be swung through, whatever is in your hands. */ breaks?: boolean }
export type Affliction = 'burn' | 'chill' | 'venom';
export type BlowResult = 'hit' | 'blocked' | 'parried' | 'evaded';

export interface Foe {
  readonly body: Body; alive: boolean;
  hurtRects(): Rect[];
  takeHit(h: Hit): HitResult;
  onParried(): void;
  ignite(): void;
  step(dt: number): void;
  render(dt: number): void;
  destroy(): void;
}
/** What entities may touch. GameplayScene provides it. */
export type Futile = 'thorns' | 'blight' | 'floor' | 'brazier' | 'shade' | 'shield' | 'surge';
export interface World {
  scene: Phaser.Scene; grid: Grid; fx: Fx; light: Lighting; input: Input; shots: Shots; player: Player; foes: Foe[]; time: number;
  /** Something the player just tried cannot work. The guide counts these. */
  futile(what: Futile): void;
  dropGlints(x: number, y: number, n: number): void;
  /** Called once for each foe that dies. */
  reward(tier: Tier, x: number, y: number): void;
  onPlayerDeath(): void;
  /** Slow every foe and hazard for a moment. */
  slow(sec: number, quiet?: boolean): void;
  /** Is this spot inside the light of a burning lantern? */
  lit(x: number, y: number): boolean;
  /** Run something after this many simulated seconds. Pauses with the game. */
  after(sec: number, fn: () => void): void;
}
