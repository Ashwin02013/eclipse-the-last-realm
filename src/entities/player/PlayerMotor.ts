import { approach } from '../../utils/math';
import { Body } from '../../systems/physics/Body';
import type { Grid } from '../../systems/physics/Grid';

export interface MoveInput { x: number; y: number; jumpPressed: boolean; jumpHeld: boolean; dodgePressed: boolean; dropPressed?: boolean; dropHeld?: boolean }
export interface MotorAbilities { double: boolean; wall: boolean; glide?: boolean; breath?: boolean }
export type MotorEvent = 'jump' | 'double' | 'walljump' | 'land' | 'roll' | 'dash';

const RUN = 320, ACC_G = 3000, DEC_G = 3600, ACC_A = 2100, DEC_A = 1100;
const JUMP_V = 860, DOUBLE_V = 790, HIGH_V = 900, GRAV_UP = 2200, GRAV_DOWN = 2750, GRAV_CUT = 5200, MAX_FALL = 1050;
const COYOTE = 0.1, BUFFER = 0.13, ROLL_T = 0.36, ROLL_V = 500, DASH_T = 0.17, DASH_V = 860;

/** Pure movement logic: no rendering, no scene. The level reachability check runs this same class. */
export class PlayerMotor {
  body: Body;
  facing: 1 | -1 = 1;
  coyote = 0; buffer = 0; jumping = false; usedDouble = false; usedDash = false;
  dodge: 'none' | 'roll' | 'dash' = 'none'; dodgeT = 0; dodgeCd = 0; dodgeDir: 1 | -1 = 1;
  wall: -1 | 0 | 1 = 0; wallLock = 0; dropT = 0; fallSpeed = 0;
  /** Set by combat: 1 is free movement, 0 is rooted. */
  control = 1; canJump = true; canDodge = true; gravityScale = 1; speed = 1;
  /** What the place does to you: slippery ground, a steady wind, a weaker pull. */
  env = { ice: 0, wind: 0, grav: 1 }; chill = 1; gliding = false;
  events: MotorEvent[] = [];

  constructor(x: number, y: number) { this.body = new Body(x, y, 30, 76); }

