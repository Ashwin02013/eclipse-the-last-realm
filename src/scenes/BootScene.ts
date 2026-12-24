import Phaser from 'phaser';
import { makeFxTextures } from '../effects/Fx';
import { makeShotTextures } from '../systems/combat/Shots';
import { makeWeaponTextures } from '../entities/looks';
import { makePropTextures } from '../entities/props/Props';
import { makeDepthsTextures } from '../entities/props/Depths';
import { makeVillageTextures } from '../entities/props/Village';
import { audio } from '../systems/audio/Audio';
import { ui } from '../ui/UI';

/** Paints shared textures, synthesises effects, warms up fonts, then shows the title. */
export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  async create() {
    ui.loading(0.05); await Promise.all([document.fonts.load('26px Marcellus'), document.fonts.load('19px "Alegreya Sans"')]).catch(() => undefined);
    makeFxTextures(this); makeShotTextures(this); makeWeaponTextures(this); makePropTextures(this); makeVillageTextures(this); makeDepthsTextures(this); ui.loading(0.2);
    await audio.load((k) => ui.loading(0.2 + k * 0.7)); audio.apply(ui.settings); ui.loading(1); this.scene.start('menu'); ui.loaded();
  }
}
