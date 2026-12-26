import Phaser from 'phaser';
import { DEPTH, TILE } from '../../core/GameConfig';
import { run } from '../../core/RunState';
import { bus } from '../../core/EventBus';
import type { Affliction, Blow, BlowResult, Foe, World } from '../../core/World';
import { FINISH, RIPOSTE, TRAIL, WEAPONS, type Strike } from '../../data/weapons';
import { FLOW, SURVIVAL, type Remedy } from '../../data/survival';
import { audio } from '../../systems/audio/Audio';
import { health } from '../../systems/combat/Health';
import { flameDamage, incoming, playerDamage } from '../../systems/combat/Damage';
import { Cell } from '../../systems/physics/Grid';
import { clamp, overlap, rnd, type Rect } from '../../utils/math';
import { Humanoid, idlePose, keyed, pose, REST, runPose, swingPose, SWINGS, type Pose } from '../Humanoid';
import { PLAYER_LOOK } from '../looks';
import { PlayerMotor } from './PlayerMotor';
import { Scarf } from './Scarf';
import { ITEMS } from '../../data/items';

type Act =
  | { k: 'strike'; s: Strike; t: number; hit: Set<Foe>; fired: boolean; combo: number; charged: boolean; swung: boolean; beat?: number; victim?: Foe; sharp?: boolean }
  | { k: 'charge'; t: number; rang: boolean } | { k: 'guard'; t: number } | { k: 'heal'; t: number; done: boolean } | { k: 'cast'; t: number; done: boolean }
  | { k: 'remedy'; item: Remedy; t: number; done: boolean; clicked: boolean } | { k: 'hurt'; t: number } | { k: 'rest'; t: number } | { k: 'dead'; t: number };


export class Player {
  motor: PlayerMotor; rig: Humanoid; act: Act | null = null; frozen = false; invuln = 0;
  private scarf: Scarf; private w!: World; private anim = 0; private t = 0; private attackBuf = 0; private combo = 0; private comboT = 0; private flashT = 0; private squash = 1; private stepPh = 0;
  private safe = { x: 0, y: 0 }; private thornT = 0; private revived = 0; private ghost = 0; private slamming = false; private light; private heart: Phaser.GameObjects.Image; private ghostT = 0; private guardCd = 0; private landT = 0;
  constructor(scene: Phaser.Scene, light: World['light'], x: number, y: number) {
    this.motor = new PlayerMotor(x, y); this.rig = new Humanoid(scene, PLAYER_LOOK, 'pl', `wp_${run.data.equipped.weapon}`, DEPTH.player); this.refreshWeapon();
    this.scarf = new Scarf(scene); this.scarf.reset(x, y - 60); this.safe = { x, y };
    this.light = light.add({ x, y, r: 330, color: 0xffc890, a: 0.72, flicker: 0.07 }); light.add(this.halo);
    this.heart = scene.add.image(x, y, 'glow').setBlendMode('ADD').setDepth(DEPTH.glow).setTint(0xffa050).setScale(0.42);
  }
  lava = false;
  /** What each weapon keeps count of: the sword's chance to answer, the knives' rising pace, the crook's third cast. */
  private riposte = 0; private frenzy = 0; private frenzyT = 0; private casts = 0; private spent = new Map<Foe, number>();
  private ribbon!: Phaser.GameObjects.Graphics; private trail: { hx: number; hy: number; tx: number; ty: number; t: number }[] = [];
  /** Someone in reach who cannot defend themselves. */
  private helpless(): Foe | null {
    const b = this.body, f = Math.abs(this.w.input.x) > 0.3 ? Math.sign(this.w.input.x) : this.facing; let best: Foe | null = null, bd = 150;
    for (const e of this.w.foes) { const o = e as Foe & { open?: boolean; st?: string }; if (!e.alive || !(o.open === true || o.st === 'stunned') || (this.spent.get(e) ?? -9) > this.t - 7) continue; const r = e.hurtRects()[0]; if (!r) continue; const cx = r.x + r.w / 2, d = Math.max(0, Math.abs(cx - b.x) - r.w / 2); if (d < bd && (Math.sign(cx - b.x) === f || d < 20) && b.y > r.y - 20 && b.y - 80 < r.y + r.h) { best = e; bd = d; } }
    return best;
  }
  /** Ember Ward: seconds left. Takes one blow, and keeps blight off while it lasts. */
  ward = 0; private wardIm!: Phaser.GameObjects.Image;
  get warded() { return this.ward > 0; }
  private ill: { k: Affliction; t: number; tick: number } | null = null;
  afflict(k: Affliction) { if (this.warded || !this.alive) return; if (!this.ill || this.ill.k !== k) { const n = { burn: 'Burning', chill: 'Chilled', venom: 'Poisoned' }[k]; this.w.fx.number(this.body.x, this.body.y - 100, n, { burn: '#ffa050', chill: '#a0e8ff', venom: '#b8e860' }[k]); } this.ill = { k, t: k === 'chill' ? 2.6 : 3.4, tick: 0.7 }; }
  private halo = { x: 0, y: 0, r: 640, color: 0x6a84a8, a: 0.42 };
  bind(w: World) { this.w = w; this.backIm = w.scene.add.image(0, 0, 'wp_sword').setOrigin(0.5, 0.16).setDepth(DEPTH.player - 0.1).setVisible(false); this.ribbon = w.scene.add.graphics().setDepth(DEPTH.glow).setBlendMode('ADD'); this.wardIm = w.scene.add.image(0, 0, 'ring').setBlendMode('ADD').setTint(0xffb860).setDepth(DEPTH.glow).setScale(0.48).setVisible(false); }
  get body() { return this.motor.body; }
  get facing() { return this.motor.facing; }
  get alive() { return this.act?.k !== 'dead'; }
  hurtRect(): Rect { const b = this.body, h = this.motor.dodge === 'roll' ? 40 : b.h - 6; return { x: b.x - 12, y: b.y - h, w: 24, h }; }
  refreshWeapon() { const w = run.data.equipped.weapon; this.rig.setWeapon(`wp_${w}`, w === 'twins'); }
  private get healT() { return run.skill('deep') ? 0.6 : 0.85; }
  private get wd() { return WEAPONS[run.data.equipped.weapon]; }
  resetRevive() { this.revived = 0; }

