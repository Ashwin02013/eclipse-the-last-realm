import Phaser from 'phaser';
import { DEPTH } from '../../core/GameConfig';
import type { World } from '../../core/World';
import { audio } from '../../systems/audio/Audio';
import { blob, linear, paint, poly } from '../../utils/canvas';
import { Enemy } from './Enemy';

type S = 'patrol' | 'chase' | 'coil' | 'leap' | 'flee';
/** Skittish pack critter: circles in, coils, leaps, then backs away. */
export class Thornling extends Enemy<S> {
  private c: Phaser.GameObjects.Container; private legs: Phaser.GameObjects.Image[] = []; private shell: Phaser.GameObjects.Image; private eye: Phaser.GameObjects.Image; private pause = 0;
  constructor(w: World, x: number, y: number) {
    super('thornling', w, x, y, 'patrol'); const s = w.scene;
    paint(s, 'th_body', 90, 70, (g) => {
      g.translate(45, 46); g.fillStyle = '#5a3a68'; for (const [a, l] of [[-2.7, 30], [-2.2, 37], [-1.75, 40], [-1.3, 38], [-0.85, 31]]) poly(g, [Math.cos(a - 0.22) * 18, Math.sin(a - 0.22) * 14, Math.cos(a) * l, Math.sin(a) * l, Math.cos(a + 0.22) * 18, Math.sin(a + 0.22) * 14]), g.fill();
      g.fillStyle = linear(g, -22, 12, [[0, '#5f8a56'], [0.5, '#2c4a3c'], [1, '#14211e']]); blob(g, 0, -3, 25, 17); g.fillStyle = '#8fc47c'; for (const [x2, y2, r] of [[-12, -14, 0.5], [2, -18, 0], [13, -13, -0.5]]) blob(g, x2, y2, 8, 3.4, r);
      g.fillStyle = '#0e1614'; blob(g, 14, 0, 11, 8);
    }, 2);
    paint(s, 'th_leg', 14, 24, (g) => { g.strokeStyle = '#2a3a34'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, 3); g.lineTo(10, 11); g.lineTo(6, 21); g.stroke(); }, 2);
    paint(s, 'th_eye', 20, 10, (g) => { g.fillStyle = '#ff9af0'; blob(g, 5, 5, 2.6, 3.4); blob(g, 14, 5, 2.6, 3.4); }, 2);
    this.c = s.add.container(x, y).setDepth(DEPTH.enemy);
    for (let i = 0; i < 4; i++) { const l = s.add.image(-15 + i * 10, -14, 'th_leg').setOrigin(0.45, 0.1).setScale(0.5); this.legs.push(l); this.c.add(l); }
    this.shell = s.add.image(0, -18, 'th_body').setOrigin(0.5, 0.66).setScale(0.5); this.eye = s.add.image(14, -18, 'th_eye').setScale(0.5); this.c.add([this.shell, this.eye]);
  }
  protected think(dt: number) {
    const b = this.body, g = this.w.grid;
    switch (this.st) {
      case 'patrol':
        if (this.pause > 0) { this.pause -= dt; this.walk(0, dt); } else { this.walk(this.facing * this.def.speed, dt); if (b.hitWall || !b.floorAhead(g, this.facing) || Math.abs(b.x - this.home.x) > 190 && Math.sign(b.x - this.home.x) === this.facing) { this.facing = -this.facing as 1 | -1; this.pause = 0.4 + Math.random(); } }
        if (this.aware) { this.notice(); audio.play('chitter'); this.go('chase'); } break;
      case 'chase': this.facePlayer(); this.walk(this.facing * this.def.chase, dt); if (!this.aware) this.go('patrol'); if (Math.abs(this.dx) < 165 && Math.abs(this.dy) < 100 && this.cooldown <= 0 && b.grounded) { audio.play('chitter', 1, 1.3); this.go('coil'); } break;
      case 'coil': this.walk(0, dt); this.facePlayer(); if (this.stT > 0.42) { b.vx = this.facing * 410; b.vy = -430; b.grounded = false; this.go('leap'); } break;
      case 'leap': this.strike(b.rect(4), this.def.damage, 260); if (b.grounded && this.stT > 0.1) { this.cooldown = 0.9 + Math.random() * 0.6; this.go('flee'); } break;
      case 'flee': this.walk(-Math.sign(this.dx) * 130, dt); this.facePlayer(); if (this.stT > 0.75) this.go('chase'); break;
    }
  }
  protected onStagger() { this.go('chase'); this.cooldown = 0.6; }
  protected draw() {
    const b = this.body, a = this.alive ? 1 : Math.max(0, 1 - this.dieT * 1.6); this.c.setPosition(b.x, b.y).setScale(this.facing, 1).setAlpha(a);
    const run = Math.abs(b.vx) > 10 && b.grounded, coil = this.st === 'coil' && this.alive && this.stagger <= 0, k = Math.min(1, this.stT / 0.3);
    this.legs.forEach((l, i) => l.setRotation(!b.grounded ? 0.5 - i * 0.3 : run ? Math.sin(this.t * 22 + i * 1.9) * 0.55 : (i - 1.5) * -0.14));
    this.shell.setScale(0.5 * (coil ? 1 + 0.16 * k : 1), 0.5 * (coil ? 1 - 0.24 * k : 1 + 0.03 * Math.sin(this.t * 4))).setY(-18 + (coil ? 5 * k : run ? Math.abs(Math.sin(this.t * 22)) * -2 : 0)).setRotation(this.stagger > 0 ? Math.sin(this.t * 30) * 0.15 : this.alive ? 0 : this.dieT * 3);
    this.eye.setY(this.shell.y + 1).setVisible(this.alive); if (coil) this.w.fx.light.flash(b.x, b.y - 20, 90, 0xff80e0, 0.7); else if (this.alive) this.w.fx.light.flash(b.x + this.facing * 14, b.y - 18, 60, 0xff80e0, 0.45);
    if (this.flashT > 0) { this.shell.setTintFill(0xffffff); } else if (coil && this.stT > 0.24) this.shell.setTint(0xffb0f0); else this.shell.clearTint();
  }
  destroy() { super.destroy(); this.c.destroy(); }
}
