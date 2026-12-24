import { clamp } from '../../utils/math';

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'guard', 'dodge', 'ability', 'heal', 'swap', 'interact', 'inventory', 'map', 'pause', 'hint', 'medicine', 'adrenaline'] as const;
export type Action = (typeof ACTIONS)[number];
export const ACTION_LABEL: Record<Action, string> = {
  left: 'Move left', right: 'Move right', up: 'Look up / climb', down: 'Crouch / drop', jump: 'Jump', attack: 'Attack', guard: 'Block / parry', dodge: 'Dodge',
  ability: 'Flame', heal: 'Drink draught', swap: 'Swap weapon', interact: 'Interact', inventory: 'Satchel', map: 'Map', pause: 'Pause', hint: 'Hint', medicine: 'Use medicine', adrenaline: 'Inject adrenaline',
};
export type Bindings = Record<Action, string[]>;
export const DEFAULT_KEYS: Bindings = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], jump: ['Space', ''], attack: ['Mouse0', 'KeyJ'], guard: ['Mouse2', 'KeyK'],
  dodge: ['ShiftLeft', 'KeyL'], ability: ['KeyQ', 'KeyU'], heal: ['KeyF', 'KeyH'], swap: ['KeyR', ''], interact: ['KeyE', 'Enter'], inventory: ['Tab', 'KeyI'], map: ['KeyM', ''], pause: ['Escape', 'KeyP'], hint: ['KeyG', ''], medicine: ['Digit1', 'KeyZ'], adrenaline: ['Digit2', 'KeyX'],
};
const PAD: Partial<Record<Action, number[]>> = { jump: [0], attack: [2], guard: [6, 4], dodge: [1, 5], ability: [3], heal: [12], swap: [13], interact: [15], inventory: [8], map: [14], pause: [9], hint: [11], medicine: [10] };
const PAD_LABEL: Partial<Record<Action, string>> = { jump: 'A', attack: 'X', guard: 'LT', dodge: 'B', ability: 'Y', heal: 'D-pad Up', swap: 'D-pad Down', interact: 'D-pad Right', inventory: 'View', map: 'D-pad Left', pause: 'Menu', hint: 'Right stick click', medicine: 'Left stick click', adrenaline: 'LT and D-pad Up', left: 'Left stick', right: 'Left stick', up: 'Left stick', down: 'Left stick' };

const TOUCH_LABEL: Partial<Record<Action, string>> = { left: 'Stick left', right: 'Stick right', up: 'Stick up', down: 'Down', jump: 'Jump', attack: 'Attack', guard: 'Shield', dodge: 'Dodge', ability: 'Flame', heal: 'Draught', swap: 'Swap', interact: 'Tap', inventory: 'Satchel', map: 'Map', pause: 'Pause', hint: 'Hint', medicine: 'Medicine', adrenaline: 'Adrenaline' };

