import Phaser from 'phaser';
import { DEPTH, STEP, TILE, VIEW_H, VIEW_W } from '../core/GameConfig';
import { bus } from '../core/EventBus';
import { Trail } from '../systems/hints/Trail';
import { Curtain, Draft, Engine, Flip, Gong, Grille, Rockfall, Surge, Works } from '../entities/props/Kingdom';
import { footing } from '../systems/world/Ground';
import { closeUp } from '../ui/CloseUp';
import { objective } from '../ui/MapView';
import { REMEDY, SURVIVAL, type Tier } from '../data/survival';
import { health, spoils } from '../systems/combat/Health';
import { run, trialRun } from '../core/RunState';
import type { Foe, World } from '../core/World';
import { DEVOURER, GUARDIAN, SENTINEL, STAG, WARDEN } from '../data/enemies';
import { ITEMS } from '../data/items';
import { ARENAS, bossFlag, CHAPTER_MAT, CHAPTER_NAMES, ENV, ENVS, FOLK, glyphs, lines, MATS, type Trait } from '../data/realm';
import { DEVOURER_VISION, END_CARD, GUARDIAN_VISION, HINTS, ILSE, INTRO, LAST, LORE, ORLA, PERRIN, SENTINEL_VISION, STAG_VISION, TAM, WARDEN_VISION, VILLAGERS, WREN, type Line } from '../data/story';
import { Fx } from '../effects/Fx';
import { Lighting } from '../effects/Lighting';
import type { Boss } from '../entities/bosses/Boss';
import { CaveDevourer } from '../entities/bosses/CaveDevourer';
import { RuinSentinel } from '../entities/bosses/RuinSentinel';
import { ShadowWarden } from '../entities/bosses/ShadowWarden';
import { FallenGuardian } from '../entities/bosses/FallenGuardian';
import { HollowStag } from '../entities/bosses/HollowStag';
import { BrambleBrute } from '../entities/enemies/BrambleBrute';
import { Gloomwing } from '../entities/enemies/Gloomwing';
import { HollowSoldier } from '../entities/enemies/HollowSoldier';
import { Thornling } from '../entities/enemies/Thornling';
import { HollowArcher, Mourner, Shade } from '../entities/enemies/VillageFoes';
import { Burrower, RelicKnight, Sporecap, Stalker, Voidmage, Watcher } from '../entities/enemies/DeepFoes';
import { Bars, Blight, Cap, Glyph, Veil } from '../entities/props/Depths';
import { Ambush, Blade, Chime, Key, Lift, Lock, Mural, SIGNS, Spears } from '../entities/props/Works';
import { areaNo, AREAS, chapterNo, envOf, progress } from '../systems/world/Areas';
import { Crumble, Icicle, Portal, Sundial, Vent } from '../entities/props/Realm';
import { Titan } from '../entities/bosses/Titan';
import { Player } from '../entities/player/Player';
import { Brazier, Chest, CrackedWall, Gate, Glints, LoreStone, Mote, Orb, Shrine, Urn, Wren, type Prop } from '../entities/props/Props';
import { Bell, CrackedFloor, House, Lantern, Npc } from '../entities/props/Village';
import { audio } from '../systems/audio/Audio';
import { Shots } from '../systems/combat/Shots';
import type { Input } from '../systems/input/Input';
import { Cell, type Grid } from '../systems/physics/Grid';
import { Guide } from '../systems/hints/Guide';
import { quests } from '../systems/quests/QuestLog';
import { Save } from '../systems/save/Save';
import { Atmosphere, spell } from '../systems/world/Atmosphere';
import { Backdrop } from '../systems/world/Backdrop';
import { exitSpawn, makeGrid, ROOMS, type RoomDef, type RoomObject } from '../systems/world/Rooms';
import { Terrain } from '../systems/world/TerrainPainter';
import { THEMES } from '../systems/world/Themes';
import { fogKey } from '../ui/MapView';
import { ui } from '../ui/UI';
import { clamp, damp, overlap, rnd } from '../utils/math';

export interface Arrival { room: string; exit?: string; x?: number; y?: number; dir?: 1 | -1; intro?: boolean; wake?: boolean }

/** Everything a room needs to stage a keeper. */
interface Stage { flag: string; def: typeof STAG; west: string; east: string; music: [string, string]; after: string; ability?: 'wall' | 'slam' | 'ward' | 'step' | 'celestial' | 'cinder' | 'still' | 'glide'; vision: string[]; reward: () => Line; mat?: string; dusk: [number, number]; tint: number }
const STAGES: Record<string, Stage> = {
  stag: { flag: 'boss_stag', def: STAG, west: 'gate_arena_w', east: 'gate_arena_e', music: ['boss', 'boss2'], after: 'woods', ability: 'wall', vision: STAG_VISION, dusk: [0x806c94, 0x5c4878], tint: 0xa070c8, reward: () => ({ who: 'Grip of the Stag', text: `Hold toward a wall to cling. ${ui.kbd('up')} climbs, ${ui.kbd('jump')} springs away. Somewhere in the glade there was a cliff.` }) },
  devourer: { flag: 'boss_devourer', def: DEVOURER, west: 'gate_arena_maw_w', east: 'gate_arena_maw_e', music: ['devourer', 'devourer2'], after: 'caves', ability: 'ward', vision: DEVOURER_VISION, dusk: [0x7c5870, 0x603c58], tint: 0xff7090, reward: () => ({ who: 'Ember Ward', text: `Standing still, hold ${ui.kbd('up')} and press ${ui.kbd('ability')}. The ward takes one blow for you, and blight cannot touch you while it lasts.` }) },
  sentinel: { flag: 'boss_sentinel', def: SENTINEL, west: 'gate_arena_core_w', east: 'gate_arena_core_e', music: ['sentinel', 'sentinel2'], after: 'ruins', ability: 'step', vision: SENTINEL_VISION, dusk: [0x88a0b0, 0x807888], tint: 0xffb090, reward: () => ({ who: 'Shadowstep', text: `Hold ${ui.kbd('up')} and press ${ui.kbd('dodge')} to step through the air as a shadow. Bars will not stop you.` }) },
  warden: { flag: 'boss_warden', def: WARDEN, west: 'gate_arena_dusk_w', east: 'gate_arena_dusk_e', music: ['warden', 'warden2'], after: 'hearth', ability: 'celestial', vision: WARDEN_VISION, dusk: [0x886080, 0x684868], tint: 0xff70b0, reward: () => ({ who: 'Celestial form', text: `Blows fill the sun beside your weapon. When it is full, hold ${ui.kbd('guard')} and press ${ui.kbd('ability')} to remember what you were.` }) },
  guardian: { flag: 'boss_guardian', def: GUARDIAN, west: 'gate_nave_w', east: 'gate_nave_e', music: ['guardian', 'guardian2'], after: 'hearth', ability: 'slam', vision: GUARDIAN_VISION, dusk: [0x94787c, 0x745058], tint: 0xe08860, reward: () => ({ who: "Guardian's Weight", text: `In the air, hold ${ui.kbd('down')} and press ${ui.kbd('ability')} to come down like a bell. It breaks cracked ground.` }) },
};
const GIFTS: Record<string, { ability: 'cinder' | 'still' | 'glide'; line: () => Line }> = {
  throne: { ability: 'cinder', line: () => ({ who: 'Cinderwalk', text: 'Aldous lends you his warmth. Molten rock can no longer hurt you, and you can wade through it.' }) },
  glacier: { ability: 'still', line: () => ({ who: 'Stillness', text: `Standing, hold ${ui.kbd('down')} and press ${ui.kbd('ability')}. For four seconds the world moves at the glacier's pace, and you do not.` }) },
  domain: { ability: 'glide', line: () => ({ who: 'Glide', text: `Cassian gives you his borrowed coat. Hold ${ui.kbd('jump')} while you fall and it catches the air.` }) },
};
for (const [i, e] of ENVS.entries()) {
  const g = GIFTS[e.id], mat = CHAPTER_MAT[e.ch];
  STAGES[e.id] = { flag: bossFlag(e.id), def: { id: e.id, name: e.boss.name, title: e.boss.title, hp: 0, xp: 0, glints: 700 + i * 60 } as typeof STAG, west: `gate_arena_${e.id}_w`, east: `gate_arena_${e.id}_e`, music: [`keeper_${e.id}`, `keeper_${e.id}2`], after: `env_${e.id}`, ability: g?.ability, vision: e.boss.vision, dusk: [0x8c7888, 0x705c74], tint: e.boss.tint, mat, reward: g?.line ?? (() => ({ who: e.boss.name, text: `Something is left where they stood. Five measures of ${MATS[mat].name.toLowerCase()}, warm from the hand.` })) };
}
/** Foes a keeper of each chapter calls to its side. */
const CALLED: Record<number, [string, Trait]> = { 2: ['hollow', 'ember'], 3: ['stalker', 'frost'], 4: ['hollow', 'venom'], 5: ['shade', 'void'] };
type Common = Burrower | Sporecap | Watcher | RelicKnight | Stalker | Voidmage | Thornling | HollowSoldier | Gloomwing | Shade | HollowArcher | Mourner;
/** Foes that come back when you rest. */
const COMMON: Record<string, new (w: World, x: number, y: number) => Common> = { thornling: Thornling, hollow: HollowSoldier, gloomwing: Gloomwing, shade: Shade, archer: HollowArcher, mourner: Mourner, burrower: Burrower, spore: Sporecap, watcher: Watcher, knight: RelicKnight, stalker: Stalker, voidmage: Voidmage };
/** Sets of glyphs that open a keeper's gate between them. */
const CHAINS: { flags: string[]; gate: string; text: string; sub: string; half: string }[] = [
  { flags: ['crystal_gallery', 'crystal_nest'], gate: 'gate_maw', text: 'Both crystals sing', sub: 'In the gallery, the roots pull back', half: 'A crystal sings' },
  { flags: ['seal_archive', 'seal_cistern'], gate: 'gate_sanctum', text: 'Both seals are broken', sub: 'The Sanctum opens beneath the atrium ledge', half: 'A seal breaks' },
  { flags: ['sigil_causeway', 'sigil_spire'], gate: 'gate_shadow', text: 'The gate has lost its shadow', sub: 'The way lies open at the Threshold', half: 'A sigil unravels' },
  ...ENVS.map((e) => ({ flags: glyphs(e.id), gate: `${e.id}_gate`, text: 'Both marks are awake', sub: `The gate opens at the heart of ${e.name}`, half: 'A mark wakes' })),
];

