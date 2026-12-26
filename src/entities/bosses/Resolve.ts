/** What keeps a keeper from being worn down by standing under it: it notices, it shakes itself awake, and it cannot be staggered over and over. */
export class Resolve {
  private near = 0; private rest = 0; private took = 0; private proof = 0;
  constructor(private max: number, private patience = 1, private pause = 4.2, private give = 0.16) {}
  /** Call every step. True when someone has stood too close for too long and the keeper is free to answer. */
  crowded(dt: number, close: boolean, free: boolean): boolean {
    this.rest -= dt; this.proof -= dt; this.near = close ? this.near + dt : Math.max(0, this.near - dt * 1.6); if (!free || this.near < this.patience || this.rest > 0) return false; this.near = 0; this.rest = this.pause; return true;
  }
  /** It has gone down. */
  down() { this.took = 0; }
  /** A blow landed while it was down. True once it has taken as much as one opening may give. */
  struck(n: number): boolean { this.took += n; return this.took > this.max * this.give; }
  /** It is up again, and steady for a while. */
  up() { this.proof = 9; }
  get steady() { return this.proof > 0; }
}