  step(dt: number) {
    const { input, grid, fx, shots } = this.w, m = this.motor, b = m.body, d = run.data;
    this.t += dt; this.invuln -= dt; this.flashT -= dt; this.comboT -= dt; this.thornT -= dt; this.guardCd -= dt; this.landT -= dt; this.ghost -= dt; this.riposte -= dt; this.frenzyT -= dt; if (this.frenzyT <= 0) this.frenzy = Math.max(0, this.frenzy - dt * 0.9); m.speed = 1 + run.stat('speed');
    if (this.comboT <= 0) this.combo = 0;
    if (this.alive) d.energy = Math.min(run.maxEnergy, d.energy + run.regen * dt);
    const ok = !this.frozen && this.alive;
    const take = (a: Parameters<typeof input.take>[0]) => { const v = input.take(a); return ok && v; };
    this.attackBuf = take('attack') ? 0.18 : this.attackBuf - dt;
    const mv = { x: ok ? input.x : 0, y: ok ? input.y : 0, jumpPressed: take('jump'), jumpHeld: ok && input.isHeld('jump'), dodgePressed: take('dodge'), dropPressed: input.device === 'touch' && take('down'), dropHeld: ok && input.device === 'touch' && input.isHeld('down') };
    if (this.ill) { const s = this.ill; s.t -= dt; s.tick -= dt; m.chill = s.k === 'chill' ? 0.62 : 1; if (Math.random() < 0.2) fx.burst(s.k === 'burn' ? 'ember' : 'soul', b.x + rnd(-12, 12), b.y - rnd(10, 70), 1, { burn: 0xff8a30, chill: 0xa0e8ff, venom: 0xa8e050 }[s.k]); if (s.tick <= 0 && s.k !== 'chill') { s.tick = 0.7; this.lose(incoming(s.k === 'burn' ? 3 : 2)); this.flashT = 0.04; } if (s.t <= 0 || !this.alive) { this.ill = null; m.chill = 1; } }
    this.ward -= dt; if (run.celestial > 0) { run.celestial -= dt; if (run.celestial <= 0) { fx.ring(b.x, b.y - 40, 200, 0xffe0a0, 500); audio.play('back'); } if (this.alive) health.mend(3.5 * dt); } this.rush(dt);
    if (mv.dodgePressed && mv.y < -0.5 && d.abilities.step && d.energy >= 12 && m.dodge === 'none' && this.act?.k !== 'hurt' && this.shadowstep()) mv.dodgePressed = false;
    const flame = take('ability'), heal = take('heal'), swap = take('swap');
    const guard = ok && input.isHeld('guard'), chord = heal && guard && input.device === 'pad'; let want: Remedy | null = take('adrenaline') || chord ? 'adrenaline' : null; if (take('medicine') && !want) want = 'medicine';
    if (want) this.remedy(want);

    if (swap && !this.act && d.items.filter((i) => ITEMS[i].kind === 'weapon').length > 1) {
      const ws = d.items.filter((i) => ITEMS[i].kind === 'weapon'); d.equipped.weapon = ws[(ws.indexOf(d.equipped.weapon) + 1) % ws.length]; this.refreshWeapon(); audio.play('ui'); this.combo = 0;
      fx.burst('ember', this.rig.hand.x, this.rig.hand.y, 8, 0xffc070);
    }
    // Dodge cancels anything but being hurt.
    const a = this.act;
    if (mv.dodgePressed && a && (a.k === 'strike' || a.k === 'charge' || a.k === 'guard' || a.k === 'heal' || a.k === 'remedy') && m.dodgeCd <= 0) this.act = null;
    if (m.dodge === 'none' && !this.act && ok) {
      if (this.attackBuf > 0 && !m.wall) this.beginStrike(mv.y > 0.5);
      else if (guard && b.grounded && this.guardCd <= 0) { this.act = { k: 'guard', t: 0 }; audio.play('ui', 0.4, 0.7); }
      else if (flame && d.abilities.slam && !b.grounded && mv.y > 0.5 && d.energy >= 10) { d.energy -= 10; this.slamming = true; b.vx = 0; b.vy = -160; audio.play('charge', 0.8, 1.2); fx.ring(b.x, b.y - 40, 80, 0xffc070, 240); }
      else if (flame && d.abilities.ward && b.grounded && mv.y < -0.5) { if (d.energy >= 24) { d.energy -= 24; this.ward = 7; audio.play('shrine', 0.6, 1.5); fx.ring(b.x, b.y - 42, 90, 0xffc070, 400); fx.burst('ember', b.x, b.y - 42, 22, 0xffb050); } else audio.play('back'); }
      else if (flame && d.abilities.still && b.grounded && mv.y > 0.5) { if (d.energy >= 30) { d.energy -= 30; this.w.slow(4); audio.play('warn', 0.7, 0.5); fx.ring(b.x, b.y - 40, 520, 0xa0c8ff, 900); } else audio.play('back'); }
      else if (flame && d.abilities.flame) { if (d.energy >= run.flameCost) { d.energy -= run.flameCost; this.act = { k: 'cast', t: 0, done: false }; } else { audio.play('back'); fx.burst('dust', b.x + m.facing * 24, b.y - 48, 3, 0x888888); } }
      else if (heal && !chord && b.grounded && d.flasks > 0 && d.hp < run.maxHp) { this.act = { k: 'heal', t: 0, done: false }; }
    }
    if (flame && this.act?.k === 'guard' && d.abilities.celestial && run.charge >= 100) { run.charge = 0; run.celestial = 12; this.act = null; this.invuln = 0.8; audio.play('relic'); audio.play('brazier', 0.8); fx.flash(0xfff0c0, 0.7, 700); fx.ring(b.x, b.y - 40, 420, 0xffe0a0, 800); fx.burst('soul', b.x, b.y - 40, 60, 0xffe8b0); fx.shake(12); for (const s of [-1, 1]) shots.quake(b.x + s * 40, b.y, s, { dmg: 40, crit: false, knock: 400, poise: 60, kind: 'flame', guardBreak: true }, 0.8); }
    this.stepAct(dt, guard, mv.y);
    if (this.slamming) { if (b.grounded || !this.alive || this.act?.k === 'hurt' || m.dodge !== 'none') this.slamming = false; else { b.vx = 0; b.vy = Math.min(1250, b.vy + 5200 * dt); this.invuln = Math.max(this.invuln, 0.05); fx.burst('ember', b.x, b.y - 30, 1, 0xffa040); } }

    const c = this.act;
    m.control = !c ? 1 : c.k === 'strike' ? (b.grounded ? 0 : 0.6) : c.k === 'charge' ? 0.35 : c.k === 'remedy' ? (c.item === 'medicine' ? 0.3 : 0) : c.k === 'cast' && !b.grounded ? 0.5 : 0;
    m.canJump = !c || (c.k === 'strike' && c.t > c.s.dur * c.s.off) || c.k === 'charge';
    m.canDodge = !c || c.k === 'charge';
    if (this.slamming) m.control = 0;
    m.gravityScale = c?.k === 'strike' && !b.grounded && c.s.swing !== 'plunge' && b.vy > -120 ? 0.42 : 1;
    if (mv.jumpPressed && c?.k === 'strike' && m.canJump && b.grounded) this.act = null;
    const slam = this.slamming; m.step(grid, mv, d.abilities, dt); if (slam && b.grounded) this.slam();
    if (c?.k === 'guard' && Math.abs(mv.x) > 0.3) m.facing = mv.x > 0 ? 1 : -1;
    this.onMotor();
    this.thorns();
    if (b.grounded && !b.onOneWay && !this.act && b.floorAhead(grid, 1, 30) && b.floorAhead(grid, -1, 30)) this.safe = { x: b.x, y: b.y };
    this.squash += (1 - this.squash) * Math.min(1, dt * 14);
    this.scarf.step(this.rig.neck.x - m.facing * 2, this.rig.neck.y + 4, m.facing, -b.vx * 0.5, dt);
  }