/** One room at a time. Entering builds it; leaving tears it down so only the current region is in memory. */
export class GameplayScene extends Phaser.Scene {
  grid!: Grid; fx!: Fx; light!: Lighting; input2!: Input; shots!: Shots; player!: Player; foes: Foe[] = []; time2 = 0;
  private room!: RoomDef; private props: Prop[] = []; private gates = new Map<string, Gate>(); private exits: RoomObject[] = []; private hints: RoomObject[] = []; private glints!: Glints; private back!: Backdrop; private ter!: Terrain; private air!: Atmosphere; private tufts: { im: Phaser.GameObjects.Image; x: number; bend: number }[] = [];
  private acc = 0; private leaving = false; private cam = { x: 0, y: 0, look: 0 }; private bossState: 'none' | 'wait' | 'fight' | 'won' = 'none'; boss: Boss | null = null; private cleared = false; private stage: Stage | null = null; private wet = false; private arrival!: Arrival; private focus: { x: number; y: number } | null = null; private near: Prop | null = null; private guide!: Guide; private fogT = 0; private autoSaveT = 0;
  /** Tests drive the simulation by hand. */
  manual = false;
  constructor() { super('game'); }
  /** What entities see. Phaser already owns `input`, `time` and `scene` here, so this is a separate view. */
  private asWorld!: World;

  init(a: Arrival) { this.arrival = a; }
  create() {
    const a = this.arrival, r = (this.room = ROOMS[a.room] ?? ROOMS.glade), th = THEMES[r.theme]; this.input2 = this.game.registry.get('input') as Input;
    this.timers = []; this.foes = []; this.props = []; this.exits = []; this.hints = []; this.gates.clear(); this.tufts = []; this.leaving = false; this.bossState = 'none'; this.boss = null; this.cleared = false; this.stage = null; this.slowT = 0; this.acc = 0; this.near = null; this.focus = null; this.wet = false; this.autoSaveT = 0; this.sealed = false; this.tune = ''; this.bellX = 0;
    // Someone who has already been past this room must be able to walk back through it.
    if (a.exit === 'east' && !run.has(`seen_${r.id}`)) for (const o of r.objects) if (o.type === 'gate' && !o.props.open && r.objects.some((q) => q.props.main && q.props.opens === `${r.id}_door`)) run.set(String(o.props.id));
    this.grid = makeGrid(r); this.light = new Lighting(this, th.ambient); this.fx = new Fx(this, this.light); this.fx.shakeOn = ui.settings.shake; this.game.registry.set('numbers', ui.settings.numbers); this.registry.set('numbers', ui.settings.numbers);
    // Keepers' halls keep their own weather.
    const sky = run.data.trial || r.objects.some((o) => ['keeper', ...Object.keys(STAGES)].includes(o.type)) ? th : spell(th, run.data.playtime); if (sky.weather !== th.weather && (sky.weather === 'storm' || sky.weather === 'drizzle')) this.light.ambient = Phaser.Display.Color.IntegerToColor(th.ambient).darken(sky.weather === 'storm' ? 26 : 13).color;
    this.back = new Backdrop(this, th, r.id); this.ter = new Terrain(this, this.grid, th, r.id); this.air = new Atmosphere(this, sky, r.id, this.grid, this.light, this.fx); this.setLite(ui.settings.lite);
    const self = this; this.asWorld = { scene: this, get grid() { return self.grid; }, fx: this.fx, light: this.light, input: this.input2, get shots() { return self.shots; }, get player() { return self.player; }, get foes() { return self.foes; }, get time() { return self.time2; }, futile: (f) => this.guide?.futile(f), dropGlints: (x, y, n) => this.glints.drop(x, y, n), onPlayerDeath: () => this.died(), after: (t, f) => this.after(t, f), slow: (s, q) => this.slowFor(s, q), reward: (t, x, y) => this.payout(t, x, y), lit: (x, y) => this.isLit(x, y) };
    const env = this.envOf(r.id), later = run.data.cycle > 0 && !env; run.heat = later ? 1.8 : 1;
    this.shots = new Shots(this.asWorld); this.glints = new Glints(this.asWorld);

    let at = { x: a.x ?? 0, y: a.y ?? 0, dir: a.dir ?? (1 as 1 | -1) }; const st = r.objects.find((o) => o.type === 'start'); if (a.exit) at = exitSpawn(r, a.exit); else if (!a.x || !a.y) at = st ? { x: st.x, y: st.y, dir: 1 } : exitSpawn(r, String((r.objects.find((o) => o.type === 'exit' && o.props.id === 'west') ?? r.objects.find((o) => o.type === 'exit'))?.props.id));
    // A save made before this room was redrawn may stand where there is rock now, or over nothing at all.
    if (!a.exit && a.x && a.y && !this.footed(at.x, at.y)) { const s = r.objects.find((o) => o.type === 'shrine'), e = r.objects.find((o) => o.type === 'exit'); at = s ? { x: s.x, y: s.y, dir: 1 } : e ? exitSpawn(r, String(e.props.id)) : at; }
    this.player = new Player(this, this.light, at.x, at.y); this.player.bind(this.asWorld); this.player.place(at.x, at.y, at.dir); this.player.lava = env?.hazard === 'lava'; this.player.footing = footing(r.theme); run.flow = 0; Object.assign(this.player.motor.env, { ice: env?.phys?.ice ?? 0, wind: env?.phys?.wind ?? 0, grav: env?.phys?.grav ?? 1 }); this.placeObjects(r); this.pairPortals();
    if (later) for (const f of this.foes) if (f === this.boss) { const b = f as unknown as { hp: number; maxHp: number }; b.hp = b.maxHp = b.maxHp * 2.6; }
    this.ter.tufts.forEach((t) => { const im = this.add.image(t.x, t.y, `tuft${t.k}`).setOrigin(0.5, 1).setScale(0.5).setTint(Phaser.Display.Color.HexStringToColor(t.k === 2 ? '#e8e0c0' : th.plant).color).setDepth(t.k === 1 ? DEPTH.front : DEPTH.prop); this.tufts.push({ im, x: t.x, bend: 0 }); }); this.ter.glows.forEach((g, i) => { if (i % 2 === 0) this.light.add({ x: g.x, y: g.y, r: 130, color: Phaser.Display.Color.HexStringToColor(th.plant).color, a: 0.5 }); });

    this.guide = new Guide({ room: r, get player() { return self.player; }, get foes() { return self.foes; }, get fighting() { return self.bossState === 'fight' || self.sealed; }, bossId: this.stage ? (Object.entries(STAGES).find(([, v]) => v === this.stage)?.[0] ?? null) : null, shut: (id) => this.gates.get(id)?.shut ?? false, barred: (o) => this.barred.get(o)?.() ?? false, get pressX() { return self.input2.x; } }); ui.hint(false); this.trail = new Trail(this, r, this.grid); this.goal = ''; this.goalT = 2.2; ui.next = () => (run.data.trial ? null : this.guide.next());
    run.data.room = r.id; run.data.x = at.x; run.data.y = at.y; bus.emit('room:entered', { id: r.id }); this.cam.x = at.x - VIEW_W / 2; this.cam.y = at.y - VIEW_H * 0.62; this.camera(0, true); this.cameras.main.fadeIn(420, 3, 5, 10);
    ui.hud(!a.intro); ui.letterbox(false); audio.setAmbience(sky.ambience); const stage = this.stage as Stage | null, freed = run.has('boss_guardian'); if (stage) { void audio.setMusic('clearing'); void audio.prepare(stage.music[0]).then(() => audio.prepare(stage.music[1])); } else void audio.setMusic(r.id === 'clearing' ? 'woods' : freed && (r.music === 'village' || r.id === 'chapel') ? 'hearth' : r.music);
    const first = !run.has(`seen_${r.id}`); run.set(`seen_${r.id}`); if (!a.intro) { if (first) this.after(0.5, () => ui.banner(r.title, this.placeLine(r))); if (!a.wake) this.save(); if (first && env && r.id.endsWith('_a') && ['valley', 'lake', 'deadcity', 'voidlands'].includes(env.id) && !run.data.trial) this.after(0.1, () => ui.cards([...(env.id === 'valley' ? END_CARD : []), `Chapter ${['', '', 'Two', 'Three', 'Four', 'Five'][env.ch]}`, CHAPTER_NAMES[env.ch]], () => ui.banner(r.title, this.placeLine(r)))); }
    if (a.intro) { this.player.frozen = true; this.player.act = { k: 'rest', t: 0 }; ui.cards([...INTRO, 'Chapter One', CHAPTER_NAMES[1]], () => { ui.hud(true); ui.banner(r.title, this.placeLine(r)); this.after(0.7, () => (this.player.frozen = false)); this.save(); }); }
    if (a.wake) { this.player.rest(); this.save(); }
    const offs = [bus.on('brazier:lit', ({ id }) => this.onBrazier(id)), bus.on('item:gained', () => this.save())]; this.events.once('shutdown', () => { offs.forEach((f) => f()); this.glints.collectAll(); this.props.forEach((p) => p.destroy()); this.foes.forEach((f) => f.destroy()); this.player.destroy(); this.back.destroy(); this.ter.destroy(); this.air.destroy(); });
  }

