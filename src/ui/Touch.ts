import type { Action, Input } from '../systems/input/Input';
import { applyLayout, LayoutEditor, type Piece } from './TouchLayout';
import { ICON, ui } from './UI';

const SVG = (p: string) => `<svg viewBox="0 0 24 24">${p}</svg>`;
const ART: Record<string, string> = {
  hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>', jump: '<path d="M12 20V5M5 12l7-7 7 7"/>', down: '<path d="M12 4v15M5 12l7 7 7-7"/>', dodge: '<path d="M3 9h10a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>', guard: '<path d="M12 3 5 6v6c0 5 3 8 7 9 4-1 7-4 7-9V6z"/>',
  heal: '<path d="M9 3h6M10 3v5l-4 8c-1 3 1 5 3 5h6c2 0 4-2 3-5l-4-8V3M7 15h10"/>', swap: '<path d="M4 8h13l-4-4M20 16H7l4 4"/>', interact: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>', inventory: '<path d="M5 9h14l1 11H4zM8 9V7a4 4 0 0 1 8 0v2"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', back: '<path d="M6 6l12 12M18 6 6 18"/>',
};
/** Thumb controls for phones and tablets. They feed the same actions as keys and gamepad. */
export class Touch {
  private root = document.createElement('div'); private stick: HTMLElement; private nub: HTMLElement; private buttons = new Map<Action, HTMLElement>(); private back: HTMLElement;
  private stickId: number | null = null; private origin = { x: 0, y: 0 }; private held = new Map<number, Action>(); private shown = ''; private weapon = ''; private pieces: Piece[] = []; private editor: LayoutEditor | null = null;
  constructor(private input: Input, private playing: () => boolean) {
    const r = this.root; r.className = 'touch off'; r.innerHTML = '<div class="pad"><i><b></b></i></div><div class="turn"><p>Turn your phone sideways to play</p></div>'; this.stick = r.querySelector('.pad i')!; this.nub = r.querySelector('.pad b')!;
    const add = (a: Action, cls: string) => { const b = document.createElement('div'); b.className = `tb ${cls}`; b.dataset.a = a; b.innerHTML = SVG(ART[a] ?? ICON[a === 'ability' ? 'flame' : a === 'medicine' || a === 'adrenaline' ? a : 'sword']); r.append(b); this.buttons.set(a, b); };
    add('attack', 'big'); add('jump', 'jump'); add('down', 'down'); add('dodge', 'dodge'); add('guard', 'guard'); add('ability', 'flame'); add('heal', 'heal'); add('swap', 'swap'); add('interact', 'use'); add('pause', 'top p1'); add('inventory', 'top p2'); add('map', 'top p3'); add('hint', 'hint'); for (const k of ['medicine', 'adrenaline'] as const) { add(k, `rem ${k}`); this.buttons.get(k)!.insertAdjacentHTML('beforeend', '<u></u>'); } this.buttons.get('hint')!.insertAdjacentHTML('beforeend', '<span>Hint</span>');
    this.back = document.createElement('div'); this.back.className = 'tb top p1 back'; this.back.innerHTML = SVG(ART.back); r.append(this.back); document.body.append(r);
    const NAMES: [Action, string][] = [['attack', 'Attack'], ['jump', 'Jump'], ['down', 'Down'], ['dodge', 'Dodge'], ['guard', 'Shield'], ['ability', 'Flame'], ['heal', 'Draught'], ['swap', 'Swap weapon'], ['interact', 'Talk and use'], ['pause', 'Pause'], ['inventory', 'Satchel'], ['map', 'Map'], ['hint', 'Hint'], ['medicine', 'Medicine'], ['adrenaline', 'Adrenaline']];
    this.pieces = [{ id: 'stick', name: 'Joystick', el: this.stick, box: () => this.stick }, ...NAMES.map(([a, name]): Piece => { const el = this.buttons.get(a)!; return { id: a, name, el, box: () => el }; }), ...ui.pieces()];
    ui.arrange = () => this.edit(); addEventListener('resize', () => this.apply());
    // The first touch switches the game to thumb controls; a key, mouse or gamepad switches it back.
    addEventListener('touchstart', () => { input.lastTouch = performance.now(); if (input.device !== 'touch') input.device = 'touch'; }, { capture: true, passive: true });
    r.addEventListener('touchstart', (e) => { e.preventDefault(); if (!this.editor) for (const t of e.changedTouches) this.down(t); }, { passive: false });
    r.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) this.move(t); }, { passive: false });
    const up = (e: TouchEvent) => { e.preventDefault(); for (const t of e.changedTouches) this.up(t.identifier); }; r.addEventListener('touchend', up, { passive: false }); r.addEventListener('touchcancel', up, { passive: false });
    if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) input.device = 'touch';
    const loop = () => { this.sync(); requestAnimationFrame(loop); }; loop();
  }
  private get v() { return (this.input.virtual ??= { held: new Set<Action>(), x: 0, y: 0 }); }
  private get set() { return ui.settings.touch; }
  private apply() {
    const s = this.set, on = this.input.device === 'touch'; this.root.style.setProperty('--k', String(s.size)); this.root.style.setProperty('--a', String(s.alpha)); applyLayout(this.pieces, s, on, ui.scale);
    // The floating joystick listens on whichever half of the screen it rests in.
    this.root.classList.toggle('fixed', s.fixed); const r = this.stick.getBoundingClientRect(); if (r.width) this.root.classList.toggle('flip', r.left + r.width / 2 > innerWidth / 2);
  }
  /** Opens the arranging screen over the paused game. */
  private edit() {
    if (this.editor) return; ui.preview(true); this.shown = ''; this.root.classList.add('edit'); document.body.classList.add('laying'); this.apply();
    this.editor = new LayoutEditor(this.root, this.pieces, this.set, () => ui.area, () => this.apply(), () => { this.editor = null; document.body.classList.remove('laying'); this.root.classList.remove('edit'); this.shown = ''; ui.preview(false); this.apply(); });
  }
  private down(t: globalThis.Touch) {
    const el = (t.target as HTMLElement).closest<HTMLElement>('.tb'); if (el === this.back) { this.input.onNav?.('back'); return; }
    if (el) { const a = el.dataset.a as Action; el.classList.add('on'); this.held.set(t.identifier, a); this.v.held.add(a); this.input.press(a); return; }
    if (this.stickId !== null || !(t.target as HTMLElement).closest('.pad')) return; this.stickId = t.identifier; this.stick.classList.add('on');
    if (this.set.fixed) { const r = this.stick.getBoundingClientRect(); this.origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } else { this.origin = { x: t.clientX, y: t.clientY }; this.float(); } this.move(t);
  }
  private float() { const s = this.stick.style; s.left = `${this.origin.x}px`; s.top = `${this.origin.y}px`; s.translate = '0 0'; }
  private move(t: globalThis.Touch) {
    if (t.identifier !== this.stickId) return; const k = this.set.at.stick?.s ?? 1, R = (this.stick.offsetWidth / 2) * k || 56; let dx = t.clientX - this.origin.x, dy = t.clientY - this.origin.y; const d = Math.hypot(dx, dy);
    // Past the rim a floating stick follows the thumb, so turning round is instant. A fixed one never moves.
    if (d > R) { if (!this.set.fixed) { this.origin.x += dx - (dx / d) * R; this.origin.y += dy - (dy / d) * R; this.float(); } dx *= R / d; dy *= R / d; }
    const cut = (n: number, z: number) => (Math.abs(n) < z ? 0 : Math.sign(n) * Math.min(1, (Math.abs(n) - z) / (0.62 - z))); this.v.x = cut(dx / R, 0.18); this.v.y = Math.abs(dy) > Math.abs(dx) * 0.7 ? cut(dy / R, 0.34) : 0; this.nub.style.transform = `translate(${dx / k}px,${dy / k}px)`;
  }
  private up(id: number) {
    if (id === this.stickId) { this.stickId = null; this.v.x = this.v.y = 0; this.nub.style.transform = ''; this.stick.classList.remove('on'); this.stick.style.left = this.stick.style.top = ''; this.apply(); return; }
    const a = this.held.get(id); if (!a) return; this.held.delete(id); if (![...this.held.values()].includes(a)) { this.v.held.delete(a); this.buttons.get(a)!.classList.remove('on'); }
  }
  private release() { for (const id of [...this.held.keys()]) this.up(id); if (this.stickId !== null) this.up(this.stickId); }
  /** Shows only what can be used right now. */
  private sync() {
    if (this.editor) return; const on = this.input.device === 'touch', blocked = ui.blocking, play = on && !blocked && this.playing(), menu = on && blocked && ui.canGoBack, d = ui.touchState(); document.body.classList.toggle('istouch', on);
    const key = [on, play, menu, d.near, d.flame, d.hot, d.weapons > 1, d.flasks > 0, d.weapon, d.hint, d.bag.map((q) => [q.n, q.no, q.known]).join('/')].join(); if (key === this.shown) return; if (!play) this.release(); this.shown = key;
    for (const [c, v] of [['off', !on], ['play', play], ['menu', menu]] as const) this.root.classList.toggle(c, v); this.apply(); const show = (a: Action, v: boolean) => this.buttons.get(a)!.classList.toggle('gone', !v); show('interact', d.near); show('hint', d.hint); show('ability', d.flame); show('swap', d.weapons > 1); for (const q of d.bag) { const b = this.buttons.get(q.k)!; show(q.k, q.known); b.classList.toggle('dim', q.no); b.querySelector('u')!.textContent = String(q.n); } this.buttons.get('heal')!.classList.toggle('dim', d.flasks < 1); this.buttons.get('ability')!.classList.toggle('dim', !d.hot);
    if (d.weapon !== this.weapon) { this.weapon = d.weapon; this.buttons.get('attack')!.innerHTML = SVG(ICON[d.weapon] ?? ICON.sword); }
  }
}