  private onMotor() {
    const { fx } = this.w, m = this.motor, b = m.body;
    for (const e of m.events) switch (e) {
      case 'jump': audio.play('jump'); fx.burst('dust', b.x, b.y, 5, 0xb8d0c8); this.squash = 1.16; break;
      case 'walljump': audio.play('jump', 1, 1.15); fx.burst('dust', b.x - m.facing * 14, b.y - 30, 6, 0xb8d0c8); this.squash = 1.14; break;
      case 'double': audio.play('double'); fx.ring(b.x, b.y - 8, 60, 0xffc070); fx.burst('ember', b.x, b.y - 6, 14, 0xffb050); this.squash = 1.2; break;
      case 'land': if (m.fallSpeed > 300) { audio.play('land', clamp(m.fallSpeed / 900, 0.3, 1)); fx.burst('dust', b.x, b.y, 7, 0xb8d0c8); this.squash = m.fallSpeed > 800 ? 0.76 : 0.87; this.landT = 0.12; if (this.act?.k === 'strike' && this.act.s.swing === 'plunge') { fx.shake(6); audio.play('slam', 0.5, 1.3); } } break;
      case 'roll': audio.play('roll'); fx.burst('dust', b.x, b.y, 5, 0xb8d0c8); break;
      case 'dash': audio.play('dash'); fx.sprite('thrust', b.x, b.y - 40, { rot: m.facing > 0 ? 0 : Math.PI, sx: 0.9, sy: 0.9, tint: 0xffb060, ms: 220 }); break;
    }
    if (b.grounded && Math.abs(b.vx) > 60 && m.dodge === 'none') { this.stepPh += Math.abs(b.vx) / 120 / 74; if (this.stepPh > 1) { this.stepPh -= 1; const wet = this.w.grid.atPx(b.x, b.y - 6) === Cell.Water; audio.play(wet ? 'step_wet' : b.onOneWay && this.footing === 'step' ? 'step_wood' : this.footing, 0.7, this.stepPh > 0.5 ? 1.06 : 0.97); if (Math.abs(b.vx) > 240) fx.burst('dust', b.x - m.facing * 8, b.y, 1, 0xa8c0b8); } }
    if (m.wall && b.vy > -10 && Math.random() < 0.08) fx.burst('dust', b.x + m.wall * 15, b.y - 40, 1, 0xb8d0c8);
  }

  /** Slips a short way through the air, and through bars. Never through walls or sealed gates. */
  private shadowstep(): boolean {
    const { grid, fx } = this.w, b = this.body, dir = Math.abs(this.w.input.x) > 0.2 ? Math.sign(this.w.input.x) : this.facing, top = Math.floor((b.y - b.h + 2) / TILE), bot = Math.floor((b.y - 2) / TILE); let best = 0;
    const cell = (px: number): 'open' | 'bars' | 'wall' => { const cx = Math.floor(px / TILE); let r: 'open' | 'bars' = 'open'; for (let cy = top; cy <= bot; cy++) if (grid.at(cx, cy) === Cell.Solid) { if (grid.phase.has(cy * grid.w + cx)) r = 'bars'; else return 'wall'; } return r; };
    for (let n = 6; n <= 270; n += 6) { const lead = cell(b.x + dir * (n + b.w / 2)); if (lead === 'wall') break; if (lead === 'open' && cell(b.x + dir * n) === 'open' && cell(b.x + dir * (n - b.w / 2)) === 'open') best = n; }
    if (best < 40) return false; run.data.energy -= 12; fx.burst('soul', b.x, b.y - 40, 20, 0xa080ff); fx.sprite('thrust', b.x + (dir * best) / 2, b.y - 42, { rot: dir > 0 ? 0 : Math.PI, sx: best / 230, sy: 1.1, tint: 0xa080ff, ms: 260 });
    b.x += dir * best; b.vx = dir * 200; b.vy = Math.min(b.vy, 0); this.act = null; this.motor.facing = dir as 1 | -1; this.motor.dodgeCd = 0.3; this.invuln = Math.max(this.invuln, 0.28); audio.play('dash', 1, 1.4); fx.burst('soul', b.x, b.y - 40, 20, 0xa080ff); this.scarf.reset(b.x, b.y - 60); return true;
  }
  /** Harm from the air itself: no knockback, and rolling does not help. */
  scald(n: number) { if (!this.alive || this.frozen) return; this.w.futile('blight'); this.flashT = 0.08; audio.play('hurt', 0.5, 1.3); this.w.fx.burst('ember', this.body.x, this.body.y - 40, 8, 0xd060e0); this.lose(incoming(n)); }
  /** Guardian's Weight: shatters cracked floors and throws a wave each way. */
  private slam() {
    this.slamming = false; const { fx, shots, foes } = this.w, b = this.body, dmg = Math.round(run.attackPower('sword') * 1.6), hit = { dmg, crit: false, knock: 300, poise: 50, kind: 'slam' as const, guardBreak: true };
    audio.play('slam'); fx.shake(15); fx.burst('shard', b.x, b.y, 18, 0x5a5248); fx.burst('dust', b.x, b.y, 14, 0xd8c8a8); fx.ring(b.x, b.y - 10, 170, 0xffb060); this.squash = 0.7; this.invuln = Math.max(this.invuln, 0.15);
    for (const f of [...foes]) if (f.alive && f.hurtRects().some((r) => overlap(r, { x: b.x - 80, y: b.y - 60, w: 160, h: 80 }))) f.takeHit({ ...hit, x: f.body.x, y: f.body.cy, dir: Math.sign(f.body.x - b.x) || 1 });
    for (const s of [-1, 1]) shots.quake(b.x + s * 60, b.y, s, { ...hit, dmg: Math.round(dmg * 0.6) }, 0.5);
  }
  private beginStrike(down: boolean) {
    const m = this.motor, b = m.body, w = this.wd, { fx } = this.w; this.attackBuf = 0;
    const air = !b.grounded, plunge = air && down && !w.ranged;
    const victim = !air && FINISH[w.id] ? this.helpless() : null;
    if (victim) { // a finishing blow
      const s = FINISH[w.id], vx = victim.hurtRects()[0]; this.spent.set(victim, this.t); m.facing = vx.x + vx.w / 2 >= b.x ? 1 : -1; this.act = { k: 'strike', s, t: 0, hit: new Set(), fired: false, combo: w.chain.length - 1, charged: true, swung: false, victim }; b.vx = m.facing * s.lunge * 0.6; this.invuln = Math.max(this.invuln, s.dur + 0.15); audio.play('charge', 0.7, 1.4); fx.flash(0xfff0d0, 0.16, 160); const cam = this.w.scene.cameras.main; if (fx.shakeOn) { cam.zoomTo(1.14, 130, 'Quad.easeOut', true); this.w.after(s.dur * 0.85, () => cam.zoomTo(1, 260, 'Quad.easeInOut', true)); } return;
    }
    const answer = w.id === 'sword' && !air && this.riposte > 0, s = plunge ? w.plunge : air ? w.air : answer ? RIPOSTE : w.chain[this.combo % w.chain.length]; if (answer) { this.riposte = 0; fx.number(b.x, b.y - 104, 'Riposte', '#ffe6a8'); audio.play('parry', 0.4, 1.4); }
    this.act = { k: 'strike', s, t: 0, hit: new Set(), fired: false, combo: this.combo, charged: false, swung: false }; if (answer) this.invuln = Math.max(this.invuln, 0.34);
    if (Math.abs(this.w.input.x) > 0.3) m.facing = this.w.input.x > 0 ? 1 : -1;
    if (s.lunge && !air) b.vx = m.facing * s.lunge * (Math.abs(this.w.input.x) > 0.3 ? 1.3 : 0.7);
    if (plunge) b.vy = 760;
  }