  step(grid: Grid, inp: MoveInput, ab: MotorAbilities, dt: number): void {
    const b = this.body;
    this.events.length = 0;
    this.coyote = b.grounded ? COYOTE : this.coyote - dt;
    this.buffer = inp.jumpPressed ? BUFFER : this.buffer - dt;
    // The Down button on a phone: step off a bridge, or fall faster.
    if (inp.dropPressed && b.grounded && b.onOneWay) { this.dropT = 0.16; this.buffer = 0; this.coyote = 0; b.y += 2; }
    this.dodgeCd -= dt; this.wallLock -= dt; this.dropT -= dt;
    if (b.grounded) { this.usedDouble = false; this.usedDash = false; }

    if (inp.dodgePressed && this.canDodge && this.dodge === 'none' && this.dodgeCd <= 0 && (b.grounded || !this.usedDash)) {
      this.dodge = b.grounded ? 'roll' : 'dash';
      this.dodgeT = 0; this.wall = 0;
      this.dodgeDir = (Math.abs(inp.x) > 0.2 ? Math.sign(inp.x) : this.facing) as 1 | -1;
      this.facing = this.dodgeDir;
      if (this.dodge === 'dash') this.usedDash = true;
      this.events.push(this.dodge);
    }
    if (this.dodge !== 'none') { if (this.stepDodge(grid, dt)) return; }

    const steer = this.wallLock > 0 ? 0 : inp.x * this.control;
    const target = steer * RUN * this.speed * this.chill;
    const slip = b.grounded ? 1 - this.env.ice * 0.86 : 1, acc = slip * (b.grounded ? (Math.abs(target) > 1 ? ACC_G : DEC_G) : (Math.abs(target) > 1 ? ACC_A : DEC_A));
    // Overspeed from lunges and knockback bleeds off instead of snapping.
    b.vx = approach(b.vx, target, acc * dt * (this.wallLock > 0 ? 0.15 : this.control < 0.5 ? 0.55 : 1));
    if (Math.abs(steer) > 0.2 && this.control > 0.5) this.facing = steer > 0 ? 1 : -1;

    // Wall climb
    const pushing = Math.abs(inp.x) > 0.3 ? Math.sign(inp.x) : 0;
    this.wall = 0;
    if (ab.wall && !b.grounded && this.wallLock <= 0 && this.control > 0.5 && pushing && b.touching(grid, pushing) && b.vy > -250) {
      this.wall = pushing as 1 | -1; this.facing = this.wall;
      this.usedDouble = false; this.usedDash = false;
      b.vy = inp.y < -0.3 ? -190 : inp.y > 0.3 ? 260 : approach(b.vy, 40, 5000 * dt);
    }

    if (this.buffer > 0 && this.canJump) {
      if (this.coyote > 0) {
        if (b.onOneWay && inp.y > 0.4) { this.dropT = 0.16; this.buffer = 0; this.coyote = 0; b.y += 2; }
        else { b.vy = -JUMP_V; this.takeOff('jump'); }
      } else if (this.wall || (ab.wall && (b.touching(grid, 1) || b.touching(grid, -1)))) {
        const side = this.wall || (b.touching(grid, 1) ? 1 : -1);
        b.vy = -JUMP_V * 0.92; b.vx = -side * 380; this.facing = -side as 1 | -1; this.wallLock = 0.14; this.wall = 0;
        this.takeOff('walljump');
      } else if (ab.double && !this.usedDouble) {
        this.usedDouble = true; b.vy = ab.breath ? -HIGH_V : -DOUBLE_V; this.takeOff('double');
      }
    }
    if (b.vy >= 0) this.jumping = false;
    if (!this.wall) {
      const g = b.vy < 0 ? (this.jumping && !inp.jumpHeld && !this.usedDouble ? GRAV_CUT : GRAV_UP) : GRAV_DOWN;
      b.vy = Math.min(b.vy + g * this.gravityScale * this.env.grav * (inp.dropHeld && !b.grounded ? 1.7 : 1) * dt, MAX_FALL);
      this.gliding = !!ab.glide && inp.jumpHeld && !this.jumping && b.vy > 90 && inp.y < 0.4 && !b.grounded; if (this.gliding) b.vy = Math.max(90, b.vy - 5200 * dt);
    } else this.gliding = false;
    this.integrate(grid, dt);
  }

  // The second leap always goes its full height: on glass people tap, and a tap must be enough.
  private takeOff(e: MotorEvent) { this.jumping = true; this.buffer = 0; this.coyote = 0; this.body.grounded = false; this.events.push(e); }

  /** Returns true while the dodge is still running. */
  private stepDodge(grid: Grid, dt: number): boolean {
    const b = this.body;
    this.dodgeT += dt;
    const len = this.dodge === 'roll' ? ROLL_T : DASH_T;
    if (this.dodgeT >= len) {
      const dash = this.dodge === 'dash';
      this.dodge = 'none'; this.dodgeCd = dash ? 0.12 : 0.2; b.vx = this.dodgeDir * RUN * 0.9;
      return false;
    }
    if (this.dodge === 'roll') {
      b.vx = this.dodgeDir * ROLL_V * (1 - 0.45 * (this.dodgeT / len));
      b.vy = Math.min(b.vy + GRAV_DOWN * dt, MAX_FALL);
    } else { b.vx = this.dodgeDir * DASH_V; b.vy = 0; }
    this.integrate(grid, dt);
    return true;
  }

  private integrate(grid: Grid, dt: number) {
    const b = this.body, was = b.grounded || this.coyote > COYOTE - dt * 1.5;
    b.dropping = this.dropT > 0;
    this.fallSpeed = b.vy;
    const push = b.grounded ? this.env.wind * 0.5 : this.env.wind * 2.4; b.vx += push; b.move(grid, dt); if (!b.hitWall) b.vx -= push;
    if (b.grounded && !was && this.fallSpeed > 120) this.events.push('land');
  }
  /** Rolls and dashes pass through attacks. */
  get invulnerable() { return this.dodge === 'dash' || (this.dodge === 'roll' && this.dodgeT < ROLL_T * 0.8); }
  cancelDodge() { this.dodge = 'none'; }
}
