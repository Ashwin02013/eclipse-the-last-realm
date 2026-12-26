import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import type { Blow, Hit, HitResult, World } from '../../core/World';
import type { STAG } from '../../data/enemies';
import { audio } from '../../systems/audio/Audio';
import { Body } from '../../systems/physics/Body';
import { overlap, rnd, type Rect } from '../../utils/math';
import { gainXp } from '../enemies/Enemy';
import type { Boss } from './Boss';
import { Resolve } from './Resolve';

export interface Arena { l: number; r: number }
/** Health, phases, stun and death shared by the later keepers. Each brings its own body and attacks. */
export abstract class Keeper<S extends string> implements Boss {
  body: Body; alive = true; open = false; hp: number; maxHp: number; phase = 1; st: S; stT = 0; t = 0; facing: 1 | -1 = -1; onDefeated = () => {}; onPhase: (n: number) => void = () => {};
  protected struck = false; protected flashT = 0; protected cd = 1; protected fired = 0; protected stunFor = 2; protected last = ''; protected awake = false; protected gone = false; protected dieT = 0; protected wait = 0.5;
  protected res: Resolve;
  constructor(protected w: World, protected def: typeof STAG, x: number, protected floor: number, protected arena: Arena, bw: number, bh: number, first: S, private names: { stun: S; shift: S; rest: S }) { this.body = new Body(x, floor, bw, bh); this.maxHp = this.hp = Math.round(def.hp * run.rules.enemyHp); this.st = first; this.res = new Resolve(this.maxHp, 1.5, 6, 0.24); }
  protected go(s: S) { this.st = s; this.stT = 0; this.struck = false; this.fired = 0; this.open = s === this.names.stun; }
  protected get p() { return this.w.player.body; }
  protected get speed() { return [1, 1.13, 1.27][this.phase - 1] * (0.85 + 0.15 * run.rules.aggression); }
  protected face() { this.facing = this.p.x > this.body.x ? 1 : -1; }
  protected at(sec: number, dt: number) { return this.stT >= sec && this.stT < sec + dt * 1.01; }
  protected rest(t: number) { this.wait = t / this.speed + 0.15; this.go(this.names.rest); }
  private want() { return this.hp < this.maxHp * 0.34 ? 3 : this.hp < this.maxHp * 0.67 ? 2 : 1; }
  begin() { this.awake = true; } ignite() { /* keepers do not burn */ } abstract hurtRects(): Rect[]; protected abstract act(dt: number): void; abstract render(dt: number): void; abstract destroy(): void;
  /** Where numbers and rings appear. */
  protected get heart() { return { x: this.body.x, y: this.body.cy }; }
  protected get shielded() { return false; }
  /** What its blows leave behind, if anything. */
  protected get touch(): Blow['effect'] { return undefined; }
  protected hit(box: Rect, dmg: number, knock: number, parryable: boolean) { if (this.struck || !overlap(box, this.w.player.hurtRect())) return; if (this.w.player.takeBlow({ dmg, x: this.heart.x, knock, parryable, source: this, effect: this.touch }) !== 'evaded') this.struck = true; }
  takeHit(h: Hit): HitResult { return this.wound(h, 1); }
  protected wound(h: Hit, k: number): HitResult {
    if (!this.alive || !this.awake || this.st === this.names.shift) return 'immune'; const { fx } = this.w, soft = this.st === this.names.stun, dmg = Math.max(1, Math.round(h.dmg * k * (soft ? 1.35 : 1))); this.hp -= dmg; this.flashT = 0.07;
    fx.impact(h.x, h.y, h.dir, soft ? 0xffc0ff : 0xffe0b0, h.crit ? 6 : 3); audio.play(h.crit ? 'crit' : h.poise > 40 ? 'hitHeavy' : 'hit'); if (this.w.scene.registry.get('numbers') !== false) fx.number(h.x, h.y - 24, String(dmg), h.crit ? '#ffc04a' : '#fff3d8', h.crit);
    bus.emit('boss:hp', { ratio: Math.max(0, this.hp / this.maxHp) }); if (this.hp > 0 && soft && this.res.struck(dmg) && this.stT > 0.5 && this.stunFor > this.stT + 0.2) { this.stunFor = this.stT + 0.12; fx.number(this.heart.x, this.heart.y - 110, 'Shakes it off', '#e8c8ff'); } if (this.hp <= 0) this.fall(); else if (this.want() > this.phase && !soft) this.shift(); return 'hit';
  }
  onParried() { this.w.fx.number(this.heart.x, this.heart.y - 90, 'Parried', '#ffe0a0'); this.stun(1.8); }
  protected stun(t: number) { if (!this.alive) return; this.res.down(); this.stunFor = t; this.go(this.names.stun); this.w.fx.ring(this.heart.x, this.heart.y, 240, 0xffd080, 420); this.w.fx.shake(9); audio.play('parry', 0.8, 0.5); }
  protected onShift() { /* extra change of form */ }
  private shift() { this.phase = this.want(); this.go(this.names.shift); const { fx, shots, player } = this.w; shots.clear(); audio.play('roar', 1, 0.8); fx.shake(16); fx.flash(0xb060ff, 0.3, 700); fx.ring(this.heart.x, this.heart.y, 520, 0xd890ff, 800); this.onPhase(this.phase); this.onShift(); if (Math.abs(this.p.x - this.heart.x) < 240 && player.alive) { this.p.vx = Math.sign(this.p.x - this.heart.x || 1) * 600; this.p.vy = -280; } }
  private fall() { this.alive = false; this.hp = 0; this.open = false; this.dieT = 0; const { fx, shots } = this.w; shots.clear(); audio.play('crit'); fx.stop(0.45); fx.flash(0xffffff, 0.8, 900); fx.shake(18); gainXp(this.def.xp); }
  /** Weighted pick that avoids repeating the last move when it can. */
  protected pickMove(o: [S, number][]): S { const fresh = o.filter(([n]) => n !== this.last), c = fresh.length ? fresh : o; let r = Math.random() * c.reduce((s, [, v]) => s + v, 0); for (const [n, v] of c) { r -= v; if (r <= 0) { this.last = n; return n; } } this.last = c[0][0]; return c[0][0]; }
  step(dt: number) {
    this.t += dt; this.stT += dt; this.flashT -= dt; if (this.gone || !this.awake) return;
    if (!this.alive) { this.dieT += dt; if (this.dieT > 1.1 && Math.random() < 0.45) this.w.fx.burst('soul', this.heart.x + rnd(-80, 80), this.heart.y + rnd(-70, 70), 2, [0xffd090, 0xd8a0ff, 0xa8f0e0][Math.floor(rnd(0, 3))]); if (this.dieT > 4.4) { this.gone = true; this.onDefeated(); } return; }
    if (!this.w.player.alive) { if (this.st !== this.names.rest) this.go(this.names.rest); this.stT = 0; }
    if (this.st === this.names.stun && this.stT > this.stunFor) { this.res.up(); if (this.want() > this.phase) this.shift(); else this.rest(0.1); } if (this.st === this.names.shift && this.stT > 1.5) this.rest(0.1); this.act(dt);
  }
  /** 1 while alive, fading to 0 as it dies. */
  protected get fade() { return this.gone ? 0 : this.alive ? 1 : Math.max(0, Math.min(1, 1 - (this.dieT - 2.4) / 2)); }
}