  private stepAct(dt: number, guard: boolean, ay: number) {
    const a = this.act; if (!a) return;
    const { fx, input, shots } = this.w, m = this.motor, b = m.body, d = run.data; a.t += dt * (a.k === 'strike' && !a.victim ? 1 + this.frenzy * 0.75 : 1);
    switch (a.k) {
      case 'strike': {
        if (a.s.multi && a.t / a.s.dur > a.s.on) { const n = Math.floor(((a.t / a.s.dur - a.s.on) / (a.s.off - a.s.on)) * a.s.multi); if (n !== a.beat && n < a.s.multi) { a.beat = n; a.hit.clear(); audio.play('swing', 0.7, 1.35); this.slashFx({ ...a.s, swing: n % 2 ? 'up' : 'down' }, false); } }
        const p = a.t / a.s.dur, heavy = this.wd.id === 'greatsword' || a.charged || a.s === RIPOSTE;
        if (!a.swung && p > a.s.on * 0.7) { a.swung = true; if (a.charged && !a.victim && !this.wd.ranged && b.grounded && (run.skill('sunder') || this.wd.id === 'greatsword')) shots.quake(b.x + m.facing * 50, b.y, m.facing, { dmg: Math.round(run.attackPower(this.wd.id) * 0.9), crit: false, knock: 160, poise: 18, kind: 'flame', guardBreak: false }, 0.65); if (a.s.swing !== 'shoot' && !a.s.multi) { audio.play(heavy ? 'swingHeavy' : 'swing', 1, a.s.swing === 'up' ? 1.12 : 1); this.slashFx(a.s, heavy); } if (a.s.lift && b.grounded) { b.vy = -a.s.lift; b.grounded = false; } }
        if (a.s.swing === 'shoot') { if (!a.fired && p >= a.s.on) { a.fired = true; this.loose(a.s, a.charged, a.sharp); } }
        else if (p >= a.s.on && p <= a.s.off) this.hitScan(a);
        if (a.s.swing === 'plunge') { if (b.grounded && p > 0.3) a.t = Math.max(a.t, a.s.dur * 0.9); else if (!b.grounded && p > a.s.off - 0.05) a.t = a.s.dur * (a.s.off - 0.05); }
        const chain = this.wd.chain.length;
        const next = () => { this.combo = (a.combo + 1) % chain; this.comboT = this.wd.chainWindow; };
        if (this.attackBuf > 0 && p > a.s.off && a.s.swing !== 'plunge' && !a.charged) { next(); this.act = null; this.beginStrike(ay > 0.5); return; }
        if (p >= 1) { next(); this.act = null; if (input.isHeld('attack') && !this.frozen && a.s.swing !== 'plunge' && !a.charged) this.act = { k: 'charge', t: 0, rang: false }; }
        break;
      }
      case 'charge': {
        const T = this.wd.chargeTime * (run.skill('breath') ? 0.65 : 1);
        if (Math.random() < 0.25) fx.burst('ember', this.rig.tip.x, this.rig.tip.y, 1, 0xffb050);
        if (a.t > 0.08) fx.light.flash(b.x, b.y - 50, 120 + 160 * Math.min(1, a.t / T), 0xff9a40, 0.4);
        if (!a.rang && a.t >= T) { a.rang = true; audio.play('charge', 0.8); fx.ring(this.rig.hand.x, this.rig.hand.y, 70, 0xffd080, 240); this.flashT = 0.07; }
        if (!input.isHeld('attack') || this.frozen) {
          if (a.t >= T) { const s = this.wd.charged; const sharp = this.wd.id === 'bow' && a.t < T + 0.17; if (sharp) { fx.number(b.x, b.y - 104, 'Perfect', '#e8ffd0'); audio.play('parry', 0.5, 1.7); } this.act = { k: 'strike', s, t: 0, hit: new Set(), fired: false, combo: this.wd.chain.length - 1, charged: true, swung: false, sharp }; b.vx = m.facing * s.lunge; }
          else this.act = null;
        }
        break;
      }
      case 'guard': if (!guard || !b.grounded) { this.act = null; this.guardCd = 0.12; } else if (this.attackBuf > 0) { this.act = null; } break;
      case 'cast':
        if (!b.grounded) b.vy = Math.min(b.vy, 40);
        if (!a.done && a.t > 0.12) { a.done = true; audio.play('flame'); const { dmg, crit } = playerDamage(flameDamage(), 1, false), h = { dmg, crit, knock: 180, poise: 20, kind: 'flame' as const, guardBreak: false }; shots.flame(b.x + m.facing * 34, b.y - 50, m.facing, h); if (run.skill('twin')) this.w.after(0.13, () => { if (this.alive) shots.flame(b.x + m.facing * 34, b.y - 50, m.facing, { ...h, dmg: Math.round(dmg * 0.6) }); }); fx.burst('ember', b.x + m.facing * 30, b.y - 50, 12, 0xff9a40); b.vx -= m.facing * 120; fx.shake(3); }
        if (a.t > 0.34) this.act = null; break;
      case 'heal':
        if (Math.random() < 0.3) fx.burst('soul', b.x + rnd(-20, 20), b.y - rnd(0, 20), 1, 0xffc070);
        if (!a.done && a.t > this.healT * 0.72) { a.done = true; d.flasks--; const h = Math.round(run.maxHp * (run.skill('deep') ? 0.63 : 0.42)); health.mend(h); audio.play('heal'); fx.number(b.x, b.y - 90, `+${h}`, '#9df0b0'); fx.ring(b.x, b.y - 40, 110, 0xffc070, 500); fx.burst('soul', b.x, b.y - 40, 24, 0xffd090); }
        if (a.t > this.healT) this.act = null; break;
      case 'remedy': {
        const R = SURVIVAL[a.item], p = a.t / R.time;
        if (a.item === 'adrenaline') { if (!a.clicked && p > R.at - 0.06) { a.clicked = true; audio.play('inject'); } } else if (!a.clicked && p > 0.2) { a.clicked = true; audio.play('linen'); }
        if (!a.done && p >= R.at) {
          a.done = true; const r = health.use(a.item); if (!r) { this.act = null; break; }
          bus.emit('remedy:used', { item: a.item, ...r }); this.beat = 0;
          if (a.item === 'medicine') { audio.play('heal', 0.5, 1.2); fx.number(b.x, b.y - 96, `+${Math.max(1, Math.round(r.gave))}`, '#a8f0c0', true); fx.burst('soul', b.x, b.y - 44, 12, 0xa8f0c0); }
          else { audio.play('surge'); fx.number(b.x, b.y - 100, `${Math.round(r.now)} health`, '#ffc46a', true); fx.ring(b.x, b.y - 44, 190, 0xffa040, 600); fx.burst('ember', b.x, b.y - 44, 30, 0xffa040); fx.light.flash(b.x, b.y - 46, 420, 0xffa040, 0.8); }
        }
        if (p >= 1) { this.act = null; this.rested = R.cooldown; } break;
      }
      case 'hurt': if (a.t > 0.3) this.act = null; break;
      case 'rest': if (a.t > 0.4 && (Math.abs(input.x) > 0.3 || input.isHeld('jump') || input.isHeld('attack')) && !this.frozen) this.act = null; break;
      case 'dead': break;
    }
  }

