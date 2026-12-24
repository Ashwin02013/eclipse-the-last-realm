import type { Foe } from '../../core/World';
/** What a room needs from any keeper. */
export interface Boss extends Foe { begin(): void; onDefeated: () => void; onPhase: (n: number) => void; onBell?(x: number): void }
