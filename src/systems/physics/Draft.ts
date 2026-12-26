import type { PlayerMotor } from '../../entities/player/PlayerMotor';
import type { Rect } from '../../utils/math';

/** Rising air. It carries whoever is in it to the top and holds them there; holding down lets go. Also used by the map checkers. */
export function ride(m: PlayerMotor, z: Rect, down: boolean, dt: number): boolean {
  const b = m.body; if (down || b.x < z.x || b.x > z.x + z.w || b.y < z.y || b.y > z.y + z.h + 4) return false;
  // Fast from below, gentle near the top, where it holds without bobbing.
  const want = -Math.min(600, (b.y - z.y) * 7 + 40); if (b.vy > want) b.vy = Math.max(want, b.vy - 7000 * dt); b.grounded = false; m.jumping = false; m.usedDouble = false; m.usedDash = false; return true;
}