  private slashFx(s: Strike, heavy: boolean) {
    const { fx } = this.w, b = this.body, f = this.facing, R = (s.box[2] + (heavy ? 26 : 14)) / 120, tint = heavy ? 0xffc27a : 0xffe6c0;
    if (s.swing === 'thrust') { fx.sprite('thrust', b.x + f * 74, b.y - 50, { rot: f > 0 ? 0 : Math.PI, sx: 0.62, sy: 0.7, tint, ms: 170, to: { x: b.x + f * 98, scaleY: 0.1 } }); return; }
    if (s.swing === 'plunge') { fx.sprite('thrust', b.x, b.y + 6, { rot: Math.PI / 2, sx: 0.44, sy: 0.9, tint, ms: 220 }); return; }
    const up = s.swing === 'up';
    const im = fx.sprite('slash', b.x + f * 10, b.y - (heavy ? 58 : 50), { rot: (up ? 0.7 : -0.6) * f, sx: R, sy: R * 0.88, tint, ms: heavy ? 230 : 170, a: 0.95, to: { rotation: (up ? -0.35 : 0.4) * f } });
    im.setFlipX(f < 0).setFlipY(up).setTint(TRAIL[this.wd.id]).setAlpha(0.6);
    fx.light.flash(b.x + f * 50, b.y - 50, 180, 0xffc890, 0.5);
  }

  private hitScan(a: Extract<Act, { k: 'strike' }>) {
    const { foes, fx } = this.w, b = this.body, f = this.facing, [bx, by, bw, bh] = a.s.box;
    const box: Rect = { x: f > 0 ? b.x + bx : b.x - bx - bw, y: b.y + by, w: bw, h: bh }, id = this.wd.id;
    for (const e of foes) {
      if (!e.alive || a.hit.has(e) || (a.victim && e !== a.victim)) continue;
      const r = e.hurtRects().find((q) => overlap(q, box)); if (!r) continue; a.hit.add(e);
      const o = e as Foe & { open?: boolean; facing?: number }, last = run.skill('follow') && !a.charged && a.s === this.wd.chain[this.wd.chain.length - 1], behind = run.skill('back') && o.facing === f, tip = id === 'spear' && !a.victim && a.s.swing === 'thrust' && Math.abs((f > 0 ? r.x : r.x + r.w) - b.x) > bw * 0.5; if (a.victim) (e as Foe & { spend?(): void }).spend?.();
      const { dmg, crit } = playerDamage(run.attackPower(id), a.s.mult * (last ? 1.4 : 1) * (behind ? 1.5 : 1) * (tip ? 1.25 : 1), o.open === true || this.ghost > 0 || tip || !!a.victim); this.ghost = 0;
      const x = clamp(b.x + f * (bx + bw * 0.62), r.x + 4, r.x + r.w - 4), y = clamp(b.y + by + bh * 0.5, r.y + 6, r.y + r.h - 6);
      const res = e.takeHit({ dmg, crit, dir: f, knock: a.s.knock, poise: a.s.poise * (last ? 2 : 1), kind: a.s.swing === 'plunge' ? 'plunge' : 'melee', guardBreak: this.wd.guardBreak || a.charged || a.s === RIPOSTE, x, y, lift: a.s.lift });
      if (res === 'blocked') this.w.futile('shield');
      if (res === 'immune') continue;
      if (res === 'hit') { if (id === 'twins') { this.frenzy = Math.min(1, this.frenzy + 0.14); this.frenzyT = 1.5; } else if (id === 'greatsword') audio.play('slam', 0.3, 1.7); else if (id === 'spear') audio.play('spike', tip ? 0.5 : 0.25, 1.5); if (tip) fx.ring(x, y, 60, 0xa8d4ff, 220); if (a.victim) { fx.ring(x, y, 190, 0xfff0c0, 420); fx.burst('spark', x, y, 26, 0xffe6b0, f); fx.burst('soul', x, y, 14, 0xffd890); if (!e.alive) { const d = run.data; health.mend(Math.round(run.maxHp * 0.05)); d.energy = Math.min(run.maxEnergy, d.energy + 10); fx.shake(6); } } }
      if (res === 'hit') this.rise(a.charged || !!a.victim ? 2 : 1);
      if (res === 'hit') { if (run.data.abilities.celestial && run.celestial <= 0) run.charge = Math.min(100, run.charge + (a.charged ? 9 : 4) * (this.wd.id === 'twins' ? 0.6 : 1)); run.data.energy = Math.min(run.maxEnergy, run.data.energy + (a.charged ? 7 : 4) + run.flowTier); fx.stop(a.s.stop * (crit ? 1.4 : 1)); fx.shake(a.s.shake * (crit ? 1.4 : 1)); }
      if (a.s.swing === 'plunge') { b.vy = -660; b.grounded = false; this.motor.usedDouble = false; this.motor.usedDash = false; this.act = null; return; }
      if (b.grounded) b.vx = -f * (res === 'blocked' ? 210 : 40);
    }
  }
  private loose(s: Strike, charged: boolean, sharp = false) {
    const { shots, fx } = this.w, b = this.body, f = this.facing, { dmg, crit } = playerDamage(run.attackPower(this.wd.id), s.mult * (sharp ? 1.35 : 1), this.ghost > 0 || sharp); this.ghost = 0;
    if (this.wd.id === 'staff') { const big = charged && run.data.energy >= 14; if (big) run.data.energy -= 14; audio.play(big ? 'flame' : 'double', big ? 1 : 0.6, big ? 0.7 : 1.4); shots.orb(b.x + f * 44, b.y - 58, f, { dmg, crit, knock: s.knock, poise: s.poise, kind: 'arrow', guardBreak: big }, big); if (!big && ++this.casts % 3 === 0) for (const v of [-190, 130]) shots.orb(b.x + f * 40, b.y - 58, f, { dmg: Math.max(1, Math.round(dmg * 0.6)), crit: false, knock: s.knock * 0.6, poise: s.poise * 0.5, kind: 'arrow', guardBreak: false }, false, v); b.vx += f * s.lunge; if (big) fx.shake(5); return; }
   
    audio.play('arrow', 1, charged ? 0.75 : 1); shots.arrow(b.x + f * 30, b.y - 53, f, { dmg, crit, knock: s.knock, poise: s.poise, kind: 'arrow', guardBreak: charged }, charged, this.w.input.y < -0.45 ? 0.62 : this.w.input.y > 0.45 && !b.grounded ? -0.62 : 0);
    b.vx += f * s.lunge; if (charged) { fx.shake(s.shake); fx.ring(b.x + f * 40, b.y - 53, 60, 0xe8ffd0, 200); }
  }