  /** True while the ground here is shut. */
  private sealed = false;
  private tune = '';
  private bellX = 0;
  /** Where in the whole road this place stands. */
  private placeLine(r: RoomDef) { return `${r.region} · area ${areaNo(r.region)} of ${AREAS.length}`; }
  private envOf(id: string) { return envOf(id); }
  /** Builds a foe from `kind` or `kind+trait`, fitted to its chapter. */
  private spawn(type: string, x: number, y: number) {
    const [kind, trait] = type.split('+') as [string, Trait | undefined], w = this.asWorld, env = this.envOf(this.room.id), foe = kind === 'brute' ? new BrambleBrute(w, x, y) : new COMMON[kind](w, x, y);
    return trait || run.data.cycle ? foe.adapt(trait ?? null, env?.ch ?? (run.data.cycle ? 4 : 1)) : foe;
  }
  /** Room to stand here, and ground within a short fall. */
  private footed(x: number, y: number) { const g = this.grid; if (g.solidPx(x, y - 8) || g.solidPx(x, y - 60)) return false; for (let d = 0; d < 12 * TILE; d += 12) { const c = g.atPx(x, y + d + 2); if (c === Cell.Thorns) return false; if (c === Cell.Solid || c === Cell.OneWay || c === Cell.Water) return true; } return false; }
  /** What the machines of this room share, and which of them stand in the way now. */
  private works = new Works(); private barred = new Map<RoomObject, () => boolean>();
  private pairPortals() { const ps = this.props.filter((p): p is Portal => p instanceof Portal); for (const p of ps) p.twin = ps.find((q) => q.id === (p.id % 2 ? p.id + 1 : p.id - 1)) ?? null; }
  private placeObjects(r: RoomDef) {
    this.works = new Works(); this.barred.clear(); this.props.push(new Engine(this.works)); const w = this.asWorld, env = this.envOf(r.id), done = env && run.has(bossFlag(env.id));
    for (const o of r.objects) {
      const id = String(o.props.id ?? ''); if (o.type.includes('+')) { this.foes.push(this.spawn(o.type, o.x, o.y)); continue; }
      switch (o.type) {
        case 'thornling': case 'hollow': case 'gloomwing': case 'shade': case 'archer': case 'mourner': case 'burrower': case 'spore': case 'watcher': case 'knight': case 'stalker': case 'voidmage': this.foes.push(this.spawn(o.type, o.x, o.y)); break;
        case 'keeper': if (env && !done) this.setBoss(env.id, new Titan(w, env, ENVS.indexOf(env), o.x, o.y, { l: 3 * TILE, r: (r.w - 3) * TILE }, (n, x) => { const [k, t] = CALLED[env.ch]; for (let i = 0; i < n; i++) { const f = this.spawn(`${k}+${t}`, clamp(x + i * 90, 5 * TILE, (r.w - 5) * TILE), o.y); this.foes.push(f); this.fx.burst('soul', f.body.x, f.body.y - 40, 22, env.boss.tint); } })); else if (env?.id === 'realm') this.props.push(new Sundial(w, o.x, o.y, () => this.ending())); break;
        case 'folk': { const who = String(o.props.who), f = FOLK[who]; this.props.push(new Npc(w, o.x, o.y, o, who, f.name, () => this.folk(who))); break; }
        case 'vent': this.props.push(new Vent(w, o.x, o.y, env?.boss.tint ?? 0xffa060)); break; case 'icicle': this.props.push(new Icicle(w, o.x, o.y)); break; case 'portal': this.props.push(new Portal(w, o.x, o.y, Number(id), env?.boss.tint ?? 0xc080ff)); break;
        case 'crumble': this.props.push(new Crumble(w, o, Phaser.Display.Color.HexStringToColor(env?.ground[1] ?? '#5a5560').color, Phaser.Display.Color.HexStringToColor(env?.ground[2] ?? '#b0a8b8').color)); break;
        case 'lift': this.props.push(new Lift(w, o)); break; case 'spears': this.props.push(new Spears(w, o, this.sting(14), this.tint())); break; case 'blade': this.props.push(new Blade(w, o.x, o.y, o, this.sting(18))); break;
        case 'chime': this.foes.push(new Chime(w, o.x, o.y, o, (c) => this.strike(c, String(o.props.tune), String(o.props.opens)))); break;
        case 'mural': this.props.push(new Mural(w, o.x, o.y, o, (t) => ui.lore('A carving of four signs', [`In this order: ${t.map((k) => SIGNS[k]).join(', then ')}.`, 'Somewhere near here, four bells carry the same signs.'], () => undefined))); break;
        case 'key': if (!run.has(id)) this.props.push(new Key(w, o.x, o.y, o, (k) => { run.set(k); bus.emit('toast', { text: 'A key', sub: 'It fits a locked door in this place' }); this.save(); })); break;
        case 'ambush': this.props.push(new Ambush(w, o, { shut: () => this.shutRing(o), spawn: (k, x, y, n) => this.challenger(k, x, y, n, o), won: () => this.ringWon(o) })); break;
        case 'rockfall': this.props.push(new Rockfall(w, o, this.sting(11))); break; case 'surge': this.props.push(new Surge(w, o)); break; case 'draft': this.props.push(new Draft(w, o, this.tint())); break;
        case 'grille': { const g = new Grille(w, o, this.works); this.barred.set(o, () => g.closed); this.props.push(g); break; } case 'flip': this.foes.push(new Flip(w, o.x, o.y, this.works)); break;
        case 'curtain': { const c = new Curtain(w, o, this.works, this.sting(9)); this.barred.set(o, () => c.closed); this.props.push(c); break; } case 'gong': this.foes.push(new Gong(w, o.x, o.y, this.works, Number(o.props.time ?? 6))); break;
        case 'cap': this.props.push(new Cap(w, o.x, o.y)); break; case 'bars': this.props.push(new Bars(w, o)); break; case 'veil': this.props.push(new Veil(w, o)); break; case 'blight': this.props.push(new Blight(w, o)); break;
        case 'glyph': this.foes.push(new Glyph(w, o.x, o.y, id, String(o.props.look ?? 'bell'), Number(o.props.time ?? 0), (open) => this.timedDoor(String(o.props.opens), open))); break;
        case 'perrin': this.props.push(new Npc(w, o.x, o.y, o, 'perrin', 'Perrin', () => this.greet('perrin', PERRIN, 'boss_devourer', () => ui.open('pack')))); break; case 'ilse': this.props.push(new Npc(w, o.x, o.y, o, 'ilse', 'Ilse', () => this.ilse())); break;
        case 'last': this.props.push(new Npc(w, o.x, o.y, o, 'last', 'the small shadow', () => this.greet('last', LAST, 'met_last', () => { if (!run.data.items.includes('sixtysecond')) this.gain('sixtysecond'); }))); break;
        case 'devourer': if (!run.has('boss_devourer')) this.setBoss('devourer', new CaveDevourer(w, o.x, o.y, { l: 3 * TILE, r: (r.w - 3) * TILE })); break; case 'sentinel': if (!run.has('boss_sentinel')) this.setBoss('sentinel', new RuinSentinel(w, o.x, o.y, { l: 3 * TILE, r: (r.w - 3) * TILE })); break; case 'warden': if (!run.has('boss_warden')) this.setBoss('warden', new ShadowWarden(w, o.x, o.y, { l: 3 * TILE, r: (r.w - 3) * TILE })); break;
        case 'house': this.props.push(new House(w, o, run.has('boss_guardian'))); break; case 'lantern': case 'lamp': this.foes.push(new Lantern(w, o.x, o.y, id, o.type === 'lantern')); break; case 'bell': this.foes.push(new Bell(w, o.x, o.y, (x) => this.boss?.onBell?.(x))); break;
        case 'floor': if (!run.has(id)) this.foes.push(new CrackedFloor(w, o, () => { run.set(id); this.save(); })); break;
        case 'orla': this.props.push(new Npc(w, o.x, o.y, o, 'orla', 'Orla', () => this.orla())); break; case 'tam': this.props.push(new Npc(w, o.x, o.y, o, 'tam', 'Tam', () => this.tam())); break;
        case 'villager': if (run.has('boss_guardian')) { const k = Number(o.props.look); this.props.push(new Npc(w, o.x, o.y, o, `v${k}`, ['a neighbour', 'a widow', 'a child'][k], () => ui.dialogue([{ who: ['Neighbour', 'Widow', 'Child'][k], text: VILLAGERS[k] }], () => undefined))); } break;
        case 'guardian': if (!run.has('boss_guardian')) this.setBoss('guardian', new FallenGuardian(w, o.x, o.y, { l: 3 * TILE, r: (r.w - 3) * TILE })); break;
        case 'brute': if (!run.has(`brute_${r.id}`)) this.foes.push(this.spawn('brute', o.x, o.y)); break;
        case 'brazier': this.foes.push(new Brazier(w, o.x, o.y, id)); break; case 'cache': if (!run.has(id)) this.foes.push(new Urn(w, o.x, o.y, id, Number(o.props.glint))); break;
        case 'wall': if (!run.has(id)) this.foes.push(new CrackedWall(w, o, () => { run.set(id); this.save(); })); break;
        case 'gate': { const g = new Gate(w, o, o.props.open === true || run.has(id) || (id === 'gate_arena_e' && run.has('boss_stag')) || (id === 'gate_nave_e' && run.has('boss_guardian'))); this.gates.set(id, g); this.props.push(g); if (o.props.key) this.props.push(new Lock(w, o.x + o.w / 2, o.y + o.h, o, String(o.props.key), () => { this.openWay(id); this.save(); })); break; }
        case 'shrine': this.props.push(new Shrine(w, o.x, o.y, o, (s) => this.rest(s))); break; case 'lore': this.props.push(new LoreStone(w, o.x, o.y, o, (k) => { const L = LORE[k] ?? env?.lore; if (!L) return; ui.lore(L.title, L.text, () => { run.set(k); bus.emit('lore:read', { id: k }); if (k === 'lore_burrow') quests.start('oath'); }); })); break;
        case 'chest': this.props.push(new Chest(w, o.x, o.y, o, (it) => this.gain(it.startsWith('item_') ? ENV[it.slice(5)].item : it))); break; case 'mote': if (!run.has(id)) this.props.push(new Mote(w, o.x, o.y, o)); break; case 'wren': this.props.push(new Wren(w, o.x, o.y, o, () => this.talk())); break;
        case 'ember': if (!run.data.abilities.flame) this.props.push(new Orb(w, o.x, o.y, o, 0xffa040, 'Reach for the ember', () => this.ability('flame', 'The First Ember', `${ui.kbd('ability')} casts Flame. It burns foes and wakes what the dark put out.`))); break;
        case 'orb': if (!run.data.abilities.breath) this.props.push(new Orb(w, o.x, o.y, o, 0x7ff0e0, 'Take the second breath', () => this.ability('breath', 'Second Breath', `Your second leap, ${ui.kbd('jump')} again in the air, now carries you much higher.`))); break;
        case 'stag': if (!run.has('boss_stag')) this.setBoss('stag', new HollowStag(w, o.x, o.y, { l: 3 * TILE, r: (r.w - 3) * TILE })); break; case 'exit': this.exits.push(o); break; case 'hint': this.hints.push(o); break;
      }
    }
  }
  private setBoss(k: string, b: Boss) {
    this.bossState = 'wait'; this.boss = b; const st = (this.stage = STAGES[k]); this.foes.push(b);
    b.onPhase = (n) => { void audio.setMusic(st.music[1], 500); this.light.ambient = st.dusk[n === 3 ? 1 : 0]; if (n === 3) { this.back.tint(st.tint); this.air.setWeather(st.tint); } }; b.onDefeated = () => this.victory();
  }
  setLite(on: boolean) { this.back.setLite(on); this.air.setLite(on); }
  /** Kills are what fill the bag. What does not fit is lost. */
  private payout(tier: Tier, x: number, y: number) {
    const got = spoils(tier), who = { normal: 'Creature eliminated', strong: 'Strong creature eliminated', elite: 'Elite eliminated', boss: 'Keeper defeated' }[tier]; let n = 0;
    for (const k of ['medicine', 'adrenaline'] as const) {
      if (!got[k]) continue; const fit = health.stow(k, got[k]), at = n++ * 0.35;
      if (!fit) { this.fx.number(x, y - 60 - at * 70, `${REMEDY[k].name} full`, '#b8b0a0'); continue; }
      const first = !run.has(`had_${k}`); run.set(`had_${k}`); bus.emit('toast', { text: `${REMEDY[k].name} acquired${fit > 1 ? ` ×${fit}` : ''}`, sub: first ? `${who}. ${this.input2.device === 'touch' ? 'Tap its new button' : `Press ${this.input2.label(k)}`} to use it` : who });
      // It leaps from the fallen foe to your hand.
      const p = this.player.body, im = this.add.image(x, y, `wp_${k}`).setDepth(DEPTH.glow).setScale(0.55), o = { t: 0 }, sx = x, sy = y; audio.play(k === 'adrenaline' ? 'relic' : 'pickup', k === 'adrenaline' ? 0.45 : 0.8, k === 'adrenaline' ? 1.5 : 1);
      this.tweens.add({ targets: o, t: 1, delay: at * 1000, duration: 900, ease: 'Cubic.easeIn', onUpdate: () => { const e = o.t; im.setPosition(sx + (p.x - sx) * e, sy + (p.y - 46 - sy) * e - Math.sin(e * Math.PI) * 90).setRotation(Math.sin(e * 7) * 0.3); }, onComplete: () => { im.destroy(); this.fx.ring(p.x, p.y - 46, 70, k === 'adrenaline' ? 0xffb050 : 0xa0f0c0, 300); } });
    }
  }
  private goal = ''; private goalT = 0; private trail!: Trail;
  private timers: { t: number; fn: () => void }[] = [];
  private slowT = 0;
  private slowFor(s: number, quiet = false) { if (this.slowT <= 0 && !quiet) { this.fx.flash(0xa080ff, 0.16, 500); audio.play('warn', 0.5, 0.6); } this.slowT = s; }
  private isLit(x: number, y: number) { return this.foes.some((f) => f instanceof Lantern && f.lit && Math.hypot(f.body.x - x, f.body.y - 90 - y) < Lantern.REACH); }
  private after(t: number, fn: () => void) { this.timers.push({ t, fn }); }

