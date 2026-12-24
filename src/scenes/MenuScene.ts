import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../core/GameConfig';
import { audio } from '../systems/audio/Audio';
import { Atmosphere } from '../systems/world/Atmosphere';
import { Backdrop } from '../systems/world/Backdrop';
import { Grid } from '../systems/physics/Grid';
import { THEMES } from '../systems/world/Themes';
import { Lighting } from '../effects/Lighting';
import { Fx } from '../effects/Fx';
import { ui } from '../ui/UI';

/** Title: the eclipse over a slowly drifting forest. */
export class MenuScene extends Phaser.Scene {
  private bd!: Backdrop; private at!: Atmosphere; private li!: Lighting; private t = 0;
  constructor() { super('menu'); }
  create() {
    const th = { ...THEMES.clearing, eclipse: { x: 900, y: 300, r: 165 }, weather: 'leaves' as const }; this.t = 0;
    this.bd = new Backdrop(this, th, 'menu'); this.bd.thin(); this.li = new Lighting(this, 0xd8c8d0); this.li.add({ x: 900, y: 300, r: 900, color: 0xffb070, a: 0.6, flicker: 0.05 });
    this.at = new Atmosphere(this, th, 'menu', new Grid(1, 1, new Uint8Array(1)), this.li, new Fx(this, this.li)); this.cameras.main.fadeIn(900, 3, 5, 10);
    ui.hud(false); ui.letterbox(false); ui.open('main'); void audio.setMusic('menu', 2200); audio.setAmbience('forest');
    this.events.once('shutdown', () => { this.bd.destroy(); this.at.destroy(); });
  }
  update(_t: number, ms: number) { const dt = Math.min(0.05, ms / 1000); this.t += dt; this.game.registry.get('input').poll(dt); const x = this.t * 26; this.bd.update(dt, x, VIEW_H * 0.8, VIEW_H); this.at.update(dt, 0, 0); this.li.render(dt); void VIEW_W; }
}