  takeBlow(o: Blow): BlowResult {
    if (!this.alive || this.frozen) return 'evaded';
    const { fx } = this.w, m = this.motor, b = m.body, d = run.data;
    if (m.invulnerable && this.invuln <= 0) { if (run.skill('ghost') && this.ghost <= 0) fx.burst('ember', b.x, b.y - 40, 10, 0xd79bff); this.ghost = run.skill('ghost') ? 1 : 0; if (run.skill('slip')) this.w.slow(1.1); }
    if (this.invuln > 0 || m.invulnerable) return 'evaded';
    const dir = b.x >= o.x ? 1 : -1, facing = m.facing === -dir;
    if (this.act?.k === 'guard' && facing) {
      const hx = b.x + m.facing * 26, hy = b.y - 52;
      if (this.act.t < run.rules.parryWindow * (run.skill('patient') ? 1.4 : 1) && o.parryable) {
        audio.play('parry'); fx.stop(0.13); fx.shake(7); fx.flash(0xfff0d0, 0.28, 160); fx.ring(hx, hy, 150, 0xffe0a0); fx.burst('spark', hx, hy, 26, 0xffe6b0, m.facing); fx.light.flash(hx, hy, 420, 0xffe0a0, 1);
        d.energy = Math.min(run.maxEnergy, d.energy + 14); this.invuln = 0.35; this.act.t = 0; this.riposte = 0.7; this.rise(3); o.source?.onParried(); return 'parried';
      }
      const cost = o.dmg * (run.skill('patient') ? 0.45 : 0.9);
      if (d.energy >= cost) { d.energy -= cost; audio.play('block'); fx.burst('spark', hx, hy, 8, 0xc8d8f0, m.facing); fx.shake(3); b.vx = dir * o.knock * 0.7; this.invuln = 0.12; this.riposte = 0.55; this.lose(Math.round(incoming(o.dmg) * 0.15)); return 'blocked'; }
      audio.play('wall', 0.6); fx.number(b.x, b.y - 96, 'Guard broken', '#ff9a8a'); d.energy = 0;
    }
    if (this.ward > 0) { this.ward = 0; this.invuln = 0.6; audio.play('block', 1, 1.4); fx.ring(b.x, b.y - 42, 130, 0xffb860); fx.burst('ember', b.x, b.y - 42, 26, 0xffb050); b.vx = dir * o.knock * 0.4; return 'blocked'; }
    if (o.effect) this.afflict(o.effect);
    if (this.act?.k === 'strike' && this.wd.id === 'greatsword' && !o.breaks && o.dmg < run.maxHp * 0.3) { const n = Math.round(incoming(o.dmg) * 0.65); if (health.effective > n) { audio.play('block', 0.7, 0.8); audio.play('hurt', 0.4); fx.burst('spark', b.x, b.y - 46, 10, 0xc8d8c0, -dir); this.flashT = 0.08; this.invuln = 0.5; this.lose(n); return 'hit'; } }
    this.hurt(incoming(o.dmg)); b.vx = dir * o.knock; b.vy = -270; b.grounded = false; m.facing = -dir as 1 | -1; return 'hit';
  }
  /** Starts a treatment. Nothing leaves the bag until it takes hold, so a treatment that is broken off costs nothing. */
  private remedy(k: Remedy) {
    const { fx } = this.w, b = this.body, a = this.act; if (!this.alive || this.frozen || a?.k === 'remedy' || this.rested > 0) return;
    if ((a && a.k !== 'guard') || !b.grounded || this.motor.dodge !== 'none') return;
    const no = health.refuse(k); if (no) { audio.play('back'); fx.number(b.x, b.y - 96, no, '#c8c0b0'); this.rested = 0.3; return; }
    this.act = { k: 'remedy', item: k, t: 0, done: false, clicked: false }; this.combo = 0; this.attackBuf = 0; b.vx *= 0.3; audio.play('linen', 0.5, 1.4); if (k === 'adrenaline') this.w.slow(SURVIVAL.adrenaline.slow, true);
  }
  /** The sound of the ground here. */
  footing = 'step';
  private rested = 0; private beat = 0; private breath = 0; private held: Remedy | null = null; private backIm!: Phaser.GameObjects.Image;
  /** While the bonus lasts: a heartbeat that slows as it runs out, and hard breathing under it. */
  private rush(dt: number) {
    this.ebb(dt); this.rested -= dt; const had = run.data.bonus > 0; health.tick(dt); if (!had || !this.alive) return;
    if (run.data.bonus <= 0) { audio.play('back', 0.6, 0.7); return; } const k = Math.min(1, health.left / 20);
    this.beat -= dt; if (this.beat <= 0) { this.beat = 1.02 - 0.42 * k; audio.play('heart', 0.35 + 0.35 * k); } this.breath -= dt; if (this.breath <= 0) { this.breath = 2.7 - 0.8 * k; audio.play('breath', 0.16 + 0.12 * k); }
    if (Math.random() < dt * 9 * k) this.w.fx.burst('ember', this.body.x + rnd(-14, 14), this.body.y - rnd(10, 74), 1, 0xffb050);
  }
  /** The weapon goes over the shoulder while the hands are busy, and comes back however the treatment ends. */
  private hands() {
    const a = this.act, T = a?.k === 'remedy' ? SURVIVAL[a.item].time : 0, want = a?.k === 'remedy' && a.t > 0.24 && a.t < T - 0.2 ? a.item : null, f = this.motor.facing;
    if (want !== this.held) { if (this.held && a?.k !== 'remedy' && this.alive && this.lost) this.w.fx.number(this.body.x, this.body.y - 100, 'Broken off', '#c8c0b0'); this.held = want; if (want) this.rig.setWeapon(`wp_${want}`); else this.refreshWeapon(); }
    this.lost = a?.k === 'remedy' && !a.done; this.backIm.setVisible(!!this.held); if (this.held) this.backIm.setTexture(`wp_${run.data.equipped.weapon}`).setPosition(this.rig.neck.x - f * 9, this.rig.neck.y - 4).setScale(0.345 * f, 0.345).setRotation(0.5 * f);
  }
  private lost = false;
  /** Landing blows without being hit builds flow: three steps, each hitting harder and giving back more energy. A parry counts for three. */
  private rise(n: number) {
    const was = run.flowTier; run.flow = Math.min(FLOW.full, run.flow + n * (this.wd.id === 'twins' ? 0.6 : this.wd.id === 'greatsword' ? 1.5 : 1)); this.flowT = FLOW.keep; const { fx } = this.w, b = this.body;
    if (run.flowTier > was && !run.has('told_flow')) { run.set('told_flow'); bus.emit('toast', { text: 'Flow', sub: 'Keep landing blows without being hit: each step hits harder' }); }
    if (run.flowTier > was) { audio.play('flow', 0.7, 0.84 + run.flowTier * 0.16); fx.ring(b.x, b.y - 44, 90 + run.flowTier * 30, 0x9fe8ff, 340); fx.number(b.x, b.y - 118, ['', 'Flow', 'Deep flow', 'Full flow'][run.flowTier], '#b8f0ff', run.flowTier === 3); }
  }
  private flowT = 0;
  private ebb(dt: number) { if (run.flow <= 0) return; this.flowT -= dt; if (this.flowT <= 0) run.flow = Math.max(0, run.flow - dt * 5); if (run.flowTier && this.act?.k === 'strike' && Math.random() < 0.16 * run.flowTier) this.w.fx.burst('ember', this.rig.tip.x, this.rig.tip.y, 1, 0x9fe8ff); }
  private lose(n: number) { if (n > 4) run.flow = Math.max(0, run.flow - (this.act?.k === 'guard' ? 1.5 : FLOW.full)); if (health.hurt(n)) this.fall(); }
  private hurt(n: number) {
    const { fx } = this.w, b = this.body; this.motor.cancelDodge(); this.act = { k: 'hurt', t: 0 }; this.invuln = 0.95; this.flashT = 0.1;
    audio.play('hurt'); fx.stop(0.07); fx.shake(9); fx.flash(0xb01838, 0.26, 240); fx.burst('ember', b.x, b.y - 44, 18, 0xff7040); this.lose(n);
  }
  private fall() {
    const { fx } = this.w, b = this.body;
    if (this.revived < (run.rules.reviveOnce ? 1 : 0) + (run.skill('last') ? 1 : 0)) { this.revived++; run.data.hp = Math.round(run.maxHp * (run.rules.reviveOnce ? 0.5 : 0.34)); this.invuln = 2; fx.flash(0xffc070, 0.6, 700); fx.ring(b.x, b.y - 40, 260, 0xffb050, 700); audio.play('brazier'); bus.emit('toast', { text: 'The Flame refuses to go out' }); return; }
    run.data.hp = 0; this.act = { k: 'dead', t: 0 }; audio.play('death'); fx.stop(0.2); fx.burst('soul', b.x, b.y - 40, 50, 0xffa050); this.w.onPlayerDeath();
  }
  private thorns() {
    const b = this.body, { grid, scene, after } = this.w; if (!this.alive || this.thornT > 0) return;
    const l = Math.floor((b.x - 10) / TILE), r = Math.floor((b.x + 10) / TILE), cy = Math.floor((b.y - 8) / TILE); let on = false;
    for (let x = l; x <= r; x++) if (grid.at(x, cy) === Cell.Thorns) on = true;
    if (!on || (run.data.abilities.cinder && this.lava)) return; if (this.lava) this.afflict('burn'); this.thornT = 1; this.w.futile('thorns'); this.hurt(incoming(12)); if (!this.alive) return;
    this.frozen = true; const cam = scene.cameras.main; cam.fadeOut(170, 6, 4, 12);
    after(0.23, () => { b.ride = null; b.x = this.safe.x; b.y = this.safe.y; b.vx = b.vy = 0; this.act = null; this.frozen = false; this.invuln = 1.2; cam.fadeIn(260, 6, 4, 12); });
  }
  /** Touched by melt that moves. It throws you up rather than swallowing you. */
  surged(n: number) { const b = this.body; if (!this.alive || this.thornT > 0 || this.frozen || run.data.abilities.cinder) return; this.thornT = 0.9; this.afflict('burn'); this.w.futile('surge'); this.hurt(incoming(n)); b.ride = null; b.vy = -1000; b.grounded = false; this.motor.usedDouble = false; }
  rest() { this.act = { k: 'rest', t: 0 }; this.body.vx = 0; }
  place(x: number, y: number, dir: 1 | -1) { const b = this.body; b.ride = null; b.x = x; b.y = y; b.vx = b.vy = 0; this.motor.facing = dir; this.safe = { x, y }; this.scarf.reset(x, y - 60); }

