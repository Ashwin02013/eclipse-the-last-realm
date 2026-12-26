export interface EnemyDef {
  name: string; hp: number; damage: number; poise: number; xp: number; glints: number;
  sight: number; speed: number; chase: number; w: number; h: number;
}
export const ENEMIES: Record<string, EnemyDef> = {
  thornling: { name: 'Thornling', hp: 34, damage: 11, poise: 18, xp: 11, glints: 5, sight: 330, speed: 55, chase: 150, w: 46, h: 36 },
  hollow: { name: 'Hollow Soldier', hp: 130, damage: 20, poise: 80, xp: 24, glints: 11, sight: 430, speed: 60, chase: 140, w: 34, h: 82 },
  gloomwing: { name: 'Gloomwing', hp: 30, damage: 12, poise: 10, xp: 15, glints: 7, sight: 470, speed: 80, chase: 190, w: 40, h: 34 },
  brute: { name: 'Bramble Brute', hp: 440, damage: 28, poise: 200, xp: 85, glints: 45, sight: 400, speed: 42, chase: 95, w: 74, h: 128 },
  burrower: { name: 'Burrower', hp: 70, damage: 18, poise: 26, xp: 36, glints: 17, sight: 420, speed: 60, chase: 170, w: 56, h: 44 },
  spore: { name: 'Sporecap', hp: 64, damage: 14, poise: 30, xp: 32, glints: 15, sight: 460, speed: 0, chase: 0, w: 48, h: 62 },
  watcher: { name: 'Watcher', hp: 72, damage: 20, poise: 26, xp: 42, glints: 20, sight: 560, speed: 40, chase: 90, w: 46, h: 46 },
  knight: { name: 'Relic Knight', hp: 190, damage: 24, poise: 78, xp: 80, glints: 36, sight: 420, speed: 46, chase: 120, w: 40, h: 92 },
  stalker: { name: 'Dusk Stalker', hp: 92, damage: 20, poise: 28, xp: 46, glints: 22, sight: 480, speed: 80, chase: 260, w: 74, h: 50 },
  voidmage: { name: 'Eclipse Acolyte', hp: 110, damage: 19, poise: 36, xp: 62, glints: 30, sight: 540, speed: 40, chase: 80, w: 36, h: 86 },
  shade: { name: 'Lantern Shade', hp: 62, damage: 17, poise: 24, xp: 30, glints: 14, sight: 420, speed: 50, chase: 125, w: 32, h: 80 },
  archer: { name: 'Hollow Archer', hp: 58, damage: 15, poise: 20, xp: 26, glints: 13, sight: 620, speed: 50, chase: 90, w: 32, h: 80 },
  mourner: { name: 'Mourner', hp: 84, damage: 14, poise: 34, xp: 42, glints: 20, sight: 480, speed: 40, chase: 80, w: 40, h: 90 },
};
export const GUARDIAN = { id: 'fallen_guardian', name: 'The Fallen Guardian', title: 'Keeper of the Unrung Bell', hp: 2450, xp: 520, glints: 320 };
export const DEVOURER = { id: 'cave_devourer', name: 'The Cave Devourer', title: 'What the Dark Fed', hp: 2650, xp: 760, glints: 420 };
export const SENTINEL = { id: 'ruin_sentinel', name: 'The Ruin Sentinel', title: 'Keeper of the Last Instruction', hp: 2900, xp: 980, glints: 520 };
export const WARDEN = { id: 'shadow_warden', name: 'The Shadow Warden', title: 'Keeper of the Gate', hp: 3200, xp: 1300, glints: 700 };
export const STAG = { id: 'hollow_stag', name: 'The Hollow Stag', title: 'Keeper of the Rootseal', hp: 1500, xp: 260, glints: 180 };
