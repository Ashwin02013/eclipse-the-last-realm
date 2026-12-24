import { SURVIVAL } from '../../data/survival';
import type Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import { bus } from '../../core/EventBus';
import { run } from '../../core/RunState';
import type { Affliction, Foe, Hit, HitResult, World } from '../../core/World';
import { ENEMIES, type EnemyDef } from '../../data/enemies';
import { audio } from '../../systems/audio/Audio';
import { Body } from '../../systems/physics/Body';
import { CHAPTER_MAT, type Trait } from '../../data/realm';
import { approach, overlap, rnd, type Rect } from '../../utils/math';

/** Shared body, senses, damage and stagger. Each species supplies its own states. */
const MAT_NAME: Record<string, string> = { cinder: 'cinder glass', rime: 'rime salt', marrow: 'marrow-stone', starlight: 'starlight' };
const TRAIT: Record<Trait, { hp: number; dmg: number; color: number; effect?: Affliction }> = { ember: { hp: 1, dmg: 1, color: 0xff8a40, effect: 'burn' }, frost: { hp: 1.05, dmg: 0.95, color: 0x90e0ff, effect: 'chill' }, venom: { hp: 1, dmg: 0.95, color: 0xb0e050, effect: 'venom' }, blood: { hp: 1.05, dmg: 1.05, color: 0xff5070 }, gild: { hp: 1.15, dmg: 1.05, color: 0xffd880 }, void: { hp: 1, dmg: 1.1, color: 0xc070ff } };
export abstract class Enemy<S extends string> implements Foe {
  body: Body; hp: number; maxHp: number; poise: number; alive = true; facing: 1 | -1 = -1; def: EnemyDef;
  st: S; stT = 0; t = Math.random() * 10; flashT = 0; stagger = 0; burn = 0; private burnTick = 0; aware = 0; lastSeen = { x: 0, y: 0 }; home: { x: number; y: number }; cooldown = 0; gravity = 2400; dieT = 0; struck = false; showBar = 0;
  trait: Trait | null = null;
  private bar: Phaser.GameObjects.Graphics; private mark: Phaser.GameObjects.Text;
  constructor(readonly kind: string, protected w: World, x: number, y: number, initial: S) {
    this.def = ENEMIES[kind]; this.body = new Body(x, y, this.def.w, this.def.h); this.home = { x, y }; this.st = initial;
    this.maxHp = this.hp = Math.round(this.def.hp * run.rules.enemyHp); this.poise = this.def.poise;
    this.bar = w.scene.add.graphics().setDepth(DEPTH.text - 1);
    this.mark = w.scene.add.text(0, 0, '!', { fontFamily: 'Marcellus', fontSize: '30px', color: '#ffd9f2', stroke: '#4a1040', strokeThickness: 5 }).setOrigin(0.5).setDepth(DEPTH.text).setVisible(false);
  }
  /** Fit a species to its kingdom: tougher by chapter, coloured, and with one elemental habit. */
  adapt(trait: Trait | null, chapter: number): this {
    const c = Math.max(0, chapter - 1), t = trait ? TRAIT[trait] : null; this.trait = trait; this.chapter = chapter;
    this.def = { ...this.def, damage: this.def.damage * (1 + c * 0.38) * (t?.dmg ?? 1), xp: Math.round(this.def.xp * (1 + c * 0.7)), glints: Math.round(this.def.glints * (1 + c * 0.45)) }; this.maxHp = this.hp = Math.round(this.maxHp * (1 + c * 0.48) * (t?.hp ?? 1)); if (trait === 'gild') this.armour = Math.min(this.armour, 0.78); return this;
  }
  /** Set for a named foe that holds a room by itself. */
  title = ''; /** Ground it may not leave, while a ring is shut. */ pen: Rect | null = null; private calm = true; private onHalf: (() => void) | null = null;
  /** Makes one of its kind the strongest of them: harder, steadier, and it calls for help when it is half beaten. */
  crown(name: string, onHalf: () => void): this { const big = this.def.poise > 100; this.title = name; this.onHalf = onHalf; this.maxHp = this.hp = Math.round(this.maxHp * (big ? 1.9 : ['hollow', 'knight'].includes(this.kind) ? 2.4 : 2.9) * (this.chapter === 1 ? 0.75 : 1)); this.def = { ...this.def, damage: this.def.damage * 1.2, poise: this.def.poise * (big ? 1.2 : 1.8), sight: 2000, xp: this.def.xp * 4, glints: this.def.glints * 4 }; this.poise = this.def.poise; return this; }
  private chapter = 1; private blinkCd = 0;
  /** Openings make every hit a critical. */
  /** A finishing blow closes the opening it came through. */
  spend() { this.exposed = false; }
  /** How far a blow has knocked the figure off its spot. Only the picture moves. */
  private jolt = 0; private joltT = 0;
  get open() { return this.stagger > 0 && this.exposed; }
  /** True after a parry, or when a giant's poise breaks. An ordinary flinch is not an opening. */
  private exposed = false;
  protected go(s: S) { this.st = s; this.stT = 0; this.struck = false; }
  protected get p() { return this.w.player; }
  protected get dx() { return this.p.body.x - this.body.x; }
  protected get dy() { return this.p.body.cy - this.body.cy; }
  protected get dist() { return Math.hypot(this.dx, this.dy); }
  protected facePlayer() { this.facing = this.dx > 0 ? 1 : -1; }
  protected sees(range = this.def.sight): boolean {
    if (!this.p.alive || this.dist > range) return false;
    if (Math.sign(this.dx) !== this.facing && this.dist > 130 && !this.aware) return false;
    const ok = this.w.grid.clear(this.body.x, this.body.y - this.body.h * 0.75, this.p.body.x, this.p.body.cy); if (ok) this.lastSeen = { x: this.p.body.x, y: this.p.body.y }; return ok;
  }
  protected notice() { this.aware = 4; this.mark.setVisible(true); this.w.scene.tweens.add({ targets: this.mark, alpha: { from: 1, to: 0 }, duration: 700, ease: 'Quad.easeIn', onComplete: () => this.mark.setVisible(false) }); }
  protected walk(speed: number, dt: number, careful = true) {
    const b = this.body; if (careful && b.grounded && !b.floorAhead(this.w.grid, Math.sign(speed) || 1)) speed = 0;
    b.vx = approach(b.vx, speed, 900 * dt);
  }
  protected strike(box: Rect, dmg: number, knock: number, parryable = true) {
    if (this.struck || !overlap(box, this.p.hurtRect())) return; const r = this.p.takeBlow({ dmg, x: this.body.x, knock, parryable, source: this, effect: this.trait ? TRAIT[this.trait].effect : undefined }); if (r !== 'evaded') this.struck = true; if (r === 'hit' && this.trait === 'blood') { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.12); this.w.fx.burst('soul', this.body.x, this.body.cy, 10, 0xff5070); }
  }
  protected ahead(x: number, y: number, w: number, h: number): Rect { return { x: this.facing > 0 ? this.body.x + x : this.body.x - x - w, y: this.body.y + y, w, h }; }
  /** Chance per call that this foe does something bold, scaled by difficulty. */
  protected bold(p: number) { return Math.random() < p * run.rules.aggression; }

  hurtRects(): Rect[] { return this.alive ? [this.body.rect(3)] : []; }
  protected guards(_h: Hit): boolean { return false; }
  /** Share of damage that gets through while this foe is not staggered. */
  protected armour = 1;
  /** Called for every hit that lands without breaking poise, and for every blocked one. */
  protected onTouched(_blocked: boolean) { /* species decide how to answer pressure */ }
  takeHit(h: Hit): HitResult {
    if (!this.alive) return 'immune'; const { fx } = this.w; this.showBar = 3;
    if (this.stagger <= 0 && this.guards(h)) {
      if (!h.guardBreak) { audio.play('block', 0.9); fx.burst('spark', h.x, h.y, 8, 0xd8c8b0, -h.dir); this.body.vx = h.dir * 90; this.poise -= h.poise * 0.35; this.onTouched(true); return 'blocked'; }
      fx.number(this.body.x, this.body.y - this.body.h - 26, 'Guard broken', '#ffd080'); audio.play('wall', 0.6); this.poise = 0;
    }
    this.damage(Math.max(1, Math.round(h.dmg * (this.stagger > 0 ? 1 : this.armour))), h.crit); this.flashT = 0.08; this.jolt = h.dir * Math.min(15, 4 + h.poise * 0.22); this.joltT = 0;
    audio.play(h.crit ? 'crit' : h.poise > 40 ? 'hitHeavy' : 'hit'); fx.impact(h.x, h.y, h.dir, h.kind === 'flame' ? 0xff9a40 : 0xffe0b0, h.crit ? 5 : 2); fx.burst('blood', h.x, h.y, 6, 0xb45cff);
    this.poise -= h.poise;
    if (!this.alive) { this.body.vx = h.dir * h.knock; this.body.vy = -260; return 'hit'; }
    const heavy = this.def.poise > 100;
    if (this.poise <= 0) { this.poise = this.def.poise; this.stagger = heavy ? 2.2 : 0.45; this.exposed = heavy; this.onStagger(); this.body.vx = h.dir * h.knock * (heavy ? 0.3 : 1); if (h.lift) this.body.vy = -h.lift; if (heavy) { fx.ring(this.body.x, this.body.cy, 130, 0xffd080); audio.play('parry', 0.5, 0.7); } }
    else { if (!heavy) this.body.vx += h.dir * h.knock * 0.35; if (this.stagger <= 0) this.onTouched(false); }
    if (this.trait === 'void' && this.alive && this.stagger <= 0 && this.gravity && this.t > this.blinkCd && Math.random() < 0.3) { const nx = this.p.body.x - h.dir * rnd(110, 190); if ((!this.pen || (nx > this.pen.x && nx < this.pen.x + this.pen.w)) && !this.w.grid.solidPx(nx, this.body.y - 30) && this.w.grid.solidPx(nx, this.body.y + 6)) { this.blinkCd = this.t + 3; this.w.fx.burst('soul', this.body.x, this.body.cy, 12, 0xc070ff); this.body.x = nx; this.w.fx.burst('soul', nx, this.body.cy, 12, 0xc070ff); audio.play('dash', 0.4, 1.5); } }
    if (!this.aware) { this.facing = -h.dir as 1 | -1; this.notice(); } this.aware = 4; this.lastSeen = { x: this.p.body.x, y: this.p.body.y }; return 'hit';
  }
  protected damage(n: number, crit = false, color = '#fff3d8') {
    this.hp -= n; if (this.title) { bus.emit('boss:hp', { ratio: Math.max(0, this.hp / this.maxHp) }); if (this.calm && this.hp > 0 && this.hp < this.maxHp * 0.5) { this.calm = false; audio.play('roar', 0.8, 1.1); this.w.fx.shake(10); this.w.fx.ring(this.body.x, this.body.cy, 320, 0xff7080, 600); this.poise = this.def.poise; this.onHalf?.(); } } if (this.w.scene.registry.get('numbers') !== false) this.w.fx.number(this.body.x, this.body.y - this.body.h - 12, String(Math.round(n)), crit ? '#ffc04a' : color, crit); if (this.hp <= 0) this.die();
  }
  protected onStagger() { /* species react in their own poses */ }
  onParried() { this.exposed = true; this.stagger = this.def.poise > 100 ? 2.4 : 1.5; this.poise = this.def.poise; this.onStagger(); this.body.vx = -this.facing * 160; }
  ignite() { if (!this.alive) return; this.burn = run.skill('wild') ? 6 : 3; this.burnTick = 0.5; }
  private paid = false;
  protected die() {
    if (!this.alive) return; this.alive = false; const b = this.body, { fx } = this.w; audio.play('die'); fx.burst('soul', b.x, b.cy, 22, 0xc080ff); fx.burst('shard', b.x, b.cy, 10, 0x4a3a50); fx.light.flash(b.x, b.cy, 260, 0xc080ff, 0.9);
    if (this.burn > 0 && run.skill('burst')) this.w.after(0.12, () => this.w.shots.blast(b.x, b.cy, 130, { dmg: 26 * run.flameBonus, crit: false, knock: 240, poise: 30, kind: 'flame', guardBreak: false }, 0xff8a30));
    if (this.trait === 'ember') this.w.shots.fire(b.x, b.y, 0.5, this.def.damage * 0.5, 2.2); if (this.trait === 'venom') this.w.shots.mine(b.x, b.y - 40, 0.7, this.def.damage * 0.6); if (this.trait === 'frost') for (const s of [-1, 1]) this.w.shots.lob(b.x, b.y - 40, s * 200, -300, this.def.damage * 0.5);
    const mat = CHAPTER_MAT[this.chapter]; if (mat && Math.random() < (this.def.poise > 60 ? 0.8 : 0.34)) { run.data.mats[mat] = (run.data.mats[mat] ?? 0) + 1; this.w.fx.number(b.x, b.y - b.h - 40, `+1 ${MAT_NAME[mat]}`, '#ffe8b0'); }
    run.data.kills++; if (!this.paid) { this.paid = true; this.w.reward(this.title ? 'elite' : SURVIVAL.strong.includes(this.kind) ? 'strong' : 'normal', b.x, b.cy); } this.w.dropGlints(b.x, b.cy, Math.round(this.def.glints * (1 + run.stat('glint')))); gainXp(this.def.xp); bus.emit('enemy:killed', { kind: this.kind }); this.bar.clear(); this.mark.setVisible(false);
  }
  step(dt: number) {
    this.t += dt; this.stT += dt; this.flashT -= dt; this.cooldown -= dt; this.showBar -= dt; this.poise = Math.min(this.def.poise, this.poise + this.def.poise * 0.16 * dt);
    if (!this.alive) { this.dieT += dt; this.body.vx = approach(this.body.vx, 0, 500 * dt); this.body.vy += 1800 * dt; this.body.move(this.w.grid, dt); return; }
    if (this.burn > 0) { this.burn -= dt; this.burnTick -= dt; if (Math.random() < 0.25) this.w.fx.burst('ember', this.body.x + (Math.random() - 0.5) * this.body.w, this.body.cy, 1, 0xff8a30); this.w.fx.light.flash(this.body.x, this.body.cy, 130, 0xff8a30, 0.5); if (this.burnTick <= 0) { this.burnTick = 0.5; this.damage(3 * run.flameBonus * (run.skill('wild') ? 2 : 1), false, '#ff9a50'); if (!this.alive) return; } }
    this.aware = this.sees() ? 4 : Math.max(0, this.aware - dt);
    if (this.stagger > 0) { this.stagger -= dt; this.body.vx = approach(this.body.vx, 0, 700 * dt); } else this.think(dt);
    if (this.gravity) this.body.vy = Math.min(this.body.vy + this.gravity * dt, 1000); this.body.move(this.w.grid, dt);
    if (this.pen) { const q = this.pen, b = this.body; b.x = Math.max(q.x + 24, Math.min(q.x + q.w - 24, b.x)); if (b.y > q.y + q.h + 30 || b.y < q.y - 330) { b.y = q.y + q.h - 2; b.vy = 0; } }
  }
  protected abstract think(dt: number): void;
  protected abstract draw(dt: number): void;
  render(dt: number) {
    this.joltT += dt; const jx = this.jolt * Math.exp(-this.joltT * 11) * Math.cos(this.joltT * 46); this.body.x += jx; this.draw(dt); this.body.x -= jx; if (this.exposed && this.stagger > 0 && this.alive) { const q = this.stagger * 9; this.w.fx.light.flash(this.body.x, this.body.cy, 150, 0xffe0a0, 0.6 + 0.3 * Math.sin(q)); if (Math.random() < 0.2) this.w.fx.burst('ember', this.body.x + rnd(-16, 16), this.body.y - this.body.h - 8, 1, 0xffe0a0); } if (this.trait && this.alive && this.hurtRects().length) { const c = TRAIT[this.trait].color; this.w.fx.light.flash(this.body.x, this.body.cy, this.body.h * 1.7, c, 0.55); if (Math.random() < 0.16) this.w.fx.burst(this.trait === 'gild' ? 'spark' : 'ember', this.body.x + rnd(-0.5, 0.5) * this.body.w, this.body.y - rnd(0, 1) * this.body.h, 1, c); } this.bar.clear(); const b = this.body; this.mark.setPosition(b.x, b.y - b.h - 30);
    if (this.title && this.alive) { this.w.fx.light.flash(b.x, b.cy, b.h * 2.2, 0xffd070, 0.7); this.bar.lineStyle(2, 0xffd070, 0.7).strokeEllipse(b.x, b.y - 2, b.w * 1.7, 12); for (let i = 0; i < 3; i++) this.bar.fillStyle(0xffd070, 1).fillTriangle(b.x - 14 + i * 14 - 5, b.y - b.h - 22, b.x - 14 + i * 14 + 5, b.y - b.h - 22, b.x - 14 + i * 14, b.y - b.h - 34 - (i === 1 ? 6 : 0)); }
    if (this.alive && !this.title && this.showBar > 0 && this.hp < this.maxHp) { const w = Math.max(44, b.w * 1.1), x = b.x - w / 2, y = b.y - b.h - 20; this.bar.fillStyle(0x06080e, 0.85).fillRect(x - 1, y - 1, w + 2, 6).fillStyle(0xd86bd0, 1).fillRect(x, y, (w * Math.max(0, this.hp)) / this.maxHp, 4); }
  }
  destroy() { this.bar.destroy(); this.mark.destroy(); }
}
export function gainXp(n: number) {
  const d = run.data; d.xp += n;
  while (d.xp >= run.xpNeeded()) { d.xp -= run.xpNeeded(); d.level++; d.hp = Math.min(run.maxHp, d.hp + 30); bus.emit('player:levelup', { level: d.level }); }
}