  private strikePose(s: Strike, p: number): Pose {
    const staff = this.wd.id === 'staff'; let q: Pose;
    if (s.swing === 'flurry') { const n = ((p - s.on) / (s.off - s.on)) * (s.multi ?? 1), k = Math.max(0, n) % 2; q = swingPose(k < 1 ? 'down' : 'up', 0.2 + (k % 1) * 0.5, 0.25, 0.6); } else q = swingPose(staff ? 'thrust' : s.swing, p, s.on, s.off);
    return this.wd.id === 'twins' && s.swing !== 'plunge' ? { ...q, ab: q.af - 34, eb: q.ef + 6 } : q;
  }
  private targetPose(dt: number): [Pose, number] {
    const m = this.motor, b = m.body, a = this.act, sp = Math.abs(b.vx);
    if (a) switch (a.k) {
      case 'strike': return [this.strikePose(a.s, a.t / a.s.dur), 60];
      case 'charge': { const j = Math.sin(this.t * 60) * Math.min(1, a.t * 2) * 1.6; const q = this.wd.id === 'staff' || this.wd.id === 'spear' ? SWINGS.thrust[0] : SWINGS[this.wd.ranged ? 'shoot' : 'down'][this.wd.ranged ? 1 : 0]; return [{ ...q, t: q.t + j, y: 5, af: q.af + j }, 16]; }
      case 'guard': return [pose({ t: -5, h: 4, af: 64, ef: 62, w: 50, ab: 44, eb: 80, lf: 24, kf: 24, lb: -20, kb: 14, y: 4 }), 38];
      case 'cast': return [a.t < 0.12 ? pose({ t: -12, af: -20, ef: 60, ab: -40, eb: 60, lf: 20, lb: -18 }) : pose({ t: 16, ab: 92, eb: 2, af: -34, ef: 24, w: 10, lf: 32, kf: 22, lb: -30, y: 3 }), 40];
      case 'heal': return [pose({ t: 14, h: 16 - (a.done ? 30 : 0), af: 58, ef: 92, w: -100, ab: 56, eb: 90, lf: 84, kf: 96, lb: -14, kb: 84, y: 15 }), 16];
      case 'remedy': {
        const T = SURVIVAL[a.item].time, p = a.t / T, away = pose({ t: 6, h: 6, af: 158, ef: 70, w: 30, ab: 20, eb: 40, lf: 16, kf: 14, lb: -12, y: 2 }); if (a.t < 0.24 || a.t > T - 0.2) return [away, 22];
        if (a.item === 'medicine') { const s = p > 0.24 && p < 0.86 ? Math.sin((p - 0.24) * 34) : 0; return [pose({ t: 14, h: 24, af: 44 + s * 13, ef: 74 + s * 12, w: 20, ab: 44, eb: 66, lf: 26, kf: 34, lb: -16, kb: 26, y: 5 }), 20]; }
        const at = SURVIVAL.adrenaline.at; if (p < at - 0.09) return [pose({ t: 2, h: 18, af: 96, ef: 64, w: 20, ab: 40, eb: 70, lf: 22, kf: 20, lb: -18, kb: 14, y: 3 }), 14];
        if (p < at + 0.14) return [pose({ t: 16, h: 28, af: 50, ef: 82, w: 16, ab: 42, eb: 68, lf: 26, kf: 32, lb: -18, kb: 24, y: 6 }), 46];
        return [pose({ t: -10, h: -20, af: 20, ef: 30, w: 10, ab: -26, eb: 40, lf: 18, kf: 10, lb: -20, kb: 10, y: 0 }), 12];
      }
      case 'hurt': return [pose({ t: -28, h: -16, af: -40, ef: 40, ab: 70, eb: 20, lf: 34, kf: 40, lb: -10, kb: 40, rot: -12 }), 34];
      case 'rest': return [pose({ t: 12, h: 14, af: 30, ef: 50, w: 10, ab: 40, eb: 40, lf: 88, kf: 92, lb: -4, kb: 92, y: 17 }), 9];
      case 'dead': return [keyed([[0, pose({ t: -20, rot: -8 })], [0.35, pose({ t: 26, h: 30, af: 10, ab: 10, lf: 70, kf: 110, lb: 20, kb: 100, y: 18 })], [0.95, pose({ t: 10, h: 10, af: 60, ef: 10, ab: 40, lf: 20, kf: 10, lb: 6, kb: 14, rot: 84, y: 30 })]], a.t), 20];
    }
    if (m.dodge === 'roll') return [pose({ t: 46, h: 34, af: 80, ef: 96, w: -120, ab: 70, eb: 100, lf: 104, kf: 128, lb: 84, kb: 124, y: 9, rot: (m.dodgeT / 0.36) * 360 }), 90];
    if (m.dodge === 'dash') return [pose({ t: 48, h: -34, af: -70, ef: 10, w: 0, ab: -84, eb: 10, lf: 10, kf: 40, lb: -62, kb: 16, rot: 12 }), 60];
    if (m.wall) { const c = b.vy < -50 ? Math.sin(this.t * 13) * 26 : b.vy > 100 ? 0 : 8; return [pose({ t: -2, h: -12, af: 142 + c, ef: 24, w: -160, ab: 118 - c, eb: 40, lf: 62 - c, kf: 78, lb: 22 + c, kb: 62, x: 4 }), 26]; }
    if (this.slamming) return [pose({ t: 24, h: 20, af: 24, ef: 10, w: -30, ab: 20, eb: 10, lf: 70, kf: 120, lb: 50, kb: 120, y: 4 }), 40];
    if (m.gliding) return [pose({ t: 14, h: -10, af: 140, ef: 10, w: -20, ab: 146, eb: 12, lf: 16 + Math.sin(this.t * 4) * 6, kf: 22, lb: 0, kb: 30 }), 14];
    if (!b.grounded) {
      if (m.usedDouble && b.vy < -120) return [pose({ t: 14, h: 0, af: 150, ef: 10, w: 0, ab: -120, eb: 10, lf: 76, kf: 100, lb: 20, kb: 90 }), 26];
      return b.vy < 0 ? [pose({ t: 9, h: 6, af: 56, ef: 30, w: 0, ab: -52, eb: 26, lf: 62, kf: 82, lb: -22, kb: 34 }), 24] : [pose({ t: -3, h: -12, af: 100, ef: 24, w: 10, ab: -96, eb: 20, lf: 32, kf: 46, lb: -16, kb: 44 }), 13];
    }
    if (this.landT > 0) return [pose({ t: 22, h: 8, af: 26, ef: 40, ab: -26, eb: 40, lf: 48, kf: 74, lb: -8, kb: 62, y: 11 }), 44];
    if (sp > 24) { this.anim += (sp * dt) / 26; return [runPose(this.anim, clamp((sp - 60) / 230, 0, 1)), 32]; }
    return [idlePose(this.t, REST), 13];
  }

