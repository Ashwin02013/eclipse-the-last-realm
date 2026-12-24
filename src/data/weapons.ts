export type Swing = 'down' | 'up' | 'thrust' | 'plunge' | 'shoot' | 'flurry';
export interface Strike {
  swing: Swing; dur: number; on: number; off: number; mult: number;
  /** Hit box relative to the feet, facing right. */
  box: [x: number, y: number, w: number, h: number];
  knock: number; poise: number; lunge: number; lift?: number;
  /** Hits again this many times across the active window. */
  multi?: number; stop: number; shake: number;
}
/** Blows for a foe that is already helpless. One to a weapon. */
export const FINISH: Record<string, Strike> = {
  sword: { swing: 'thrust', dur: 0.62, on: 0.34, off: 0.6, mult: 4.2, box: [-20, -90, 180, 90], knock: 520, poise: 0, lunge: 520, stop: 0.16, shake: 11 },
  greatsword: { swing: 'down', dur: 0.86, on: 0.5, off: 0.66, mult: 3.4, box: [-20, -140, 200, 150], knock: 300, poise: 0, lunge: 160, stop: 0.22, shake: 18 },
  spear: { swing: 'thrust', dur: 0.7, on: 0.3, off: 0.62, mult: 4, box: [-20, -90, 220, 90], knock: 640, poise: 0, lunge: 760, stop: 0.16, shake: 12 },
  twins: { swing: 'flurry', dur: 0.78, on: 0.14, off: 0.84, multi: 6, mult: 1.05, box: [-20, -100, 150, 104], knock: 60, poise: 0, lunge: 300, stop: 0.04, shake: 5 },
};
/** The sword's answer to a blow it has just stopped. */
export const RIPOSTE: Strike = { swing: 'thrust', dur: 0.36, on: 0.2, off: 0.6, mult: 2.3, box: [0, -80, 158, 54], knock: 420, poise: 60, lunge: 640, stop: 0.1, shake: 8 };
export const TRAIL: Record<string, number> = { sword: 0xffe0b0, greatsword: 0xa8e8b8, spear: 0xa8d4ff, twins: 0xffa868, bow: 0xe8ffd0, staff: 0x90ffd8 };
export interface WeaponDef {
  id: string; chain: Strike[]; charged: Strike; air: Strike; plunge: Strike; chargeTime: number; chainWindow: number;
  length: number; guardBreak: boolean; ranged?: boolean;
}
export const WEAPONS: Record<string, WeaponDef> = {
  sword: {
    id: 'sword', chargeTime: 0.42, chainWindow: 0.34, length: 62, guardBreak: false,
    chain: [
      { swing: 'down', dur: 0.27, on: 0.25, off: 0.6, mult: 1, box: [6, -92, 96, 92], knock: 150, poise: 12, lunge: 170, stop: 0.045, shake: 3 },
      { swing: 'up', dur: 0.27, on: 0.25, off: 0.6, mult: 1.05, box: [6, -104, 96, 100], knock: 150, poise: 12, lunge: 170, stop: 0.045, shake: 3 },
      { swing: 'thrust', dur: 0.4, on: 0.3, off: 0.6, mult: 1.7, box: [6, -74, 128, 46], knock: 380, poise: 26, lunge: 430, stop: 0.08, shake: 6 },
    ],
    charged: { swing: 'up', dur: 0.46, on: 0.2, off: 0.6, mult: 2.7, box: [-10, -146, 128, 146], knock: 300, poise: 55, lunge: 330, lift: 320, stop: 0.11, shake: 9 },
    air: { swing: 'down', dur: 0.27, on: 0.2, off: 0.65, mult: 1, box: [-4, -96, 100, 112], knock: 150, poise: 12, lunge: 0, stop: 0.045, shake: 3 },
    plunge: { swing: 'plunge', dur: 0.34, on: 0.12, off: 0.9, mult: 1.2, box: [-32, -44, 64, 84], knock: 60, poise: 18, lunge: 0, stop: 0.06, shake: 5 },
  },
  greatsword: {
    id: 'greatsword', chargeTime: 0.7, chainWindow: 0.45, length: 92, guardBreak: true,
    chain: [
      { swing: 'down', dur: 0.56, on: 0.42, off: 0.64, mult: 1, box: [0, -116, 134, 120], knock: 330, poise: 42, lunge: 200, stop: 0.1, shake: 8 },
      { swing: 'up', dur: 0.62, on: 0.4, off: 0.64, mult: 1.25, box: [-14, -140, 142, 140], knock: 380, poise: 50, lunge: 230, stop: 0.11, shake: 9 },
    ],
    charged: { swing: 'down', dur: 0.72, on: 0.36, off: 0.6, mult: 2.4, box: [0, -140, 176, 146], knock: 520, poise: 110, lunge: 260, stop: 0.15, shake: 15 },
    air: { swing: 'down', dur: 0.5, on: 0.3, off: 0.66, mult: 1, box: [-10, -116, 134, 140], knock: 300, poise: 38, lunge: 0, stop: 0.09, shake: 7 },
    plunge: { swing: 'plunge', dur: 0.44, on: 0.2, off: 0.9, mult: 1.2, box: [-36, -48, 72, 102], knock: 90, poise: 40, lunge: 0, stop: 0.1, shake: 8 },
  },
  bow: {
    id: 'bow', chargeTime: 0.55, chainWindow: 0.2, length: 66, guardBreak: false, ranged: true,
    chain: [{ swing: 'shoot', dur: 0.36, on: 0.35, off: 0.4, mult: 1, box: [0, 0, 0, 0], knock: 120, poise: 8, lunge: -40, stop: 0.03, shake: 2 }],
    charged: { swing: 'shoot', dur: 0.42, on: 0.15, off: 0.2, mult: 2.6, box: [0, 0, 0, 0], knock: 320, poise: 34, lunge: -190, stop: 0.07, shake: 6 },
    air: { swing: 'shoot', dur: 0.36, on: 0.3, off: 0.35, mult: 1, box: [0, 0, 0, 0], knock: 120, poise: 8, lunge: 0, stop: 0.03, shake: 2 },
    plunge: { swing: 'shoot', dur: 0.36, on: 0.3, off: 0.35, mult: 1, box: [0, 0, 0, 0], knock: 120, poise: 8, lunge: 0, stop: 0.03, shake: 2 },
  },
  spear: {
    id: 'spear', chargeTime: 0.5, chainWindow: 0.36, length: 104, guardBreak: false,
    chain: [
      { swing: 'thrust', dur: 0.34, on: 0.28, off: 0.56, mult: 1, box: [10, -72, 158, 40], knock: 210, poise: 14, lunge: 150, stop: 0.05, shake: 3 },
      { swing: 'thrust', dur: 0.32, on: 0.26, off: 0.56, mult: 1.05, box: [10, -78, 158, 40], knock: 210, poise: 14, lunge: 150, stop: 0.05, shake: 3 },
      { swing: 'up', dur: 0.46, on: 0.28, off: 0.62, mult: 1.6, box: [-6, -132, 146, 132], knock: 360, poise: 30, lunge: 190, stop: 0.08, shake: 6 },
    ],
    charged: { swing: 'thrust', dur: 0.52, on: 0.12, off: 0.72, mult: 2.5, box: [-20, -76, 176, 56], knock: 420, poise: 60, lunge: 980, stop: 0.09, shake: 9 },
    air: { swing: 'thrust', dur: 0.32, on: 0.24, off: 0.6, mult: 1, box: [4, -78, 150, 50], knock: 190, poise: 14, lunge: 0, stop: 0.05, shake: 3 },
    plunge: { swing: 'plunge', dur: 0.36, on: 0.12, off: 0.9, mult: 1.35, box: [-26, -44, 52, 116], knock: 60, poise: 22, lunge: 0, stop: 0.07, shake: 5 },
  },
  twins: {
    id: 'twins', chargeTime: 0.4, chainWindow: 0.3, length: 40, guardBreak: false,
    chain: [
      { swing: 'down', dur: 0.19, on: 0.2, off: 0.6, mult: 1, box: [4, -86, 78, 84], knock: 70, poise: 7, lunge: 190, stop: 0.028, shake: 2 },
      { swing: 'up', dur: 0.18, on: 0.2, off: 0.6, mult: 1, box: [4, -92, 78, 90], knock: 70, poise: 7, lunge: 190, stop: 0.028, shake: 2 },
      { swing: 'down', dur: 0.19, on: 0.2, off: 0.6, mult: 1.1, box: [4, -86, 78, 84], knock: 70, poise: 8, lunge: 200, stop: 0.028, shake: 2 },
      { swing: 'thrust', dur: 0.3, on: 0.26, off: 0.6, mult: 1.9, box: [4, -78, 98, 60], knock: 300, poise: 18, lunge: 420, stop: 0.06, shake: 5 },
    ],
    charged: { swing: 'flurry', dur: 0.72, on: 0.1, off: 0.86, multi: 6, mult: 0.85, box: [-8, -96, 104, 96], knock: 40, poise: 11, lunge: 260, stop: 0.03, shake: 3 },
    air: { swing: 'flurry', dur: 0.32, on: 0.16, off: 0.8, multi: 2, mult: 0.9, box: [-10, -92, 88, 104], knock: 60, poise: 7, lunge: 0, stop: 0.028, shake: 2 },
    plunge: { swing: 'plunge', dur: 0.3, on: 0.1, off: 0.9, mult: 1.3, box: [-34, -44, 68, 76], knock: 60, poise: 12, lunge: 0, stop: 0.05, shake: 4 },
  },
  staff: {
    id: 'staff', chargeTime: 0.6, chainWindow: 0.24, length: 74, guardBreak: false, ranged: true,
    chain: [{ swing: 'shoot', dur: 0.4, on: 0.3, off: 0.45, mult: 1, box: [0, 0, 0, 0], knock: 90, poise: 9, lunge: -20, stop: 0.03, shake: 2 }],
    charged: { swing: 'shoot', dur: 0.5, on: 0.18, off: 0.3, mult: 2.4, box: [0, 0, 0, 0], knock: 340, poise: 45, lunge: -160, stop: 0.08, shake: 8 },
    air: { swing: 'shoot', dur: 0.4, on: 0.28, off: 0.4, mult: 1, box: [0, 0, 0, 0], knock: 90, poise: 9, lunge: 0, stop: 0.03, shake: 2 },
    plunge: { swing: 'shoot', dur: 0.4, on: 0.28, off: 0.4, mult: 1, box: [0, 0, 0, 0], knock: 90, poise: 9, lunge: 0, stop: 0.03, shake: 2 },
  },
};