  // Story beats
  private ability(k: 'flame' | 'breath' | 'wall', name: string, text: string) { run.data.abilities[k] = true; bus.emit('ability:gained', { id: k }); ui.dialogue([{ who: name, text }], () => this.save()); }
  private gain(id: string) {
    if (id !== 'hoard' && id !== 'scar' && id !== 'wick') { this.gainItem(id); return; } const d = run.data, ch = chapterNo(this.room.region), mat = CHAPTER_MAT[ch]; audio.play('relic', 0.7);
    if (id === 'scar') { d.baseHp += 5; d.hp = Math.min(run.maxHp, d.hp + 30); ui.dialogue([{ who: 'A keepsake', text: 'What it left behind is still warm. Maximum health is raised by 5.' }], () => this.save()); return; }
    if (id === 'wick') { d.baseEnergy += 5; d.energy = run.maxEnergy; ui.dialogue([{ who: 'Unburnt wick', text: 'It takes light from your hand and does not give it back. Maximum energy is raised by 5.' }], () => this.save()); return; }
    const n = 60 + ch * 60; d.glints += n; if (mat) d.mats[mat] = (d.mats[mat] ?? 0) + 3; ui.dialogue([{ who: 'A hidden hoard', text: mat ? `${n} glints, and three measures of ${MATS[mat].name.toLowerCase()}.` : `${n} glints, put away for a day that did not come.` }], () => this.save());
  }
  private gainItem(id: string) { const it = ITEMS[id], d = run.data; if (id === 'vessel') { d.baseHp += 25; d.hp = run.maxHp; } else if (!d.items.includes(id)) d.items.push(id); else d.glints += 200; if (it.kind !== 'weapon' && it.kind !== 'vessel' && !d.equipped[it.kind]) d.equipped[it.kind] = id; bus.emit('item:gained', { id }); audio.play('relic', 0.7); ui.dialogue([{ who: it.name, text: it.kind === 'weapon' ? `${it.text} ${ui.kbd('swap')} changes weapon.` : it.text }], () => undefined); }
  private talk() {
    bus.emit('npc:talked', { id: 'wren' }); const q = run.data.quests.motes, shop = () => ui.open('shop');
    if (run.has('boss_stag') && !run.has('wren_freed')) { run.set('wren_freed'); ui.dialogue(WREN.freed, () => (q?.done && !q.claimed ? this.reward() : shop())); return; }
    if (!q) { ui.dialogue(WREN.first, () => { quests.start('motes'); this.save(); }); return; } if (q.done && !q.claimed) { this.reward(); return; }
    ui.dialogue(q.claimed ? WREN.after : WREN.waiting, shop);
  }
  private reward() { ui.dialogue(WREN.reward, () => { const d = run.data; d.quests.motes.claimed = true; d.maxFlasks++; d.flasks++; d.glints += 60; audio.play('relic'); bus.emit('quest:updated', { id: 'motes', text: 'Quest complete. +1 draught, 60 glints' }); this.save(); }); }
  /** First meeting, then a short line once the story has moved, then straight to business. */
  private greet(id: string, lines: Record<string, Line[]>, flag: string, then: () => void) { if (!run.has(`met_${id}`)) { run.set(`met_${id}`); ui.dialogue(lines.first, then); } else if (run.has(flag) && !run.has(`${id}_later`)) { if (id !== 'last') run.set(`${id}_later`); ui.dialogue(lines.after, then); } else then(); }
  private ilse() {
    const q = run.data.quests.tablets, d = run.data; if (!q) { ui.dialogue(ILSE.first, () => { quests.start('tablets'); this.save(); }); return; }
    if (q.done && !q.claimed) { ui.dialogue(ILSE.reward, () => { q.claimed = true; d.glints += 150; bus.emit('quest:updated', { id: 'tablets', text: 'Quest complete. 150 glints' }); this.gain('vessel'); this.save(); }); return; } ui.dialogue(q.claimed ? ILSE.after : ILSE.waiting, () => undefined);
  }
  // Doors, bells and shut ground
  private sting(n: number) { return n * (1 + (chapterNo(this.room.region) - 1) * 0.3); }
  private tint() { return this.envOf(this.room.id)?.boss.tint ?? 0xc070d0; }
  /** Opens a gate for good, and looks at it if it is far away. */
  private openWay(id: string) { run.set(id); const g = this.gates.get(id); if (!g) return; if (Math.hypot(g.x - this.player.body.x, g.y - this.player.body.y) > 560) { this.focusOn(g.x, g.y - 80, 1.9); this.after(0.7, () => g.open()); } else g.open(); }
  private strike(c: Chime, tune: string, door: string) {
    const all = this.foes.filter((f): f is Chime => f instanceof Chime); if (tune[this.tune.length] === String(c.sym)) { c.on = true; this.tune += c.sym; if (this.tune === tune) { audio.play('relic'); this.fx.flash(0xffe0a0, 0.2, 500); bus.emit('toast', { text: 'The bells agree', sub: 'A door has opened' }); this.after(0.5, () => { this.openWay(door); this.save(); }); } return; }
    this.tune = ''; this.after(0.25, () => { all.forEach((q) => (q.on = false)); audio.play('bell', 0.5, 0.5); }); bus.emit('toast', { text: 'The notes die away', sub: 'That was not the order. Look for a carving' });
  }
  private ringGates(o: RoomObject) { return ['l', 'r'].map((s) => this.gates.get(`gate_arena_${String(o.props.id)}_${s}`)!); }
  private shutRing(o: RoomObject) { this.sealed = true; this.ringGates(o).forEach((g) => g.close()); void audio.setMusic(o.props.name ? 'champion' : 'ambush', 500); }
  private challenger(kind: string, x: number, y: number, name: string, o: RoomObject): Foe {
    const top = kind[0] === '!', f = this.spawn(top ? kind.slice(1) : kind, x, y); f.pen = { x: o.x, y: o.y, w: o.w, h: o.h }; this.foes.push(f); if (!top) return f;
    const pal = String(o.props.waves).split(/[;,]/).find((k) => k[0] !== '!') ?? 'hollow'; f.crown(name, () => { for (const s of [-1, 1]) { const g = this.spawn(pal, clamp(f.body.x + s * 150, o.x + 40, o.x + o.w - 40), y); g.pen = f.pen; this.fx.burst('soul', g.body.x, g.body.y - 40, 20, 0xff6080); this.foes.push(g); this.called.push(g); } });
    ui.banner(name, String(o.props.title)); bus.emit('boss:start', { id: 'champion', name, title: String(o.props.title) }); return f;
  }
  private called: Foe[] = [];
  private ringWon(o: RoomObject) {
    this.sealed = false; const id = String(o.props.id), top = !!o.props.name; run.set(id); for (const f of this.called) if (f.alive) { this.fx.burst('soul', f.body.x, f.body.y - 40, 18, 0xff6080); f.destroy(); this.foes = this.foes.filter((q) => q !== f); } this.called = [];
    this.ringGates(o).forEach((g) => g.open()); this.glints.drop(o.x + o.w / 2, o.y + o.h - 60, (top ? 70 : 30) * chapterNo(this.room.region)); audio.play('victory', 0.6); void audio.setMusic(this.room.music, 1600); bus.emit('boss:end', { id: '', won: false });
    if (top) this.after(1.2, () => this.gain('scar')); else bus.emit('toast', { text: 'The way opens' }); this.save();
  }
  /** Read once, when a keeper falls: what this area was, and what comes next. */
  private areaDone(then: () => void) {
    const R = this.room.region, n = areaNo(R), p = progress(R), ch = chapterNo(R), next = AREAS[n], t = Math.round((run.data.areas[R] ?? 0) / 60), T: string[] = [`Area ${n} of ${AREAS.length}. You found ${p.rooms} of its ${p.allRooms} rooms and ${p.finds} of ${p.allFinds} things hidden in them.`]; if (t > 0) T.push(`You spent ${t} ${t === 1 ? 'minute' : 'minutes'} here.`);
    if (n % 5 === 0) T.push(`That is the end of Chapter ${['', 'One', 'Two', 'Three', 'Four', 'Five'][ch]}, ${CHAPTER_NAMES[ch]}.`); if (next) T.push(`The road goes on to ${next}.`); ui.lore(`${R} is behind you`, T, then);
  }
  /** Opens or shuts a door on a timer. Refuses to shut on top of the player. */
  private timedDoor(id: string, open: boolean): boolean { const g = this.gates.get(id), o = this.room.objects.find((q) => q.props.id === id); if (!g || !o) return true; if (run.has(id)) return true; if (open) { this.bellX = this.player.body.x; g.open(); return true; } if (this.room.objects.filter((q) => q.props.opens === id).length === 1 && Math.sign(this.player.body.x - g.x) !== Math.sign(this.bellX - g.x)) { run.set(id); bus.emit('toast', { text: 'The door stays open', sub: 'You were quick enough' }); this.save(); return true; } if (overlap(this.player.body.rect(6), o)) return false; g.close(); return true; }
  private orla() { const first = !run.has('met_orla'), freed = run.has('boss_guardian') && !run.has('orla_freed'), shop = () => ui.open('forge'); run.set('met_orla'); if (freed) run.set('orla_freed'); if (first) ui.dialogue(ORLA.first, shop); else if (freed) ui.dialogue(ORLA.after, shop); else shop(); }
  /** People of the later kingdoms: a first meeting, a favour, a craft, a confession. */
  private folk(who: string) {
    const f = FOLK[who], d = run.data, met = run.has(`met_${who}`), e = this.envOf(this.room.id), freed = !!e && run.has(bossFlag(e.id)), q = f.want ? d.quests[f.want.id] : undefined, w = f.want; bus.emit('npc:talked', { id: who });
    const shop = () => { if (f.smith) ui.smith(f.name); }, say = (t: string[], then: () => void) => ui.dialogue(lines(f.name, t), then);
    if (!met) { run.set(`met_${who}`); say(f.first, () => { if (w) { say([w.text], () => { quests.start(w.id); this.save(); }); return; } if (f.witness) bus.emit('toast', { text: 'A witness', sub: `${['witness2', 'witness3', 'witness4', 'witness5'].filter((k) => run.has(`met_${k}`)).length} of 4 who were in the room` }); this.save(); shop(); }); return; }
    if (w && q && !q.claimed) { if ((d.mats[w.mat] ?? 0) >= w.n) { d.mats[w.mat] -= w.n; q.done = q.claimed = true; q.count = w.n; say(w.thanks, () => { bus.emit('quest:updated', { id: w.id, text: 'Quest complete' }); this.gain(w.reward); this.save(); }); } else say([`${w.text} You have ${d.mats[w.mat] ?? 0} of ${w.n}.`], () => undefined); return; }
    if (freed && !run.has(`${who}_later`)) { run.set(`${who}_later`); say(f.later, shop); return; } if (f.smith) shop(); else say(freed ? f.later : f.first.slice(-1), () => undefined);
  }
  private tam() {
    const q = run.data.quests.names, d = run.data; if (!q) { ui.dialogue(TAM.first, () => { quests.start('names'); this.save(); }); return; }
    if (q.done && !q.claimed) { ui.dialogue(TAM.reward, () => { q.claimed = true; d.glints += 80; bus.emit('quest:updated', { id: 'names', text: 'Quest complete. 80 glints' }); this.gain('names'); this.save(); }); return; }
    ui.dialogue(run.has('boss_guardian') ? TAM.after : q.claimed ? TAM.idle : TAM.waiting, () => undefined);
  }
  private rest(s: Shrine) { const d = run.data; this.player.rest(); d.hp = run.maxHp; d.energy = run.maxEnergy; d.flasks = run.refill; d.checkpoint = { room: this.room.id, x: s.x - 46, y: s.y }; this.player.resetRevive(); this.fx.burst('soul', s.x, s.y - 90, 30, 0xffc070); this.respawnFoes(); this.save(); this.after(0.45, () => ui.open('shrine')); }
  private respawnFoes() { const kinds = Object.values(COMMON); this.foes = this.foes.filter((f) => { const e = kinds.some((K) => f instanceof K) || !!(f as Foe & { trait?: string | null }).trait; if (e) f.destroy(); return !e; }); for (const o of this.room.objects) if (COMMON[o.type] || o.type.includes('+')) this.foes.push(this.spawn(o.type, o.x, o.y)); }
  private onBrazier(id: string) {
    const o = this.room.objects.find((q) => q.props.id === id); if (!o) return; const g = this.gates.get(String(o.props.opens));
    const ch = CHAINS.find((q) => q.flags.includes(id));
    if (ch) { const all = ch.flags.every((f) => run.has(f)); if (all) { run.set(ch.gate); const here = this.gates.get(ch.gate); if (here) { this.focusOn(here.x, here.y - 80, 1.9); this.after(0.7, () => here.open()); } } bus.emit('toast', all ? { text: ch.text, sub: ch.sub } : { text: ch.half, sub: 'One more remains' }); }
    else if (id.startsWith('lantern_')) { if (['lantern_lane', 'lantern_cellars', 'lantern_roofs'].every((l) => run.has(l))) { run.set('gate_chapel'); bus.emit('toast', { text: 'Three lanterns burn', sub: 'The chapel gate in Candle Square lets go' }); } }
    else if (g) {
      const want = this.room.objects.filter((q) => q.props.opens === o.props.opens && !q.props.time), left = want.filter((q) => !run.has(String(q.props.id))).length;
      if (o.props.lid) { run.set(String(o.props.lid)); this.gates.get(String(o.props.lid))?.open(); }
      if (left) bus.emit('toast', { text: o.type === 'brazier' ? 'A fire wakes' : 'Something heavy moves', sub: `${left} more in this place` }); else { this.openWay(String(o.props.opens)); bus.emit('toast', id === 'brazier_glade' ? { text: 'The thorns let go', sub: 'The road leads deeper into Whispering Woods' } : { text: 'The way is open' }); }
    } else if (run.has('brazier_burrow') && run.has('brazier_canopy')) { run.set('gate_stag'); bus.emit('toast', { text: 'Both fires burn', sub: 'Far off, the thorn gate lets go' }); } else bus.emit('toast', { text: 'A brazier wakes', sub: 'One more still sleeps' }); this.save();
  }
  /** Reads out the hint, then shows the place it is talking about. */
  private advise() {
    const a = this.guide.take(); if (!a) return; ui.hint(false); this.player.motor.body.vx = 0;
    ui.dialogue(a.lines.map((text) => ({ who: 'Hint', text })), () => { const l = a.look; if (!l || this.bossState === 'fight' || Math.hypot(l.x - this.player.body.x, l.y - this.player.body.y) < 200) return; this.focusOn(l.x, l.y, 2.6); this.after(1, () => { this.fx.ring(l.x, l.y - 20, 150, 0xffd890, 800); audio.play('relic', 0.35, 1.4); }); this.after(1.7, () => this.fx.ring(l.x, l.y - 20, 150, 0xffd890, 800)); });
  }
  private focusOn(x: number, y: number, ms: number) { this.player.frozen = true; this.focus = { x, y }; this.after(ms, () => { this.focus = null; this.player.frozen = false; }); }
  private startBoss() {
    this.bossState = 'fight'; const s = this.boss!, st = this.stage!, p = this.player; p.frozen = true; p.body.vx = 0; ui.letterbox(true); void audio.setMusic('', 600); this.gates.get(st.west)!.close(); this.focus = { x: s.body.x - 120, y: s.body.y - 120 }; s.begin();
    this.after(1.15, () => ui.banner(st.def.name, st.def.title)); this.after(2.7, () => { this.focus = null; p.frozen = false; ui.letterbox(false); bus.emit('boss:start', st.def); void audio.setMusic(st.music[0], 300); });
  }
  /** When a keeper falls, whatever it called goes with it. */
  private clearSummons() { this.cleared = true; this.player.motor.env.wind = this.envOf(this.room.id)?.phys?.wind ?? 0; this.foes = this.foes.filter((f) => { const own = f !== this.boss && !!(f as Foe & { trait?: string | null }).trait; if (own) { this.fx.burst('soul', f.body.x, f.body.y - 40, 16); f.destroy(); } return !own; }); }
  private victory() {
    this.bossState = 'won'; const st = this.stage!, s = this.boss!; this.payout('boss', s.body.x, s.body.y - 90); const env = this.envOf(this.room.id); this.player.motor.env.wind = env?.phys?.wind ?? 0; if (run.data.trial) { this.trialNext(); return; }
    run.set(st.flag); if (st.ability) run.data.abilities[st.ability] = true; if (st.mat) run.data.mats[st.mat] = (run.data.mats[st.mat] ?? 0) + 5; this.glints.drop(s.body.x, s.body.y - 90, st.def.glints); bus.emit('boss:end', { id: st.def.id, won: true }); audio.play('victory'); this.player.frozen = true; this.light.ambient = THEMES[this.room.theme].ambient; this.back.tint(0xffffff);
    this.after(1.3, () => ui.cards(st.vision, () => { this.player.frozen = false; for (const g of [st.west, st.east]) { run.set(g); this.gates.get(g)!.open(); } void audio.setMusic(st.after, 2500); if (env?.id === 'realm') { const at = this.room.objects.find((o) => o.type === 'keeper')!; this.props.push(new Sundial(this.asWorld, at.x, at.y, () => this.ending())); this.save(); this.ending(); return; } ui.dialogue([st.reward()], () => { bus.emit('toast', { text: 'Two skill points', sub: 'Spend them from the pause menu' }); this.save(); this.areaDone(() => undefined); }); }));
  }
  /** Trial of Keepers: half your wounds close, one draught returns, and the next door opens. */
  private trialNext() {
    const d = run.data, i = d.trial!.i + 1; bus.emit('boss:end', { id: this.stage!.def.id, won: false }); audio.play('victory'); this.glints.collectAll(); const best = Save.recordTrial(d.mode, i, d.playtime);
    if (i >= ARENAS.length) { this.player.frozen = true; this.after(1.6, () => { ui.hud(false); ui.trialEnd(i, ARENAS.length, d.playtime, best); }); return; }
    const frac = d.hp / run.maxHp; trialRun(d.mode, i, d); d.hp = Math.min(run.maxHp, run.maxHp * frac + run.maxHp * 0.5); d.energy = run.maxEnergy; d.flasks = Math.min(d.maxFlasks, d.flasks + 1); this.after(1.6, () => this.leave({ room: ARENAS[i], exit: 'west' }));
  }
  private died() { const sid = Object.entries(STAGES).find(([, v]) => v === this.stage)?.[0]; if (sid && this.bossState === 'fight') Guide.losses[sid] = (Guide.losses[sid] ?? 0) + 1;  const T = run.data.trial; if (T) { void audio.setMusic('', 1200); const best = Save.recordTrial(run.data.mode, T.i, run.data.playtime); this.after(1.5, () => { audio.play('defeat'); ui.hud(false); ui.trialEnd(T.i, ARENAS.length, run.data.playtime, best); }); return; } if (run.data.mods.includes('iron')) Save.erase(run.data.slot); void audio.setMusic('', 1200); bus.emit('boss:end', { id: this.stage?.def.id ?? '', won: false }); run.data.deaths++; if (run.data.mode === 'hard') run.data.glints = Math.floor(run.data.glints / 2); this.after(1.5, () => { audio.play('defeat'); ui.hud(false); ui.open('over'); }); }
  save(exact = false) { if (run.data.trial) return true; const d = run.data, p = this.player.body; if (!this.player.alive) return true; d.room = this.room.id; if (exact || (p.grounded && !p.ride && !this.sealed && this.bossState !== 'fight')) { d.x = p.x; d.y = p.y; } const ok = Save.write(d); if (ok) bus.emit('save:done', {}); return ok; }
  respawn() { const c = run.data.checkpoint, d = run.data; health.fade(); d.hp = run.maxHp; d.energy = run.maxEnergy; d.flasks = run.refill; this.scene.restart({ room: c.room, x: c.x || undefined, y: c.y || undefined, wake: true } satisfies Arrival); }
  travel(id: string) { for (const r of Object.values(ROOMS)) { const o = r.objects.find((q) => q.type === 'shrine' && q.props.id === id); if (o) { this.leave({ room: r.id, x: o.x - 46, y: o.y, wake: true }); run.data.checkpoint = { room: r.id, x: o.x - 46, y: o.y }; } } }
  private leave(a: Arrival) { if (this.leaving) return; this.leaving = true; this.player.frozen = true; this.cameras.main.fadeOut(260, 3, 5, 10); this.after(0.28, () => this.scene.restart(a)); }