  render(dt: number) {
    const m = this.motor, b = m.body, [p, rate] = this.targetPose(dt), a = this.act;
    if (m.dodge === 'roll') { this.rig.cur = { ...this.rig.cur, rot: p.rot }; } else if (this.rig.cur.rot > 180) this.rig.cur.rot -= 360;
    this.rig.toward(p, rate, dt); this.rig.apply(b.x, b.y + 1, m.facing, this.wd.length, dt, this.squash);
    this.hands(); this.drawRibbon(dt); this.rig.flash(this.flashT > 0 ? 0xffffff : null);
    const blink = this.invuln > 0 && !m.invulnerable && a?.k !== 'dead' && this.act?.k !== 'guard' && run.data.hp < run.maxHp ? 0.55 + 0.45 * Math.sin(this.t * 40) : 1;
    const fade = a?.k === 'dead' ? clamp(1.7 - a.t, 0, 1) : 1; this.rig.setAlpha(blink * fade); this.scarf.draw(fade);
    this.light.x = b.x; this.light.y = b.y - 46; this.light.a = 0.72 * fade; this.halo.x = b.x; this.halo.y = b.y - 60;
    const star = run.celestial > 0; this.wardIm.setVisible(this.ward > 0 && this.alive).setPosition(b.x, b.y - 42).setAlpha(this.ward < 1.5 ? 0.3 + 0.4 * Math.abs(Math.sin(this.t * 12)) : 0.7).setScale(0.48 + 0.02 * Math.sin(this.t * 6)); if (star) { this.light.r = 560; this.light.a = 1; if (Math.random() < 0.6) this.w.fx.burst('soul', b.x + rnd(-18, 18), b.y - rnd(0, 80), 1, 0xffe8b0); if (Math.random() < 0.3) this.w.fx.sprite('glow', b.x, b.y - 44, { sx: 1.1, sy: 1.6, tint: 0xffd890, ms: 260, a: 0.4 }); } else this.light.r = 330;
    const T = this.rig.cur.t * 0.0175; this.heart.setPosition(b.x + (3 + Math.sin(T) * 18) * m.facing + this.rig.cur.x, b.y - 61 + this.rig.cur.y).setAlpha((0.55 + 0.16 * Math.sin(this.t * 3)) * fade * (m.dodge === 'roll' ? 0 : 1));
    if (m.dodge === 'dash') { this.ghostT -= dt; if (this.ghostT <= 0) { this.ghostT = 0.03; this.w.fx.sprite('glow', b.x, b.y - 42, { sx: 0.5, sy: 1, tint: 0xff8a40, ms: 260, a: 0.6 }); } }
  }
  /** The path the blade has just taken. */
  private drawRibbon(dt: number) {
    const a = this.act, g = this.ribbon, T = this.trail; for (const q of T) q.t += dt; while (T.length && T[0].t > 0.11) T.shift(); g.clear();
    if (a?.k === 'strike' && !this.wd.ranged && a.t / a.s.dur > a.s.on * 0.6 && a.t / a.s.dur < a.s.off + 0.12) T.push({ hx: this.rig.hand.x, hy: this.rig.hand.y, tx: this.rig.tip.x, ty: this.rig.tip.y, t: 0 });
    const c = TRAIL[this.wd.id], big = a?.k === 'strike' && (a.charged || !!a.victim); for (let i = 1; i < T.length; i++) { const p = T[i - 1], q = T[i], k = i / T.length, m = (u: number, v: number) => u + (v - u) * 0.45; g.fillStyle(c, 0.5 * k * k * (big ? 1.4 : 1)).fillPoints([{ x: m(p.hx, p.tx), y: m(p.hy, p.ty) }, { x: p.tx, y: p.ty }, { x: q.tx, y: q.ty }, { x: m(q.hx, q.tx), y: m(q.hy, q.ty) }] as Phaser.Math.Vector2[], true); g.lineStyle(big ? 4 : 2.4, 0xffffff, 0.85 * k).lineBetween(p.tx, p.ty, q.tx, q.ty); }
    if (this.frenzy > 0.3 && Math.random() < this.frenzy * 0.5) this.w.fx.burst('ember', this.rig.hand.x, this.rig.hand.y, 1, 0xffa060);
  }
  destroy() { this.backIm.destroy(); this.ribbon.destroy(); this.wardIm.destroy(); this.rig.destroy(); this.scarf.destroy(); this.heart.destroy(); }
}