export function keyName(code: string): string {
  if (!code) return '—';
  const m: Record<string, string> = { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', Escape: 'Esc', AltLeft: 'Alt', Backquote: '`' };
  return m[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
}
export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'prev' | 'next';

/** Keyboard, mouse and gamepad folded into named actions. */
export class Input {
  keys: Bindings = structuredClone(DEFAULT_KEYS);
  device: 'keys' | 'pad' | 'touch' = 'keys';
  /** Browsers repeat a touch as a mouse click; those echoes are ignored. */
  lastTouch = -1e9;
  private downCodes = new Set<string>();
  private held = new Set<Action>(); private pressed = new Set<Action>(); private padHeld = new Set<Action>();
  private axis = { x: 0, y: 0 }; private padBtn: boolean[] = []; private navT = 0;
  /** While a menu is open, input drives the menu instead of the character. */
  menuOpen = false;
  onNav: ((n: Nav) => void) | null = null;
  onMenuAction: ((a: Action) => void) | null = null;
  /** When set, the next key or mouse button goes here (key remapping). */
  capture: ((code: string) => void) | null = null;
  virtual: { held: Set<Action>; x: number; y: number } | null = null;

  constructor(target: HTMLElement) {
    addEventListener('keydown', (e) => { if (e.repeat && !this.menuOpen) { if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); return; } this.code(e.code, true, e); });
    addEventListener('keyup', (e) => this.code(e.code, false, e));
    target.addEventListener('mousedown', (e) => this.code(`Mouse${e.button}`, true, e));
    addEventListener('mouseup', (e) => this.code(`Mouse${e.button}`, false, e));
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('blur', () => { this.downCodes.clear(); this.held.clear(); });
  }
  private code(code: string, down: boolean, e: Event) {
    if (code.startsWith('Mouse') && performance.now() - this.lastTouch < 1200) return;
    if (down) this.device = 'keys';
    if (this.capture && down) { e.preventDefault(); e.stopPropagation(); const f = this.capture; this.capture = null; f(code); return; }
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
    if (down) this.downCodes.add(code); else this.downCodes.delete(code);
    if (this.menuOpen) {
      if (!down) return;
      const nav: Record<string, Nav> = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', KeyE: 'ok', Escape: 'back', Backspace: 'back', BracketLeft: 'prev', BracketRight: 'next' };
      if (nav[code]) this.onNav?.(nav[code]);
      else for (const a of ACTIONS) if (this.keys[a].includes(code)) this.onMenuAction?.(a);
      return;
    }
    for (const a of ACTIONS) if (this.keys[a].includes(code)) {
      if (down) { if (!this.held.has(a)) this.pressed.add(a); this.held.add(a); }
      else if (!this.keys[a].some((k) => this.downCodes.has(k))) this.held.delete(a);
    }
  }
  /** Read the gamepad once per rendered frame. */
  poll(dt: number) {
    const pad = navigator.getGamepads?.().find((p) => p && p.connected);
    if (!pad) { this.axis.x = this.axis.y = 0; this.padHeld.clear(); return; }
    const dz = (v: number) => (Math.abs(v) < 0.24 ? 0 : v);
    this.axis.x = dz(pad.axes[0] ?? 0); this.axis.y = dz(pad.axes[1] ?? 0);
    const now = pad.buttons.map((b) => b.pressed || b.value > 0.5), edge = (i: number) => now[i] && !this.padBtn[i];
    if (now.some(Boolean) || this.axis.x || this.axis.y) this.device = 'pad';
    if (this.menuOpen) {
      if (edge(0)) this.onNav?.('ok'); if (edge(1) || edge(9)) this.onNav?.('back'); if (edge(4)) this.onNav?.('prev'); if (edge(5)) this.onNav?.('next');
      this.navT -= dt;
      const dir: Nav | null = now[12] || this.axis.y < -0.5 ? 'up' : now[13] || this.axis.y > 0.5 ? 'down' : now[14] || this.axis.x < -0.5 ? 'left' : now[15] || this.axis.x > 0.5 ? 'right' : null;
      if (!dir) this.navT = 0; else if (this.navT <= 0) { this.onNav?.(dir); this.navT = 0.19; }
      this.padHeld.clear();
    } else for (const [a, bs] of Object.entries(PAD) as [Action, number[]][]) {
      const d = bs.some((b) => now[b]); if (d && !this.padHeld.has(a)) this.pressed.add(a); if (d) this.padHeld.add(a); else this.padHeld.delete(a);
    }
    this.padBtn = now;
  }
  isHeld(a: Action) { return this.held.has(a) || this.padHeld.has(a) || !!this.virtual?.held.has(a); }
  /** True once per press. */
  take(a: Action) { return this.pressed.delete(a); }
  press(a: Action) { this.pressed.add(a); }
  get x() { return clamp((this.isHeld('right') ? 1 : 0) - (this.isHeld('left') ? 1 : 0) + this.axis.x + (this.virtual?.x ?? 0), -1, 1); }
  get y() { return clamp((this.isHeld('down') ? 1 : 0) - (this.isHeld('up') ? 1 : 0) + this.axis.y + (this.virtual?.y ?? 0), -1, 1); }
  clear() { this.pressed.clear(); this.held.clear(); this.padHeld.clear(); this.downCodes.clear(); }
  label(a: Action) { return this.device === 'touch' ? TOUCH_LABEL[a] ?? '' : this.device === 'pad' ? PAD_LABEL[a] ?? '' : keyName(this.keys[a][0] || this.keys[a][1]); }
  rebind(a: Action, slot: number, code: string) {
    for (const o of ACTIONS) this.keys[o] = this.keys[o].map((k) => (k === code ? '' : k));
    this.keys[a][slot] = code;
  }
  /** Actions left with no key after a rebind. */
  unbound(): Action[] { return ACTIONS.filter((a) => !this.keys[a].some(Boolean)); }
}