  // Frame
  update(_t: number, ms: number) {
    const dt = Math.min(0.05, ms / 1000); this.input2.poll(dt); if (this.manual) return;
    if (!ui.blocking) { this.hotkeys(); this.acc += dt; let n = 0; while (this.acc >= STEP && n++ < 8) { this.acc -= STEP; this.tick(STEP); } if (n >= 8) this.acc = 0; run.data.playtime += dt; const R = this.room.region; run.data.areas[R] = (run.data.areas[R] ?? 0) + dt; }
    this.draw(ui.blocking ? 0 : dt, dt);
  }
  private hotkeys() { const i = this.input2; if (!this.player.alive || this.player.frozen) { i.take('pause'); i.take('inventory'); i.take('map'); return; } const go = (v: 'pause' | 'satchel' | 'map') => { run.data.x = this.player.body.x; run.data.y = this.player.body.y; audio.play('ui'); ui.open(v); }; if (i.take('pause')) go('pause'); else if (i.take('inventory')) go('satchel'); else if (i.take('map')) go('map'); }
  /** One fixed simulation step. */
  tick(dt: number) {
    if (this.fx.hitstop > 0) { this.fx.hitstop -= dt; return; } this.time2 += dt; const p = this.player, b = p.body;
    for (const q of this.timers) q.t -= dt; const due = this.timers.filter((q) => q.t <= 0); if (due.length) { this.timers = this.timers.filter((q) => q.t > 0); due.forEach((q) => q.fn()); }
    this.slowT -= dt; const wt = this.slowT > 0 ? dt * 0.28 : dt; p.step(dt); for (const f of this.foes) f.step(wt); this.shots.step(wt); this.glints.step(dt); for (const q of this.props) q.step(dt);
    if (this.bossState === 'fight' && this.boss && !this.boss.alive && !this.cleared) this.clearSummons();
    if (['burrow', 'canopy'].includes(this.room.id) && !run.has(`brute_${this.room.id}`) && this.foes.some((f) => f instanceof BrambleBrute && !f.alive)) { run.set(`brute_${this.room.id}`); const it = this.room.id === 'burrow' ? 'barkmail' : 'thornweave'; this.after(1.2, () => this.gain(it)); } this.foes = this.foes.filter((f) => { const gone = f !== this.boss && !f.alive && 'dieT' in f && (f as unknown as { dieT: number }).dieT > 2; if (gone) f.destroy(); return !gone; });
    const inWater = this.grid.atPx(b.x, b.y - 14) === Cell.Water; if (inWater !== this.wet) { this.wet = inWater; this.air.splash(b.x, b.y - 14, 200 + Math.abs(b.vy) * 0.5); }
    if (p.frozen || !p.alive) return;
    this.trail.step(dt, b.x, b.y, b.grounded || inWater, !ui.settings.arrows || !!run.data.trial || this.bossState === 'fight' || this.sealed);
    this.guide.step(dt); ui.hint(this.guide.active); this.goalT -= dt; if (this.goalT <= 0) { this.goalT = 0.6; const o = objective(), id = o && !run.data.trial && this.bossState !== 'fight' && !this.sealed ? `${o.room}.${o.type}.${o.id}` : ''; if (id !== this.goal) { this.goal = id; if (id) ui.goal(this.guide.next()?.short ?? ''); } } if (this.input2.take('hint')) this.advise();
    this.near = null; let bd = 1e9; for (const q of this.props) { if (!q.use || !q.prompt?.()) continue; const dx = Math.abs(q.x - b.x), dy = Math.abs(q.y - b.y); if (dx < (q.reach ?? 60) && dy < 70 && dx < bd) { bd = dx; this.near = q; } }
    if (this.input2.take('interact') && this.near && b.grounded && !p.act) { b.vx = 0; this.near.use!(); return; }
    if (this.bossState === 'wait' && b.x > 9 * TILE) this.startBoss();
    for (const e of this.exits) if (overlap({ x: b.x - 4, y: b.y - 40, w: 8, h: 40 }, e)) { const to = String(e.props.to); if (run.data.trial) break; this.leave({ room: to, exit: String(e.props.at) }); break; }
  }
  /** After the last keeper: choose what happens to the light. */
  private ending() { ui.endings((id) => { run.set(`end_${id}`); this.save(); }); }

