import { SFX } from './systems/audio/Synth';
import { drawMap, objective } from './ui/MapView';
import { bossFlag } from './data/realm';
import Phaser from 'phaser';
import { Capacitor } from '@capacitor/core';
import { Howler } from 'howler';
import '@fontsource/marcellus/latin-400.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-500.css';
import './ui/style.css';
import { TILE, VIEW_H, VIEW_W, type ModeId } from './core/GameConfig';
import type { World } from './core/World';
import { BrambleBrute } from './entities/enemies/BrambleBrute';
import { Gloomwing } from './entities/enemies/Gloomwing';
import { HollowSoldier } from './entities/enemies/HollowSoldier';
import { HollowArcher, Mourner, Shade } from './entities/enemies/VillageFoes';
import { Thornling } from './entities/enemies/Thornling';
import { newRun, nextCycle, run, trialRun } from './core/RunState';
import { ARENAS } from './data/realm';
import { BootScene } from './scenes/BootScene';
import { GameplayScene, type Arrival } from './scenes/GameplayScene';
import { MenuScene } from './scenes/MenuScene';
import { audio } from './systems/audio/Audio';
import { Input } from './systems/input/Input';
import { quests } from './systems/quests/QuestLog';
import { restoreNative, Save } from './systems/save/Save';
import { Touch } from './ui/Touch';
import { ROOMS } from './systems/world/Rooms';
import { ui } from './ui/UI';

const input = new Input(document.body);
ui.init(document.getElementById('ui')!, input);
quests.init();
void restoreNative();
if (location.protocol === 'https:' && window === window.top && !Capacitor.isNativePlatform()) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); void navigator.serviceWorker?.register('sw.js').catch(() => undefined); }

const game = new Phaser.Game({
  type: Phaser.WEBGL, parent: 'game', width: VIEW_W, height: VIEW_H, backgroundColor: '#04060b', banner: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { keyboard: false, mouse: false, touch: false, gamepad: false }, audio: { noAudio: true },
  render: { antialias: true, powerPreference: 'high-performance' },
  scene: [BootScene, MenuScene, GameplayScene],
});
game.registry.set('input', input);

const play = () => game.scene.getScene('game') as GameplayScene;
const enter = (a: Arrival) => { game.scene.stop('menu'); game.scene.start('game', a); };
ui.hooks = {
  newGame(slot, mode, mods) { run.charge = run.celestial = 0; run.data = newRun(slot, mode); run.data.mods = [...mods]; if (mods.includes('dry')) run.data.flasks = 1; enter({ room: 'glade', intro: true }); },
  trial(mode) { game.scene.stop('game'); run.charge = run.celestial = 0; run.data = trialRun(mode, 0); run.data.hp = run.maxHp; run.data.energy = run.maxEnergy; enter({ room: ARENAS[0], exit: 'west' }); },
  cycle() { run.charge = run.celestial = 0; run.data = nextCycle(run.data); run.data.hp = run.maxHp; run.data.energy = run.maxEnergy; Save.write(run.data); game.scene.stop('game'); enter({ room: 'glade', intro: true }); },
  load(d) { run.charge = run.celestial = 0; run.data = d; if (d.hp <= 0) d.hp = run.maxHp; for (const [f, i] of [['brute_burrow', 'barkmail'], ['brute_canopy', 'thornweave']]) if (d.flags[f] && !d.items.includes(i)) d.items.push(i); enter({ room: d.room, x: d.x || undefined, y: d.y || undefined }); },
  saveExit: () => play().save(true),
  respawn: () => play().respawn(),
  quit() { game.scene.stop('game'); game.scene.start('menu'); },
  resumed() { /* the game loop resumes once no menu is open */ },
  applySettings() { audio.apply(ui.settings); if (game.scene.isActive('game')) { play().fx.shakeOn = ui.settings.shake; play().setLite(ui.settings.lite); play().registry.set('numbers', ui.settings.numbers); } },
  equip(id) { run.data.equipped.weapon = id; play().player.refreshWeapon(); },
  travel: (id) => play().travel(id),
};
new Touch(input, () => { const g = game.scene.isActive('game') ? play() : null; return !!g?.player?.alive && !g.player.frozen; });
addEventListener('beforeunload', () => { if (game.scene.isActive('game') && play().player?.alive && !run.data.trial) Save.write(run.data); });
/** Browsers let the screen sleep unless asked, and forget the request whenever the page is hidden. */
let awake: WakeLockSentinel | null = null;
const stayAwake = () => { if (document.hidden || (awake && !awake.released) || !('wakeLock' in navigator)) return; navigator.wakeLock.request('screen').then((l) => { awake = l; }).catch(() => undefined); };
stayAwake(); for (const n of ['pointerdown', 'keydown', 'visibilitychange']) document.addEventListener(n, stayAwake);
document.addEventListener('visibilitychange', () => {
  // Phones close background apps without warning, so save first and stop the sound.
  if (document.hidden) { if (game.scene.isActive('game')) play().save(); void Howler.ctx?.suspend(); } else void Howler.ctx?.resume();
  if (document.hidden && game.scene.isActive('game') && !ui.blocking && play().player.alive && !play().player.frozen) ui.open('pause'); });
const duel = (kind: string, w: World, x: number, y: number) => new { hollow: HollowSoldier, thornling: Thornling, gloomwing: Gloomwing, brute: BrambleBrute, shade: Shade, archer: HollowArcher, mourner: Mourner }[kind]!(w, x, y);
if (location.hash === '#test') Object.assign(window, { eclipse: { SFX, objective, drawMap, bossFlag, game, run, ui, input, play, Save, enter, duel, arenas: ARENAS, objects: (r: string) => ROOMS[r].objects, exits: (r: string) => ROOMS[r].objects.filter((o) => o.type === 'exit').map((o) => ({ ...o.props, x: o.x / TILE, y: o.y / TILE, w: o.w / TILE, h: o.h / TILE })), barriers: () => Object.values(ROOMS).flatMap((r) => r.objects.filter((o) => ['gate', 'wall', 'bars'].includes(o.type)).map((o) => [r.id, String(o.props.id), o.type])), trialAt: (m: ModeId, i: number) => { run.data = trialRun(m, 0); for (let k = 1; k <= i; k++) trialRun(m, k, run.data); run.data.hp = run.maxHp; enter({ room: ARENAS[i], exit: 'west' }); }, rooms: () => Object.keys(ROOMS), firstExit: (r: string) => String(ROOMS[r].objects.find((o) => o.type === 'exit')!.props.id) } });
