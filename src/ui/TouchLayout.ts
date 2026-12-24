import { audio } from '../systems/audio/Audio';
import type { TouchSettings } from '../systems/save/Save';

/** One thing on screen the player may move and resize. `el` is styled, `box` is what they see and touch. */
export interface Piece { id: string; name: string; el: HTMLElement; box: () => HTMLElement; hud?: boolean }
const MIN = 0.6, MAX = 1.8, EDGE = 4;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Puts every piece where the player left it. Offsets are fractions of the screen, so they survive a change of size. */
export function applyLayout(pieces: Piece[], t: TouchSettings, on: boolean, hudScale: number) {
  for (const p of pieces) {
    const a = on ? t.at[p.id] : undefined, k = p.hud ? hudScale : 1;
    p.el.style.translate = a ? `${(a.x * innerWidth) / k}px ${(a.y * innerHeight) / k}px` : ''; p.el.style.scale = a && a.s !== 1 ? String(a.s) : '';
  }
}

/** The arranging screen: drag to move, slide to resize. */
export class LayoutEditor {
  private layer = document.createElement('div'); private frames = new Map<string, HTMLElement>(); private bar: HTMLElement; private sel: Piece | null = null; private before: string; private raf = 0;
  private drag: { id: number; px: number; py: number; x: number; y: number } | null = null; private slide: { id: number; k: 'size' | 'alpha'; track: HTMLElement } | null = null; private barDrag: { id: number; dx: number; dy: number } | null = null;
  constructor(private root: HTMLElement, private pieces: Piece[], private t: TouchSettings, private hudArea: () => DOMRect, private changed: () => void, private done: () => void) {
    this.before = JSON.stringify(t); const l = this.layer; l.className = 'sheet';
    for (const p of pieces) { const f = document.createElement('div'); f.className = 'fr'; f.innerHTML = `<span>${p.name}</span>`; l.append(f); this.frames.set(p.id, f); }
    this.bar = document.createElement('div'); this.bar.className = 'lay';
    this.bar.innerHTML = '<header><b></b><small>Drag this panel if it is in the way</small></header><div class="ln"><span>Size</span><u data-k="size"><i></i></u><em></em></div><div class="ln"><span>Visibility</span><u data-k="alpha"><i></i></u><em></em></div><div class="ln"><span>Joystick</span><button data-b="fixed">Fixed</button><button data-b="float">Follows thumb</button></div><div class="ln end"><button data-b="one">Reset this</button><button data-b="all">Reset all</button><button data-b="cancel">Cancel</button><button data-b="done" class="go">Done</button></div>';
    l.append(this.bar); root.append(l);
    l.addEventListener('pointerdown', (e) => this.down(e)); l.addEventListener('pointermove', (e) => this.move(e)); for (const n of ['pointerup', 'pointercancel'] as const) l.addEventListener(n, (e) => this.up(e));
    this.keepInside(); this.pick(null); const loop = () => { this.draw(); this.raf = requestAnimationFrame(loop); }; loop();
  }
  private at(id: string) { return (this.t.at[id] ??= { x: 0, y: 0, s: 1 }); }
  private down(e: PointerEvent) {
    if (this.drag || this.slide || this.barDrag) return; const el = e.target as HTMLElement; this.layer.setPointerCapture(e.pointerId);
    const b = el.closest<HTMLElement>('[data-b]'); if (b) { this.btn = b; return; }
    const ln = el.closest<HTMLElement>('.ln'), track = ln?.querySelector<HTMLElement>('[data-k]'); if (track) { this.slide = { id: e.pointerId, k: track.dataset.k as 'size' | 'alpha', track }; this.slideTo(e.clientX); return; }
    if (el.closest('.lay')) { const r = this.bar.getBoundingClientRect(); this.barDrag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top }; return; }
    const p = this.under(e.clientX, e.clientY); this.pick(p); if (!p) return; audio.play('ui'); const a = this.at(p.id); this.layer.classList.add('moving'); this.drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: a.x, y: a.y };
  }
  private move(e: PointerEvent) {
    if (this.drag?.id === e.pointerId && this.sel) { const a = this.at(this.sel.id), d = this.drag; a.x = d.x + (e.clientX - d.px) / innerWidth; a.y = d.y + (e.clientY - d.py) / innerHeight; this.changed(); this.inside(this.sel); }
    if (this.slide?.id === e.pointerId) this.slideTo(e.clientX);
    if (this.barDrag?.id === e.pointerId) { const r = this.bar.getBoundingClientRect(), s = this.bar.style; s.transform = 'none'; s.left = `${clamp(e.clientX - this.barDrag.dx, EDGE, innerWidth - r.width - EDGE)}px`; s.top = `${clamp(e.clientY - this.barDrag.dy, EDGE, innerHeight - r.height - EDGE)}px`; }
  }
  private btn: HTMLElement | null = null;
  private up(e: PointerEvent) {
    // Buttons act on release: closing on the way down would let the same tap reach the menu underneath.
    const b = this.btn; if (b) { this.btn = null; const r = b.getBoundingClientRect(); if (e.type === 'pointerup' && e.clientX > r.left - 12 && e.clientX < r.right + 12 && e.clientY > r.top - 12 && e.clientY < r.bottom + 12) this.press(b.dataset.b!); return; }
    if (this.drag?.id === e.pointerId) { this.drag = null; this.layer.classList.remove('moving'); } if (this.slide?.id === e.pointerId) { this.slide = null; this.keepInside(); } if (this.barDrag?.id === e.pointerId) this.barDrag = null; }
  private slideTo(x: number) {
    const { track, k } = this.slide!, r = track.getBoundingClientRect(), v = clamp((x - r.left) / r.width, 0, 1);
    if (k === 'alpha') this.t.alpha = Math.round((0.2 + v * 0.8) * 20) / 20; else { const s = Math.round((MIN + v * (MAX - MIN)) * 20) / 20; if (this.sel) this.at(this.sel.id).s = s; else this.t.size = s; } this.changed(); if (this.sel) this.inside(this.sel);
  }
  private press(b: string) {
    audio.play(b === 'done' ? 'confirm' : 'ui');
    if (b === 'fixed' || b === 'float') this.t.fixed = b === 'fixed';
    if (b === 'one' && this.sel) delete this.t.at[this.sel.id]; if (b === 'all') { this.t.at = {}; this.t.size = 1; this.t.alpha = 1; }
    if (b === 'cancel') { const o = JSON.parse(this.before) as TouchSettings; Object.assign(this.t, o); }
    this.changed(); if (b === 'cancel' || b === 'done') this.close(); else this.keepInside();
  }
  /** The smallest piece under the finger, so a button on top of something large can still be picked. */
  private under(x: number, y: number) {
    let best: Piece | null = null, area = Infinity; const pad = 8;
    for (const p of this.pieces) { const r = p.box().getBoundingClientRect(); if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) continue; const a = r.width * r.height; if (a < area) { area = a; best = p; } } return best;
  }
  private pick(p: Piece | null) { this.sel = p; this.bar.querySelector('header b')!.textContent = p ? p.name : 'All buttons'; this.bar.querySelector<HTMLElement>('[data-b="one"]')!.classList.toggle('no', !p); }
  /** Nothing can be dragged, or grown, off the screen. */
  private inside(p: Piece) {
    const r = p.box().getBoundingClientRect(), h = p.hud ? this.hudArea() : null, T = Math.max(EDGE, h?.top ?? 0), B = Math.min(innerHeight - EDGE, h?.bottom ?? innerHeight); let dx = 0, dy = 0;
    if (r.right > innerWidth - EDGE) dx = innerWidth - EDGE - r.right; if (r.left + dx < EDGE) dx = EDGE - r.left; if (r.bottom > B) dy = B - r.bottom; if (r.top + dy < T) dy = T - r.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return; const a = this.at(p.id); a.x += dx / innerWidth; a.y += dy / innerHeight; this.changed();
  }
  private keepInside() { for (const p of this.pieces) this.inside(p); }
  private draw() {
    const R = this.pieces.map((p) => ({ p, r: p.box().getBoundingClientRect() })), round = R.filter((q) => !q.p.hud);
    for (const { p, r } of R) {
      const f = this.frames.get(p.id)!, clash = !p.hud && round.some((q) => q.p !== p && Math.hypot(q.r.left + q.r.width / 2 - r.left - r.width / 2, q.r.top + q.r.height / 2 - r.top - r.height / 2) < (q.r.width + r.width) / 2 - 2);
      f.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; f.className = `fr ${p.hud ? 'sq' : ''} ${p === this.sel ? 'on' : ''} ${clash ? 'clash' : ''} ${r.top < 20 ? 'low' : ''}`;
    }
    const set = (k: string, v: number, s: string) => { const l = this.bar.querySelector<HTMLElement>(`[data-k="${k}"]`)!; (l.firstElementChild as HTMLElement).style.width = `${v * 100}%`; l.nextElementSibling!.textContent = s; }, s = this.sel ? (this.t.at[this.sel.id]?.s ?? 1) : this.t.size;
    set('size', (s - MIN) / (MAX - MIN), `${Math.round(s * 100)}%`); set('alpha', (this.t.alpha - 0.2) / 0.8, `${Math.round(this.t.alpha * 100)}%`); this.bar.querySelector('[data-b="fixed"]')!.classList.toggle('pk', this.t.fixed); this.bar.querySelector('[data-b="float"]')!.classList.toggle('pk', !this.t.fixed);
  }
  close() { cancelAnimationFrame(this.raf); this.layer.remove(); void this.root; this.done(); }
}