  draw(dt: number, real: number) {
    const b = this.player.body; if (dt > 0) { this.player.render(dt); for (const f of this.foes) f.render(dt); }
    this.camera(dt); const c = this.cameras.main; this.back.update(real, c.scrollX, c.scrollY, this.room.h * TILE - VIEW_H); this.air.update(real, c.scrollX, c.scrollY);
    for (const t of this.tufts) { if (Math.abs(t.x - c.scrollX - VIEW_W / 2) > VIEW_W * 0.6) { t.im.setVisible(false); continue; } const d = b.x - t.x, push = Math.abs(d) < 34 && Math.abs(b.y - t.im.y) < 40 ? clamp(b.vx / 320, -1, 1) * 0.55 : 0; t.bend = damp(t.bend, push, push ? 18 : 5, real); t.im.setVisible(true).setRotation(t.bend + Math.sin(this.time2 * 1.7 + t.x * 0.02) * 0.05 + this.air.wind * 0.0007); }
    this.trail.draw(real, b.x, b.y); this.light.render(real); ui.refresh(); { const a = this.player.act; closeUp.update(a?.k === 'remedy' ? a.item : null, a?.k === 'remedy' ? a.t / SURVIVAL[a.item].time : 0, real); } this.prompts(); this.fogT -= real; if (this.fogT <= 0) { this.fogT = 0.25; this.explore(); } this.autoSaveT += dt; if (this.autoSaveT > 60 && b.grounded && this.bossState !== 'fight') { this.autoSaveT = 0; this.save(); }
  }
  private prompts() { const b = this.player.body; if (this.player.frozen || ui.blocking || !this.player.alive) { ui.prompt(null); return; } if (this.near) { ui.prompt(`${ui.kbd('interact')} ${this.near.prompt!()}`); return; } const h = this.hints.find((o) => Math.abs(o.x - b.x) < 175 && Math.abs(o.y - b.y) < 170 && (o.props.id !== 'flame' || run.data.abilities.flame) && (o.props.id !== 'ember' || !run.data.abilities.flame)); ui.prompt(h ? HINTS[String(h.props.id)](ui.kbd) : null); }
  private explore() { const e = (run.data.explored[this.room.id] ??= []), b = this.player.body, x = b.x / TILE, y = b.y / TILE - 1; for (let j = -6; j <= 6; j += 6) for (let i = -12; i <= 12; i += 6) { const cx = x + i, cy = y + j; if (cx < 0 || cy < 0 || cx >= this.room.w || cy >= this.room.h) continue; const k = fogKey(cx, cy); if (!e.includes(k)) e.push(k); } }
  private camera(dt: number, snap = false) {
    const p = this.player, b = p.body, W = this.room.w * TILE, H = this.room.h * TILE, c = this.cam; c.look = damp(c.look, p.facing * 90 + clamp(b.vx * 0.16, -80, 80), 2.6, dt);
    let tx = b.x - VIEW_W / 2 + c.look, ty = b.y - VIEW_H * 0.64 + (b.vy > 500 ? 90 : 0); if (this.input2.y > 0.6 && b.grounded && !p.act && Math.abs(b.vx) < 10) ty += 130; if (this.bossState === 'fight' && this.boss && !this.focus) { tx = (b.x * 1.25 + this.boss.body.x * 0.75) / 2 - VIEW_W / 2; ty = b.y - VIEW_H * 0.72; } if (this.focus) { tx = this.focus.x - VIEW_W / 2; ty = this.focus.y - VIEW_H * 0.55; }
    tx = clamp(tx, 0, W - VIEW_W); ty = clamp(ty, 0, H - VIEW_H); if (snap) { c.x = tx; c.y = ty; } else { c.x = damp(c.x, tx, this.focus ? 3.4 : 7, dt); c.y = damp(c.y, ty, b.vy > 600 ? 11 : 5.5, dt); }
    this.fx.shakeAmt = damp(this.fx.shakeAmt, 0, 9, dt || 0.016); const s = this.fx.shakeAmt; this.cameras.main.setScroll(Math.round(clamp(c.x + rnd(-s, s), 0, W - VIEW_W)), Math.round(clamp(c.y + rnd(-s, s), 0, H - VIEW_H)));
  }
}
