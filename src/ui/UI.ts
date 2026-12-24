import { bus } from '../core/EventBus';
import { MODES, VIEW_H, VIEW_W, type ModeId } from '../core/GameConfig';
import { MODS, run, type RunData } from '../core/RunState';
import { ENDINGS, MATS, RECIPES } from '../data/realm';
import { ITEMS, SLOTS, type Slot } from '../data/items';
import { REMEDY, SURVIVAL, type Remedy } from '../data/survival';
import { health } from '../systems/combat/Health';
import { PATHS, SKILLS } from '../data/skills';
import { QUESTS } from '../data/quests';
import type { Line } from '../data/story';
import { audio } from '../systems/audio/Audio';
import { ACTIONS, ACTION_LABEL, DEFAULT_KEYS, keyName, type Action, type Input, type Nav } from '../systems/input/Input';
import { Save, type Settings } from '../systems/save/Save';
import { ROOMS } from '../systems/world/Rooms';
import { areaNo, AREAS, chapterNo, progress } from '../systems/world/Areas';
const mapTitle = () => { const R = ROOMS[run.data.room].region, p = progress(R); return `${R} <small class="where">Chapter ${chapterNo(R)}, area ${areaNo(R)} of ${AREAS.length}. Rooms ${p.rooms} of ${p.allRooms}, finds ${p.finds} of ${p.allFinds}</small>`; };
import { drawMap } from './MapView';
import { clock, gearSide, ICON, vitals } from './parts';

const REMEDIES: Remedy[] = ['medicine', 'adrenaline'];
export interface GameHooks {
  newGame(slot: number, mode: ModeId, mods: string[]): void; trial(mode: ModeId): void; cycle(): void; load(d: RunData): void; saveExit(): boolean; respawn(): void; quit(): void; resumed(): void; applySettings(): void; equip(id: string): void; travel(shrine: string): void;
}
type View = 'main' | 'pause' | 'satchel' | 'map' | 'quests' | 'settings' | 'keys' | 'slots' | 'new' | 'mode' | 'credits' | 'over' | 'shrine' | 'shop' | 'erase' | 'skills' | 'forge' | 'pack' | 'smith' | 'trial' | 'trialend' | 'endings' | 'after' | 'travel';
const TABS: [View, string][] = [['satchel', 'Satchel'], ['skills', 'Skills'], ['map', 'Map'], ['quests', 'Journal']];
const SHRINES: [string, string, string][] = Object.values(ROOMS).flatMap((r) => r.objects.filter((o) => o.type === 'shrine').map((o): [string, string, string] => [String(o.props.id), r.title, r.id]));
const el = (cls: string, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
const time = (s: number) => `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;

/** All interface: HUD, cinematics and menus. One focus model serves mouse, keyboard and gamepad. */
class UI {
  private root!: HTMLElement; private input!: Input; hooks!: GameHooks; settings: Settings = Save.settings();
  private hudEl!: HTMLElement; private promptEl!: HTMLElement; private hintEl = el('tip'); private bossEl!: HTMLElement; private bannerEl!: HTMLElement; private toastsEl!: HTMLElement; private savedEl!: HTMLElement; private screenEl!: HTMLElement; private loadEl!: HTMLElement;
  private stack: View[] = []; private sel = 0; private slot = 1; private sort: 'kind' | 'rarity' | 'name' = 'kind'; private overlay: ((n: Nav) => void) | null = null; private last = ''; private promptHtml = '';
  private mods: string[] = []; private smithName = ''; private result = { n: 0, of: 25, t: 0, best: false }; private onEnd: (id: string) => void = () => undefined;
  get view(): View | undefined { return this.stack[this.stack.length - 1]; }
  /** True when gameplay should hold still. */
  get blocking() { return this.stack.length > 0 || !!this.overlay; }

  get canGoBack() { const v = this.view; return !!v && !this.overlay && !['main', 'over', 'trialend', 'after'].includes(v); }
  touchState() { const d = run.data; return { near: this.promptHtml.includes(this.kbd('interact')), flame: d.abilities.flame, hot: d.energy >= run.flameCost, weapons: d.items.filter((i) => ITEMS[i]?.kind === 'weapon').length, flasks: d.flasks, weapon: d.equipped.weapon, hint: this.hinting, bag: REMEDIES.map((k) => ({ k, n: d[k], no: health.refuse(k) !== null, known: d[k] > 0 || run.has(`had_${k}`) })) }; }

  /** Opens the control arranging screen. Set by the touch controls. */
  arrange: () => void = () => undefined; private laying = false;
  get area() { return this.root.getBoundingClientRect(); }
  get scale() { return this.area.width / VIEW_W || 1; }
  /** Parts of the display that can be moved on a phone. */
  pieces(): { id: string; name: string; el: HTMLElement; box: () => HTMLElement; hud: true }[] { const p = (id: string, name: string, el: HTMLElement, box = () => el) => ({ id, name, el, box, hud: true as const }); return [p('health', 'Health', this.hudEl, () => this.hudEl.querySelector<HTMLElement>('.vit') ?? this.hudEl), p('prompt', 'Hints', this.promptEl), p('boss', 'Boss health', this.bossEl), p('toasts', 'Messages', this.toastsEl)]; }
  /** Shows a sample of everything while the player arranges it. */
  preview(on: boolean) {
    this.laying = on; this.toastsEl.querySelectorAll('.sample').forEach((n) => n.remove()); if (on) { this.last = ''; this.refresh(); this.promptEl.innerHTML = `${this.kbd('jump')} to jump, and again in the air to leap twice`; if (!this.bossEl.querySelector('span')!.textContent) { this.bossEl.querySelector('span')!.textContent = 'The Hollow Stag'; this.bossHp(0.7); } this.toastsEl.append(el('toast sample', '<b>Messages</b><span>Quests and items appear here</span>')); return; }
    this.promptEl.classList.remove('on'); this.promptHtml = ''; this.commit(); this.render();
  }

  init(root: HTMLElement, input: Input) {
    this.root = root; this.input = input; input.keys = this.settings.keys;
    this.loadEl = el('load', '<div><h1>ECLIPSE</h1><i><b></b></i></div>'); this.hudEl = el('hud off'); this.bossEl = el('boss', '<span></span><div class="bar"><i class="lag"></i><i class="fill"></i></div>'); this.promptEl = el('prompt'); this.bannerEl = el('banner'); this.toastsEl = el('toasts'); this.savedEl = el('saved', 'Saved'); this.screenEl = el('hide');
    this.hintEl.addEventListener('click', () => input.press('hint')); root.append(this.hintEl, this.hudEl, this.bossEl, this.promptEl, this.bannerEl, this.toastsEl, this.savedEl, this.screenEl, this.loadEl);
    const fit = () => { const k = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H); root.style.transform = `translate(${(innerWidth - VIEW_W * k) / 2}px,${(innerHeight - VIEW_H * k) / 2}px) scale(${k})`; }; addEventListener('resize', fit); fit();
    input.onNav = (n) => this.nav(n);
    input.onMenuAction = (a) => { if (this.overlay || this.laying) return; const m: Partial<Record<Action, View>> = { inventory: 'satchel', map: 'map' }; const v = this.view; if (m[a] && v && ['pause', 'satchel', 'skills', 'map', 'quests'].includes(v)) { if (v === m[a]) this.back(); else this.replace(m[a]!); } };
    this.screenEl.addEventListener('mousemove', (e) => { if (performance.now() - this.input.lastTouch < 1200) return; const f = (e.target as HTMLElement).closest<HTMLElement>('.f'); if (f) this.select(this.items().indexOf(f), false); });
    this.screenEl.addEventListener('click', (e) => { const t = e.target as HTMLElement, tab = t.closest<HTMLElement>('[data-tab]'), f = t.closest<HTMLElement>('.f'); if (tab) { audio.play('ui'); this.replace(tab.dataset.tab as View); return; } if (!f) return; const peek = this.input.device === 'touch' && !!this.screenEl.querySelector('.side') && !f.classList.contains('sel') && /^(item|skill|buy|q|use):/.test(f.dataset.a ?? ''); this.select(this.items().indexOf(f), false); if (peek) { audio.play('ui'); return; } const s = t.closest<HTMLElement>('.slider i'); if (s && f.dataset.v) { const r = s.getBoundingClientRect(); this.setVol(f.dataset.v, (e.clientX - r.left) / r.width); return; } this.act(f); });
    bus.on('toast', ({ text, sub }) => this.toast(text, sub)); bus.on('quest:updated', ({ id, text }) => this.toast(QUESTS[id].name, text)); bus.on('player:levelup', ({ level }) => { audio.play('level'); this.toast(`Level ${level}`, 'Stronger, and one skill point to spend'); }); bus.on('save:done', () => { this.savedEl.classList.remove('on'); void this.savedEl.offsetWidth; this.savedEl.classList.add('on'); });
    bus.on('remedy:used', ({ item }) => { this.last = ''; const h = this.hudEl; h.classList.remove('mend', 'surge'); void h.offsetWidth; h.classList.add('mend'); if (item === 'adrenaline') h.classList.add('surge'); clearTimeout(this.mendT); this.mendT = window.setTimeout(() => h.classList.remove('mend', 'surge'), 1300); this.refresh(); });
    bus.on('boss:start', ({ name, title }) => { this.bossEl.querySelector('span')!.textContent = `${name}, ${title}`; this.bossHp(1); this.bossEl.classList.add('on'); }); bus.on('boss:hp', ({ ratio }) => this.bossHp(ratio)); bus.on('boss:end', () => this.bossEl.classList.remove('on'));
  }
  /** What to do next, from the guide of the room you are in. */
  next: () => { short: string; full: string } | null = () => null;
  private goalEl: HTMLElement | null = null;
  /** Shows the next step under the health bar for a few seconds. */
  goal(t: string) { if (!t) return; if (!this.goalEl) { this.goalEl = el('goal'); this.hudEl.append(this.goalEl); } else if (!this.goalEl.isConnected) this.hudEl.append(this.goalEl); const g = this.goalEl; g.innerHTML = `<b>Next</b>${t}`; g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); }
  private mendT = 0;
  private bossHp(r: number) { this.bossEl.querySelectorAll('i').forEach((i) => (i.style.width = `calc(${r * 100}% - ${4 * r}px)`)); }
  loading(k: number) { this.loadEl.querySelector('b')!.style.width = `${k * 100}%`; }
  loaded() { this.loadEl.style.opacity = '0'; setTimeout(() => this.loadEl.remove(), 720); }

  // HUD
  /** How to use the thing beside you, in words that fit the device. */
  get useIt() { return this.input.device === 'touch' ? 'tap the round button that appears' : `press ${this.kbd('interact')}`; }
  private hinting = false; private hintTold = false;
  /** Lights the Hint button when the guide has something to say. */
  hint(on: boolean) { if (on === this.hinting) return; this.hinting = on; this.hintEl.innerHTML = `${this.kbd('hint')} Hint`; this.hintEl.classList.toggle('on', on); if (on) { audio.play('relic', 0.3, 1.7); if (!this.hintTold) { this.hintTold = true; this.toast('Need a hand?', this.input.device === 'touch' ? 'Tap the glowing Hint button' : `Press ${this.input.label('hint')} for a hint`); } } }
  hud(on: boolean) { this.hudEl.classList.toggle('off', !on); this.bossEl.classList.remove('on'); if (!on) this.prompt(null); }
  refresh() { const h = vitals(this.input); if (h.key !== this.last) { this.last = h.key; if (!this.hudEl.firstChild) this.hudEl.innerHTML = h.html(); h.patch(this.hudEl); } }
  prompt(html: string | null) { const v = html ?? ''; if (v === this.promptHtml) return; this.promptHtml = v; if (v) this.promptEl.innerHTML = v; this.promptEl.classList.toggle('on', !!v); }
  kbd = (a: string) => `<kbd>${this.input.label(a as Action)}</kbd>`;
  banner(t: string, sub: string) { this.bannerEl.innerHTML = `<p>${sub}</p><h2>${t}</h2>`; this.bannerEl.classList.remove('on'); void this.bannerEl.offsetWidth; this.bannerEl.classList.add('on'); }
  toast(t: string, sub = '') { const d = el('toast', `<b>${t}</b>${sub ? `<span>${sub}</span>` : ''}`); this.toastsEl.append(d); if (this.toastsEl.children.length > 3) this.toastsEl.firstChild!.remove(); setTimeout(() => d.remove(), 4800); }
  letterbox(on: boolean) { this.root.classList.add('lb'); void this.root.offsetWidth; this.root.classList.toggle('on', on); this.hudEl.style.visibility = on ? 'hidden' : ''; }

  // Cinematics
  private hold(fn: (n: Nav) => void, node: HTMLElement) { this.overlay = fn; this.input.menuOpen = true; this.input.clear(); node.addEventListener('click', () => fn('ok')); this.root.append(node);
    // On a phone the whole screen moves the words on, not only the box they are in.
    if (this.shade) this.shade.remove(); this.shade = el('tapall'); this.shade.addEventListener('click', () => fn('ok')); this.root.insertBefore(this.shade, node); }
  private shade: HTMLElement | null = null;
  private release(node: HTMLElement) { node.remove(); this.shade?.remove(); this.shade = null; this.overlay = null; this.input.menuOpen = this.stack.length > 0; this.input.clear(); }
  /** Lines appear one after another on black. Skippable once shown. */
  cards(lines: string[], done: () => void) {
    const n = el('card', `<div>${lines.map((l, i) => `<p style="animation-delay:${0.5 + i * 1.7}s">${l}</p>`).join('')}</div><small>${this.kbd('interact')} continue</small>`); let armed = false; setTimeout(() => (armed = true), 700);
    this.hold((k) => { if (!armed || (k !== 'ok' && k !== 'back')) return; armed = false; const ps = [...n.querySelectorAll('p')], pending = ps.filter((p) => Number(getComputedStyle(p).opacity) < 0.98); if (pending.length) { ps.forEach((p) => { p.style.animation = 'none'; p.style.opacity = '1'; }); setTimeout(() => (armed = true), 250); return; } audio.play('confirm', 0.6); this.release(n); done(); }, n);
  }
  /** Tests: dismiss whatever cinematic is showing. */
  skip() { this.root.querySelectorAll('.card, .dlg, .tapall').forEach((n) => n.remove()); this.shade = null; this.overlay = null; this.input.menuOpen = this.stack.length > 0; }
  dialogue(lines: Line[], done: () => void) {
    let i = 0; const n = el('dlg'), show = () => (n.innerHTML = `<h3>${lines[i].who}</h3><p>${lines[i].text}</p><small>${this.kbd('interact')}</small>`); show();
    this.hold((k) => { if (k !== 'ok' && k !== 'back') return; audio.play('ui'); if (++i < lines.length) show(); else { this.release(n); done(); } }, n);
  }
  lore(title: string, text: string[], done: () => void) { const n = el('dlg lore', `<h3>${title}</h3>${text.map((t) => `<p>${t}</p>`).join('')}<small>${this.kbd('interact')}</small>`); this.hold((k) => { if (k !== 'ok' && k !== 'back') return; this.release(n); done(); }, n); }

  /** A smith of the later kingdoms: finer tempering, and gear made from what foes leave. */
  smith(name: string) { this.smithName = name; this.open('smith'); }
  trialEnd(n: number, of: number, t: number, best: boolean) { this.result = { n, of, t, best }; this.open('trialend'); }
  endings(chosen: (id: string) => void) { this.onEnd = chosen; this.open('endings'); }

  // Menu stack
  open(v: View) { this.stack.push(v); this.sel = 0; this.render(); }
  private replace(v: View) { this.stack[this.stack.length - 1] = v; this.sel = 0; this.render(); }
  closeAll() { this.stack = []; this.render(); }
  back() { const v = this.view; if (!v || v === 'main' || v === 'over' || v === 'trialend' || v === 'after') return; audio.play('back'); this.stack.pop(); this.sel = 0; this.render(); if (!this.stack.length) this.hooks.resumed(); }
  private items() { return [...this.screenEl.querySelectorAll<HTMLElement>('.f:not([disabled])')]; }
  private select(i: number, sound = true) { const it = this.items(); if (i < 0 || i >= it.length) return; if (i !== this.sel && sound) audio.play('ui', 0.7); const changed = i !== this.sel; this.sel = i; it.forEach((f, k) => f.classList.toggle('sel', k === i)); if (sound) it[i].scrollIntoView({ block: 'nearest' }); if (changed || !this.screenEl.querySelector('.side')?.hasAttribute('data-for')) this.detail(it[i]); }
  private nav(n: Nav) {
    if (this.laying) return;
    if (this.overlay) { this.overlay(n); return; } if (!this.view) return; const it = this.items(), cur = it[this.sel];
    if (n === 'back') { this.back(); return; } if (n === 'ok') { if (cur) this.act(cur); return; }
    if (n === 'prev' || n === 'next') { const i = TABS.findIndex(([t]) => t === this.view); if (i >= 0) { audio.play('ui'); this.replace(TABS[(i + (n === 'next' ? 1 : TABS.length - 1)) % TABS.length][0]); } return; }
    if (cur?.dataset.v && (n === 'left' || n === 'right')) { const k = cur.dataset.v as 'master' | 'music' | 'sfx'; this.setVol(k, this.settings[k] + (n === 'left' ? -0.05 : 0.05)); return; }
    if (!cur) return; const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = -1, bd = 1e9;
    it.forEach((f, i) => { if (f === cur) return; const b = f.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay, m = n === 'up' ? -dy : n === 'down' ? dy : n === 'left' ? -dx : dx, o = n === 'up' || n === 'down' ? Math.abs(dx) : Math.abs(dy); if (m > 4 && m + o * 2.5 < bd) { bd = m + o * 2.5; best = i; } });
    if (best < 0 && (n === 'up' || n === 'down') && this.view !== 'keys') best = n === 'down' ? 0 : it.length - 1; if (best >= 0) this.select(best);
  }
  private setVol(k: string, v: number) { this.settings[k as 'master'] = Math.round(Math.min(1, Math.max(0, v)) * 20) / 20; this.commit(); audio.play('ui'); this.render(); }
  private commit() { Save.writeSettings(this.settings); this.hooks.applySettings(); }

  private act(f: HTMLElement) {
    if (f.hasAttribute('disabled')) return; const [a, arg = ''] = (f.dataset.a ?? '').split(':'), d = run.data; const say = (s = 'confirm') => audio.play(s);
    switch (a) {
      case 'go': say('ui'); this.open(arg as View); break;
      case 'tab': say('ui'); this.replace(arg as View); break;
      case 'back': this.back(); break;
      case 'continue': { const s = Save.latest(); if (s) { say(); this.closeAll(); this.hooks.load(s); } break; }
      case 'load': { const s = Save.read(Number(arg)); if (s.state === 'ok') { say(); this.closeAll(); this.hooks.load(s.data); } break; }
      case 'slot': this.slot = Number(arg); say('ui'); this.open(Save.read(this.slot).state === 'empty' ? 'mode' : 'erase'); break;
      case 'erase': say('ui'); this.replace('mode'); break;
      case 'mode': say(); this.closeAll(); this.hooks.newGame(this.slot, arg as ModeId, this.mods); break;
      case 'mod': this.mods = this.mods.includes(arg) ? this.mods.filter((m) => m !== arg) : [...this.mods, arg]; say('ui'); this.render(); break;
      case 'trial': say(); this.closeAll(); this.hooks.trial(arg as ModeId); break;
      case 'cycle': say(); this.closeAll(); this.hooks.cycle(); break;
      case 'stay': say(); this.closeAll(); this.hooks.resumed(); break;
      case 'end': { const e = ENDINGS.find((x) => x.id === arg)!; say(); this.closeAll(); this.onEnd(e.id); audio.play('relic'); this.cards(e.cards, () => this.cards([e.name, 'ECLIPSE: The Last Realm', 'A game by Hawk.', 'Thank you for keeping the light.'], () => this.open('after'))); break; }
      case 'resume': this.stack = ['pause']; this.back(); break;
      case 'exit': { const ok = this.hooks.saveExit(); say(); this.closeAll(); this.hooks.quit(); if (!ok) this.toast('Could not write the save', 'This browser is blocking storage, so progress lasts until the tab closes'); break; }
      case 'respawn': say(); this.closeAll(); this.hooks.respawn(); break; case 'quit': say('back'); this.closeAll(); this.hooks.quit(); break; case 'none': break;
      case 'item': { const it = ITEMS[arg]; if (it.kind === 'weapon') { this.hooks.equip(arg); say(); } else if (it.kind !== 'vessel') { d.equipped[it.kind] = d.equipped[it.kind] === arg ? null : arg; d.hp = Math.min(d.hp, run.maxHp); d.energy = Math.min(d.energy, run.maxEnergy); say(); } this.render(); break; }
      case 'use': { const k = arg as Remedy; if (health.refuse(k)) { say('back'); break; } say('ui'); this.stack = ['pause']; this.back(); this.input.press(k); break; }
      case 'skill': if (run.canLearn(arg)) { d.skills.push(arg); say('level'); Save.write(d); this.render(); } else say('back'); break;
      case 'unlearn': d.skills = []; d.hp = Math.min(d.hp, run.maxHp); say('shrine'); Save.write(d); this.toast('Skills unlearned', `${run.skillPoints} points to spend`); this.replace('skills'); break;
      case 'sort': this.sort = this.sort === 'kind' ? 'rarity' : this.sort === 'rarity' ? 'name' : 'kind'; say('ui'); this.render(); break;
      case 'harder': { const M = Object.keys(MODES) as ModeId[], was = MODES[d.mode].flasks; d.mode = M[(M.indexOf(d.mode) + 1) % M.length]; d.maxFlasks += MODES[d.mode].flasks - was; d.flasks = Math.min(d.flasks, d.maxFlasks); say('ui'); Save.write(d); this.render(); this.toast(`${MODES[d.mode].name}`, 'Foes change from the next room on'); break; }
      case 'stick': this.settings.touch.fixed = !this.settings.touch.fixed; say('ui'); this.commit(); this.render(); break;
      case 'arrange': say(); this.arrange(); break;
      case 'toggle': { const k = arg as 'shake' | 'numbers' | 'arrows' | 'lite'; this.settings[k] = !this.settings[k]; say('ui'); this.commit(); this.render(); break; }
      case 'bind': { const [act, slot] = arg.split('.'); f.classList.add('cap'); f.querySelector('em')!.textContent = 'Press a key'; say('ui'); setTimeout(() => (this.input.capture = (code) => { if (code !== 'Escape') { this.input.rebind(act as Action, Number(slot), code); this.settings.keys = this.input.keys; const un = this.input.unbound(); if (un.length) this.toast(`${ACTION_LABEL[un[0]]} has no key`, 'Choose one before you play'); } else if (act === 'pause') this.input.rebind('pause', Number(slot), 'Escape'); this.commit(); this.render(); })); break; }
      case 'defaults': this.input.keys = structuredClone(DEFAULT_KEYS); this.settings.keys = this.input.keys; this.commit(); say(); this.render(); break;
      case 'travel': say(); this.closeAll(); this.hooks.travel(arg); break;
      case 'buy': this.buy(arg); break;
    }
  }
  private goods(): { id: string; name: string; text: string; cost: number; ok: boolean; note: string; mats?: Record<string, number> }[] {
    const d = run.data, w = d.equipped.weapon, t = d.temper[w] ?? 0;
    return [
      { id: 'temper', name: `Temper ${ITEMS[w].name}`, text: `Wren reheats the edge over her lantern. Raises this weapon's damage by 15%. Tempered ${Math.min(t, 3)} of 3.`, cost: 60 + t * 55, ok: t < 3, note: 'Fully tempered' },
      { id: 'mossward', name: 'Mossward Ring', text: ITEMS.mossward.text + ' Raises maximum health by 30.', cost: 90, ok: !d.items.includes('mossward'), note: 'Sold' },
      { id: 'flask', name: 'Draught', text: 'One more healing draught, refilled at every shrine.', cost: 120, ok: !run.has('bought_flask'), note: 'Sold' },
    ];
  }
  /** Orla's forge in the Fallen Village. */
  private forged(): ReturnType<UI['goods']> {
    const d = run.data, has = (i: string) => d.items.includes(i), it = (id: string, cost: number) => ({ id, name: ITEMS[id].name, text: ITEMS[id].text, cost, ok: !has(id), note: 'Sold' });
    return [{ ...this.goods()[0], text: this.goods()[0].text.replace('Wren reheats the edge over her lantern', 'Orla draws the edge out again') }, it('twins', 160), it('mitts', 140), it('hood', 110)];
  }
  /** Perrin's pack in the Crystal Gallery. */
  private packed(): ReturnType<UI['goods']> { const all = this.goods(), h = run.has('bought_flask2'); return [{ ...all[0], text: all[0].text.replace('Wren reheats the edge over her lantern', 'Perrin rubs crystal dust along the edge') }, { id: 'flask2', name: 'Miner’s Draught', text: 'One more healing draught, refilled at every shrine. It tastes of coins.', cost: 260, ok: !h, note: 'Sold' }, { id: 'glow', name: 'Heart Vessel', text: ITEMS.vessel.text, cost: 340, ok: !run.has('bought_vessel'), note: 'Sold' }]; }
  /** Everything a later smith offers. */
  private crafted(): ReturnType<UI['goods']> {
    const d = run.data, w = d.equipped.weapon, t = d.temper[w] ?? 0, mat = ['cinder', 'rime', 'marrow', 'starlight'][Math.min(3, Math.max(0, t - 3))];
    return [{ id: 'temper', name: `Temper ${ITEMS[w].name}`, text: `Raises this weapon's damage by 15%. Tempered ${t} of 6. Past the third time it needs something stronger than fire.`, cost: 60 + t * 75, ok: t < 6, note: 'Fully tempered', mats: t >= 3 ? { [mat]: 4 + (t - 3) * 2 } : undefined }, ...RECIPES.map((r) => ({ id: r.item, name: ITEMS[r.item].name, text: ITEMS[r.item].text, cost: r.glints, ok: !d.items.includes(r.item), note: 'Made', mats: r.mats }))];
  }
  private afford(g: ReturnType<UI['goods']>[number]) { return run.data.glints >= g.cost && Object.entries(g.mats ?? {}).every(([k, n]) => (run.data.mats[k] ?? 0) >= n); }
  private stock() { return this.view === 'smith' ? this.crafted() : this.view === 'forge' ? this.forged() : this.view === 'pack' ? this.packed() : this.goods(); }
  private buy(id: string) { const g = this.stock().find((x) => x.id === id)!, d = run.data; if (!g.ok || !this.afford(g)) { audio.play('back'); return; } d.glints -= g.cost; for (const [k, n] of Object.entries(g.mats ?? {})) d.mats[k] -= n; audio.play('chest'); if (id === 'temper') d.temper[d.equipped.weapon] = (d.temper[d.equipped.weapon] ?? 0) + 1; if (ITEMS[id]) { const k = ITEMS[id].kind; d.items.push(id); if (k !== 'weapon' && k !== 'vessel' && !d.equipped[k]) d.equipped[k] = id; bus.emit('item:gained', { id }); } if (id === 'flask2') { d.maxFlasks++; d.flasks++; run.set('bought_flask2'); } if (id === 'glow') { d.baseHp += 25; d.hp = run.maxHp; run.set('bought_vessel'); } if (id === 'flask') { d.maxFlasks++; d.flasks++; run.set('bought_flask'); } Save.write(d); this.render(); }

  // Rendering
  private detail(f?: HTMLElement) { const s = this.screenEl.querySelector('.side'); if (!s || !f) return; s.setAttribute('data-for', ''); const [a, arg] = (f.dataset.a ?? '').split(':'); if (a === 'item') s.innerHTML = gearSide(arg); else if (a === 'use') { const k = arg as Remedy, R = REMEDY[k], no = health.refuse(k); s.innerHTML = `<h2>${R.name}</h2><div class="k">Remedy</div><p>${R.text}</p><div class="st"><span>You carry</span><b>${run.data[k]} of ${SURVIVAL[k].limit}</b></div><div class="st"><span>Health now</span><b>${Math.round(run.data.hp)} / ${run.maxHp}${run.data.bonus > 0 ? ` +${Math.ceil(run.data.bonus)}` : ''}</b></div><div class="st"><span>Comes from</span><b>${k === 'medicine' ? 'Any creature' : 'Strong foes, champions, keepers'}</b></div><p class="k">${no ?? `Select to use, or ${this.input.device === 'touch' ? 'tap its button' : `press ${this.input.label(k)}`}`}</p>`; } else if (a === 'q') { const q = QUESTS[arg], st = run.data.quests[arg]; s.innerHTML = `<h2>${q.name}</h2><div class="k">${q.kind} quest</div><p>${q.text}</p><div class="st"><span>${q.objective}</span><b>${st.count}/${q.goal}</b></div><div class="st"><span>Reward</span><span>${q.reward}</span></div><p class="k">${st.claimed ? 'Complete' : st.done ? q.giver ? `Return to ${q.giver}` : arg === 'tablets' ? 'Return to Ilse in the Sunken Atrium' : arg === 'names' ? 'Return to Tam in Candle Square' : 'Return to Wren at Rootway Crossing' : 'In progress'}</p>`; } else if (a === 'skill') { const k = SKILLS.find((x) => x.id === arg)!, own = run.skill(arg), can = run.canLearn(arg); s.innerHTML = `<h2>${k.name}</h2><div class="k">${PATHS.find((x) => x[0] === k.path)![1]}, step ${k.tier}</div><p>${k.text}</p><p class="k">${own ? 'Learned' : can ? 'Select to learn, 1 point' : run.skillPoints > 0 ? 'Learn the step above first' : 'No points. Level up or free a keeper'}</p><div class="film"><img src="./skills/${k.id}.webp" alt="${k.name}, shown without it and then with it" draggable="false" onerror="this.parentNode.remove()"></div>`; } else if (a === 'buy') { const g = this.stock().find((x) => x.id === arg)!; s.innerHTML = `<h2>${g.name}</h2><p>${g.text}</p><div class="st"><span>Cost</span><b class="${run.data.glints >= g.cost ? '' : 'dn'}">${g.cost} glints</b></div><div class="st"><span>You carry</span><b>${run.data.glints}</b></div>${Object.entries(g.mats ?? {}).map(([k, n]) => `<div class="st"><span>${MATS[k].name}</span><b class="${(run.data.mats[k] ?? 0) >= n ? '' : 'dn'}">${run.data.mats[k] ?? 0} of ${n}</b></div><p class="k">${MATS[k].text}</p>`).join('')}${ITEMS[g.id] && ITEMS[g.id].kind !== 'vessel' ? gearSide(g.id).replace(/^<h2>.*?<\/p>/, '').replace(/<p class="k"[^>]*>[^<]*<\/p>$/, '') : ''}`; } else s.innerHTML = gearSide(null); }
  private render() {
    const v = this.view, S = this.screenEl; this.hudEl.style.opacity = this.bossEl.style.opacity = v ? '0' : ''; this.input.menuOpen = !!v || !!this.overlay; if (!v) { S.className = 'hide'; S.innerHTML = ''; this.input.clear(); return; }
    S.className = `screen ${v === 'main' ? 'main' : v === 'over' ? 'over' : 'scrim'}`; const b = (a: string, t: string, dis = false) => `<button class="f" data-a="${a}" ${dis ? 'disabled' : ''}>${t}</button>`; const row = (a: string, t: string, e = '', cls = '', dis = false) => `<button class="f row ${cls}" data-a="${a}" ${dis ? 'disabled' : ''}>${t}${e ? `<em>${e}</em>` : ''}</button>`;
    const tabs = (body: string, right = '') => `<div class="frame"><div class="tabs">${TABS.map(([t, n]) => `<button data-tab="${t}" class="${t === v ? 'cur' : ''}">${n}</button>`).join('')}<span>${right || (this.input.device === 'touch' ? '' : 'Esc returns')}</span></div><div class="body">${body}</div></div>`; const d = run.data;
    const slots = (act: string, needs: boolean) => [1, 2, 3].map((i) => { const s = Save.read(i); return s.state === 'ok' ? row(`${act}:${i}`, `<span>${ROOMS[s.data.room]?.title ?? 'Unknown'}</span>`, `Level ${s.data.level}, ${MODES[s.data.mode].name}${s.data.cycle ? ` +${s.data.cycle}` : ''}, ${time(s.data.playtime)}${s.recovered ? ', restored from backup' : ''}`) : row(`${act}:${i}`, s.state === 'corrupt' ? 'Damaged save' : 'Empty', s.state === 'corrupt' ? 'Cannot be read' : `Slot ${i}`, '', needs); }).join('');
    switch (v) {
      case 'main': { const has = !!Save.latest(); S.innerHTML = `<div class="title"><h1>ECLIPSE</h1><p>The Last Realm</p></div><div class="menu">${has ? b('continue', 'Continue') : ''}${b('go:new', 'New Game')}${b('go:slots', 'Load Game', !has)}${b('go:trial', 'Trial of Keepers')}${b('go:settings', 'Settings')}${b('go:credits', 'Credits')}</div><div class="foot">Five chapters, twenty-five keepers</div>`; break; }
      case 'pause': S.innerHTML = `<div class="panel"><h2>Paused</h2>${this.next() ? `<p class="nx"><b>Next</b>${this.next()!.short}</p>` : ''}<div class="menu">${b('resume', 'Resume')}${b('go:satchel', 'Satchel')}${b('go:skills', 'Skills')}${b('go:map', 'Map')}${b('go:quests', 'Journal')}${this.input.device === 'touch' ? b('arrange', 'Arrange Controls') : ''}${b('go:settings', 'Settings')}${b('exit', 'Save and Exit')}</div></div>`; break;
      case 'satchel': {
        const R = { relic: 0, rare: 1, common: 2 }, list = [...d.items].filter((i) => ITEMS[i].kind !== 'vessel').sort((a, c) => { const x = ITEMS[a], y = ITEMS[c]; return this.sort === 'name' ? x.name.localeCompare(y.name) : this.sort === 'rarity' ? R[x.rarity] - R[y.rarity] : SLOTS.findIndex((q) => q[0] === x.kind) - SLOTS.findIndex((q) => q[0] === y.kind); });
        const line = (i: string) => row(`item:${i}`, `<span class="q"></span>${ITEMS[i].name}`, '', `${ITEMS[i].rarity} ${d.equipped[ITEMS[i].kind as Slot] === i ? 'eq' : ''}`); const grp = (k: string, t: string) => { const l = list.filter((i) => ITEMS[i].kind === k); return !l.length ? '' : `<div class="grp">${t}</div>${l.map(line).join('') }`; }; const empty = SLOTS.filter(([k]) => !list.some((i) => ITEMS[i].kind === k)).map(([, n]) => n.toLowerCase());
        S.innerHTML = tabs(`<div class="cols"><div class="list"><div class="grp">Remedies</div>${REMEDIES.map((k) => row(`use:${k}`, `<svg class="ri ${k}" viewBox="0 0 24 24">${ICON[k]}</svg>${REMEDY[k].name}`, `${d[k]} of ${SURVIVAL[k].limit}`)).join('')}${row('sort', 'Sort', this.sort === 'kind' ? 'By type' : this.sort === 'rarity' ? 'By rarity' : 'By name')}${this.sort === 'kind' ? SLOTS.map(([k, n]) => grp(k, n)).join('') + (empty.length ? `<div class="grp" style="color:var(--dim)">Nothing yet for ${empty.join(', ')}</div>` : '') : list.map(line).join('')}</div><div class="side"></div></div>`, `Level ${d.level}. ${d.xp} of ${run.xpNeeded()} experience`); if (this.sel === 0) this.sel = Math.max(3, this.items().findIndex((f) => f.classList.contains('eq'))); break;
      }
      case 'skills': S.innerHTML = tabs(`<div class="cols tree"><div class="paths">${PATHS.map(([p, n, c]) => `<div style="--c:${c}"><h3>${n}</h3>${SKILLS.filter((k) => k.path === p).map((k) => `<button class="f node ${run.skill(k.id) ? 'own' : run.canLearn(k.id) ? 'can' : ''}" data-a="skill:${k.id}">${k.name}</button>`).join('')}</div>`).join('')}</div><div class="side"></div></div>`, `${run.skillPoints} ${run.skillPoints === 1 ? 'point' : 'points'} to spend`); break;
      case 'pack': S.innerHTML = `<div class="frame"><div class="tabs"><button class="cur">Perrin's pack</button><span>${d.glints} glints</span></div><div class="body"><div class="cols"><div class="list">${this.packed().map((g) => row(`buy:${g.id}`, g.name, g.ok ? String(g.cost) : g.note, '', !g.ok)).join('')}${row('back', 'Leave')}</div><div class="side"></div></div></div></div>`; break;
      case 'forge': S.innerHTML = `<div class="frame"><div class="tabs"><button class="cur">Orla's forge</button><span>${d.glints} glints</span></div><div class="body"><div class="cols"><div class="list">${this.forged().map((g) => row(`buy:${g.id}`, g.name, g.ok ? String(g.cost) : g.note, '', !g.ok)).join('')}${row('back', 'Leave')}</div><div class="side"></div></div></div></div>`; break;
      case 'map': S.innerHTML = tabs('<div class="map"><canvas width="2224" height="1080"></canvas><div class="legend"><span><i style="background:#fff3d8;border-radius:50%"></i>You</span><span><i style="background:#ffb45c"></i>Shrine</span><span><i style="background:#c98bff"></i>Sealed gate</span><span><i style="border:2px solid #ff7a6a;border-radius:50%"></i>Keeper</span><span><i style="border:2px solid #8fe0a0;transform:rotate(45deg)"></i>Next goal</span></div>' + (this.next() ? `<p class="nx"><b>Next</b>${this.next()!.full}</p>` : '') + '</div>', mapTitle()); drawMap(S.querySelector('canvas')!); break;
      case 'quests': { const ids = Object.keys(d.quests), sec = (t: string, l: string[]) => (l.length ? `<div class="grp">${t}</div>${l.map((i) => row(`q:${i}`, QUESTS[i].name, d.quests[i].claimed ? 'Complete' : `${d.quests[i].count}/${QUESTS[i].goal}`)).join('')}` : ''); S.innerHTML = tabs(ids.length ? `<div class="cols"><div class="list">${sec('Active', ids.filter((i) => !d.quests[i].claimed))}${sec('Complete', ids.filter((i) => d.quests[i].claimed))}</div><div class="side"></div></div>` : '<p style="padding:16px">Nothing written yet. The road east will change that.</p>', `${ids.filter((i) => d.quests[i].claimed).length} of ${ids.length} complete`); break; }
      case 'settings': { const s = this.settings, sl = (k: 'master' | 'music' | 'sfx', t: string) => `<button class="f row" data-v="${k}">${t}<span class="slider"><i><b style="width:${s[k] * 100}%"></b></i><u>${Math.round(s[k] * 100)}</u></span></button>`; S.innerHTML = `<div class="panel"><h2>Settings</h2>${this.stack.includes('pause') && !d.trial ? row('harder', 'Difficulty', MODES[d.mode].name) : ''}${sl('master', 'Master volume')}${sl('music', 'Music')}${sl('sfx', 'Sound effects')}${row('toggle:shake', 'Screen shake', s.shake ? 'On' : 'Off')}${row('toggle:numbers', 'Damage numbers', s.numbers ? 'On' : 'Off')}${row('toggle:arrows', 'Direction arrows', s.arrows ? 'On' : 'Off')}${row('toggle:lite', 'Reduced effects', s.lite ? 'On' : 'Off')}${this.input.device === 'touch' ? row('arrange', 'Arrange buttons and joystick') + row('stick', 'Joystick', s.touch.fixed ? 'Fixed in place' : 'Follows your thumb') : ''}${row('go:keys', this.input.device === 'touch' ? 'Keyboard controls' : 'Controls')}${row('back', 'Back')}</div>`; break; }
      case 'keys': S.innerHTML = `<div class="panel" style="width:1130px"><h2>Controls</h2><div class="keys">${ACTIONS.flatMap((a) => [0, 1].map((i) => row(`bind:${a}.${i}`, i ? '<span style="color:var(--dim)">Alternate</span>' : ACTION_LABEL[a], keyName(this.input.keys[a][i])))).join('')}</div>${row('defaults', 'Restore defaults')}${row('back', 'Back')}</div>`; break;
      case 'slots': S.innerHTML = `<div class="panel" style="width:760px"><h2>Load Game</h2>${slots('load', true)}${row('back', 'Back')}</div>`; break;
      case 'new': S.innerHTML = `<div class="panel" style="width:760px"><h2>New Game</h2><p class="d">Choose a slot.${Save.persistent ? '' : ' This browser is blocking storage, so saves will only last until the tab closes.'}</p>${slots('slot', false)}${row('back', 'Back')}</div>`; break;
      case 'erase': S.innerHTML = `<div class="panel"><h2>Replace this journey?</h2><p class="d">Slot ${this.slot} already holds a journey. Starting a new one overwrites it.</p>${row('back', 'Keep it')}${row('erase', 'Replace it')}</div>`; break;
      case 'mode': S.innerHTML = `<div class="panel" style="background:none;border:0"><h2>How dark is the road?</h2><div class="modes">${(Object.keys(MODES) as ModeId[]).map((m) => `<button class="f" data-a="mode:${m}"><h3>${MODES[m].name}</h3><p>${MODES[m].blurb}</p></button>`).join('')}</div><div class="grp">Extra rules, if you want them</div>${MODS.map((m) => row(`mod:${m.id}`, m.name, `${m.text} <b style="color:${this.mods.includes(m.id) ? 'var(--ember)' : 'var(--dim)'}">${this.mods.includes(m.id) ? 'On' : 'Off'}</b>`)).join('')}</div>`; if (this.sel === 0) this.sel = 1; break;
      case 'trial': { const T = Save.trial(); S.innerHTML = `<div class="panel" style="width:860px"><h2>Trial of Keepers</h2><p class="d">All twenty-five keepers, one after another, on one life. Your equipment is given to you and improves on the way. Between fights half your wounds close and one draught returns. Nothing here touches your saves.</p>${(Object.keys(MODES) as ModeId[]).map((m) => row(`trial:${m}`, MODES[m].name, T[m] ? `Best: ${T[m].n} of 25 in ${clock(T[m].t)}` : 'Not attempted')).join('')}${row('back', 'Back')}</div>`; break; }
      case 'trialend': { const r = this.result; S.innerHTML = `<div class="panel"><h2>${r.n >= r.of ? 'Every keeper is free' : 'The trial ends here'}</h2><p class="d">${r.n} of ${r.of} keepers freed in ${clock(r.t)}.${r.best ? ' That is your best so far.' : ''}</p>${row(`trial:${d.mode}`, 'Try again')}${row('quit', 'Return to title')}</div>`; break; }
      case 'endings': { const all = ['witness2', 'witness3', 'witness4', 'witness5'].filter((w) => run.has(`met_${w}`)).length; S.innerHTML = `<div class="panel" style="width:820px"><h2>The sun is waiting</h2><p class="d">It will do whatever you ask. You are allowed to decide slowly.</p>${ENDINGS.map((e) => row(`end:${e.id}`, e.choice, e.needs && all < 4 ? `You have heard ${all} of the four who were in the room` : run.has(`end_${e.id}`) ? 'Chosen once' : '', '', !!e.needs && all < 4)).join('')}${row('back', 'Not yet')}</div>`; break; }
      case 'after': S.innerHTML = `<div class="panel" style="width:760px"><h2>And afterwards</h2><p class="d">${ENDINGS.filter((e) => run.has(`end_${e.id}`)).length} of 3 endings seen. Level ${d.level}, ${time(d.playtime)}.</p>${row('cycle', 'Walk the road again', `New Game Plus ${d.cycle + 1}`)}${row('stay', 'Stay a while')}${row('quit', 'Return to title')}</div>`; break;
      case 'smith': S.innerHTML = `<div class="frame"><div class="tabs"><button class="cur">${this.smithName}</button><span>${d.glints} glints${Object.entries(MATS).filter(([k]) => d.mats[k]).map(([k, m]) => `, ${d.mats[k]} ${m.name.toLowerCase()}`).join('')}</span></div><div class="body"><div class="cols"><div class="list">${this.crafted().map((g) => row(`buy:${g.id}`, g.name, g.ok ? `${g.cost}${g.mats ? ' + materials' : ''}` : g.note, '', !g.ok)).join('')}${row('back', 'Leave')}</div><div class="side"></div></div></div></div>`; break;
      case 'credits': S.innerHTML = `<div class="panel" style="width:720px"><h2>Credits</h2><p>A game by Hawk.</p><p class="d" style="margin-top:12px">Every image and sound here is drawn or synthesised by the game's own code. Built with Phaser 3 and Howler.js (MIT). Set in Marcellus and Alegreya Sans (SIL Open Font License).</p>${row('back', 'Back')}</div>`; break;
      case 'over': S.innerHTML = `<div><h1>The light goes out</h1><p>${d.mode === 'hard' ? 'Half your glints stay with the dark.' : 'But something in your chest is still burning.'}</p><div class="menu">${d.mods.includes('iron') ? '<p>There was only one candle. This journey is over.</p>' : b('respawn', 'Rise again')}${b('quit', 'Return to title')}</div></div>`; break;
      case 'shrine': { const known = SHRINES.filter(([id]) => run.has(id)); S.innerHTML = `<div class="panel"><h2>Shrine</h2><p class="d">Wounds close, draughts refill, and the woods stir again. Your journey is saved.</p>${row('go:travel', 'Travel', `${known.length} ${known.length === 1 ? 'shrine' : 'shrines'} known`, '', known.length < 2)}${row('go:skills', 'Skills', run.skillPoints ? `${run.skillPoints} to spend` : '')}${row('unlearn', 'Unlearn all skills', 'Points returned', '', !d.skills.length)}${row('back', 'Rise')}</div>`; break; }
      case 'travel': S.innerHTML = `<div class="panel" style="width:680px"><h2>Travel</h2><div class="list" style="max-height:470px">${SHRINES.filter(([id]) => run.has(id)).map(([id, n, r]) => row(`travel:${id}`, n, r === d.room ? 'You are here' : ROOMS[r].region === n ? '' : ROOMS[r].region, '', r === d.room)).join('')}</div>${row('back', 'Back')}</div>`; break;
      case 'shop': S.innerHTML = `<div class="frame"><div class="tabs"><button class="cur">Wren's wares</button><span>${d.glints} glints</span></div><div class="body"><div class="cols"><div class="list">${this.goods().map((g) => row(`buy:${g.id}`, g.name, g.ok ? String(g.cost) : g.note, '', !g.ok)).join('')}${row('back', 'Leave')}</div><div class="side"></div></div></div></div>`; break;
    }
    const n = this.items().length; this.sel = Math.min(this.sel, Math.max(0, n - 1)); this.items().forEach((f, i) => f.classList.toggle('sel', i === this.sel)); this.detail(this.items()[this.sel]);
  }
}
export const ui = new UI();
export { ICON };
