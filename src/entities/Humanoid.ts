import Phaser from 'phaser';
import { blob, linear, paint, refine, type Ctx } from '../utils/canvas';
import { damp, lerp, smooth } from '../utils/math';

const RAD = Math.PI / 180, SS = 3;
const FAR = new Set(['ab', 'eb', 'lb', 'kb', 'w2']);

/**
 * Joint angles in degrees, positive meaning "forward" (toward the facing side).
 * Arms and legs hang at 0; elbows and weapon add to the limb above; knees bend backward.
 */
export interface Pose {
  t: number; h: number; ab: number; eb: number; af: number; ef: number; w: number;
  lb: number; kb: number; lf: number; kf: number; x: number; y: number; rot: number;
}
export const REST: Pose = { t: 4, h: 0, ab: 10, eb: 22, af: -8, ef: 26, w: 32, lb: -8, kb: 6, lf: 10, kf: 6, x: 0, y: 0, rot: 0 };
export const pose = (o: Partial<Pose>, base: Pose = REST): Pose => ({ ...base, ...o });
const KEYS = Object.keys(REST) as (keyof Pose)[];
export const mix = (a: Pose, b: Pose, k: number): Pose => { const o = {} as Pose; for (const q of KEYS) o[q] = lerp(a[q], b[q], k); return o; };
/** Keyframed pose with eased segments. */
export function keyed(frames: [number, Pose][], p: number): Pose {
  if (p <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) if (p <= frames[i][0]) return mix(frames[i - 1][1], frames[i][1], smooth((p - frames[i - 1][0]) / (frames[i][0] - frames[i - 1][0])));
  return frames[frames.length - 1][1];
}

export interface Look {
  scale: number; thigh: number; shin: number; torso: number; upper: number; fore: number; limb: number;
  leg: string; legLit: string; arm: string; armLit: string; hand: string;
  drawTorso(g: Ctx): void; drawHead(g: Ctx): void; drawSkirt?(g: Ctx): void;
  /** Painted over a finished limb: boots, bracers, plates. The joint is at 0, the far end at `len`. */
  dress?: Partial<Record<'thigh' | 'shin' | 'upper' | 'fore', (g: Ctx, len: number) => void>>;
}
interface Part { im: Phaser.GameObjects.Image; k: string }

/** A jointed figure assembled from painted parts and posed by forward kinematics. */
export class Humanoid {
  root: Phaser.GameObjects.Container;
  cur: Pose = { ...REST };
  private parts: Part[] = [];
  private weaponIm: Phaser.GameObjects.Image;
  private offIm: Phaser.GameObjects.Image;
  private skirtRot = 0;
  /** Local positions other systems attach effects to (container space, before facing flip). */
  neck = { x: 0, y: 0 }; hand = { x: 0, y: 0 }; tip = { x: 0, y: 0 }; headPos = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene, private look: Look, prefix: string, weapon: string, depth: number) {
    const L = look, limb = (key: string, len: number, w0: number, w1: number, c: string, lit: string, foot = false, hand = '') =>
      paint(scene, `${prefix}_${key}`, 40, 60, (g) => {
        g.translate(20, 12); g.fillStyle = linear(g, 0, len, [[0, c], [1, c]]);
        g.beginPath(); g.moveTo(-w0, 0); g.quadraticCurveTo(-w0 * 1.1, len * 0.4, -w1, len); g.lineTo(w1, len); g.quadraticCurveTo(w0 * 1.1, len * 0.4, w0, 0); g.arc(0, 0, w0, 0, Math.PI, true); g.fill(); blob(g, 0, len, w1);
        g.strokeStyle = lit; g.lineWidth = 1.5; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(w0 * 0.75, 0); g.quadraticCurveTo(w0 * 0.85, len * 0.4, w1 * 0.7, len); g.stroke(); g.globalAlpha = 1;
        if (foot) { g.fillStyle = c; g.beginPath(); g.moveTo(-w1 - 1, len - 3); g.lineTo(-w1 - 1.5, len + 4); g.lineTo(w1 + 7, len + 4); g.quadraticCurveTo(w1 + 5, len - 1, w1, len - 4); g.fill(); }
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(-12, -10, 12 - w0 * 0.25, len + 20); g.globalCompositeOperation = 'source-over';
        if (hand) { g.fillStyle = hand; blob(g, 0, len, w1 + 0.8); }
        look.dress?.[key as 'thigh']?.(g, len);
      }, SS);
    const l = L.limb;
    limb('thigh', L.thigh, 5.2 * l, 4 * l, L.leg, L.legLit); limb('shin', L.shin, 4.2 * l, 2.9 * l, L.leg, L.legLit, true);
    limb('upper', L.upper, 4 * l, 3.2 * l, L.arm, L.armLit); limb('fore', L.fore, 3.3 * l, 2.5 * l, L.arm, L.armLit, false, L.hand);
    paint(scene, `${prefix}_torso`, 80, 80, (g) => { g.translate(40, 60); L.drawTorso(g); }, SS);
    paint(scene, `${prefix}_head`, 80, 80, (g) => { g.translate(40, 50); L.drawHead(g); }, SS);
    if (L.drawSkirt) paint(scene, `${prefix}_skirt`, 80, 80, (g) => { g.translate(40, 12); L.drawSkirt!(g); }, SS);

    for (const q of ['thigh', 'shin', 'upper', 'fore', 'torso', 'head', ...(L.drawSkirt ? ['skirt'] : [])]) refine(scene, `${prefix}_${q}`, SS);
    this.root = scene.add.container(0, 0).setDepth(depth);
    const mk = (k: string, tex: string, ox: number, oy: number) => { const im = scene.add.image(0, 0, tex).setOrigin(ox, oy).setScale(1 / SS); this.root.add(im); this.parts.push({ im, k }); return im; };
    const T = (n: string) => `${prefix}_${n}`;
    this.offIm = mk('w2', weapon, 0.5, 0.16).setVisible(false);
    mk('ab', T('upper'), 0.5, 0.2); mk('eb', T('fore'), 0.5, 0.2);
    mk('lb', T('thigh'), 0.5, 0.2); mk('kb', T('shin'), 0.5, 0.2); mk('lf', T('thigh'), 0.5, 0.2); mk('kf', T('shin'), 0.5, 0.2);
    if (L.drawSkirt) mk('skirt', T('skirt'), 0.5, 0.15);
    mk('t', T('torso'), 0.5, 0.75); mk('h', T('head'), 0.5, 0.625);
    this.weaponIm = mk('w', weapon, 0.5, 0.16);
    mk('af', T('upper'), 0.5, 0.2); mk('ef', T('fore'), 0.5, 0.2);
    this.flash(null);
  }
  /** `pair` puts a second copy in the far hand. */
  setWeapon(tex: string, pair = false) { this.weaponIm.setTexture(tex); this.offIm.setTexture(tex).setVisible(pair); }
  showWeapon(v: boolean) { this.weaponIm.setVisible(v); }

  /** Ease toward a target pose; a higher rate snaps harder. */
  toward(p: Pose, rate: number, dt: number) { for (const k of KEYS) this.cur[k] = damp(this.cur[k], p[k], rate, dt); }

  apply(x: number, y: number, facing: number, weaponLen: number, dt: number, squash = 1) {
    const c = this.cur, L = this.look, S = L.scale, r = c.rot * RAD;
    this.root.setPosition(x, y).setScale(facing * S / Math.sqrt(squash), S * squash);
    const hipH = L.thigh + L.shin + 4;
    // Rotate the whole figure about its middle so rolls tumble in place.
    const mid = hipH + 6, rx = Math.sin(r) * (mid - hipH), ry = -mid + Math.cos(r) * (mid - hipH);
    const hx = c.x - rx, hy = ry + c.y;
    const down = (px: number, py: number, rot: number, len: number) => ({ x: px - Math.sin(rot) * len, y: py + Math.cos(rot) * len });
    const up = (px: number, py: number, rot: number, len: number) => ({ x: px + Math.sin(rot) * len, y: py - Math.cos(rot) * len });
    const T = r + c.t * RAD, sh = up(hx, hy, T, L.torso - 4), nk = up(hx, hy, T, L.torso);
    const LB = r - c.lb * RAD, KB = LB + c.kb * RAD, LF = r - c.lf * RAD, KF = LF + c.kf * RAD;
    const AB = r - c.ab * RAD, EB = AB - c.eb * RAD, AF = r - c.af * RAD, EF = AF - c.ef * RAD, WR = EF - c.w * RAD;
    const kb = down(hx, hy, LB, L.thigh), kf = down(hx, hy, LF, L.thigh), eb = down(sh.x, sh.y, AB, L.upper), ef = down(sh.x, sh.y, AF, L.upper), hf = down(ef.x, ef.y, EF, L.fore), hb = down(eb.x, eb.y, EB, L.fore);
    const H = r + (c.t * 0.4 + c.h) * RAD;
    this.skirtRot = damp(this.skirtRot, r - (c.lf + c.lb) * 0.25 * RAD + T * 0.3, 14, dt);
    const at: Record<string, [number, number, number]> = {
      ab: [sh.x, sh.y, AB], eb: [eb.x, eb.y, EB], lb: [hx, hy, LB], kb: [kb.x, kb.y, KB], lf: [hx, hy, LF], kf: [kf.x, kf.y, KF],
      skirt: [hx, hy, this.skirtRot], t: [hx, hy, T], h: [nk.x, nk.y, H], w: [hf.x, hf.y, WR], w2: [hb.x, hb.y, EB - c.w * RAD], af: [sh.x, sh.y, AF], ef: [ef.x, ef.y, EF],
    };
    for (const p of this.parts) { const a = at[p.k]; p.im.setPosition(a[0], a[1]).setRotation(a[2]); }
    const W = (p: { x: number; y: number }) => ({ x: x + p.x * facing * S, y: y + p.y * S * squash });
    this.neck = W(nk); this.hand = W(hf); this.tip = W(down(hf.x, hf.y, WR, weaponLen)); this.headPos = W(up(nk.x, nk.y, H, 11));
  }
  /** Solid colour while hurt; null restores the normal shading (far limbs sit slightly darker). */
  flash(c: number | null) {
    for (const p of this.parts) {
      if (c !== null) p.im.setTintFill(c);
      else if (FAR.has(p.k)) p.im.setTint(0xa8b0c0);
      else p.im.clearTint();
    }
  }
  setAlpha(a: number) { this.root.setAlpha(a); }
  destroy() { this.root.destroy(); }
}

/** Shared locomotion cycles. */
export function runPose(ph: number, k: number): Pose {
  const s = Math.sin(ph), c = Math.cos(ph), A = lerp(18, 46, k);
  return { t: lerp(5, 17, k), h: lerp(0, -8, k), lf: s * A + 7, kf: 10 + Math.max(0, c) * lerp(28, 78, k), lb: -s * A + 7, kb: 10 + Math.max(0, -c) * lerp(28, 78, k),
    af: -s * A * 0.75 - 14, ef: lerp(24, 48, k), ab: s * A * 0.9, eb: lerp(24, 62, k), w: lerp(30, -18, k), x: 0, y: lerp(0, 3, k) - Math.abs(c) * lerp(1.5, 5, k), rot: 0 };
}
export const idlePose = (t: number, base: Pose = REST): Pose => { const b = Math.sin(t * 2.1); return { ...base, t: base.t + b * 1.4, af: base.af + b * 2.2, ab: base.ab - b * 2.2, h: base.h - b * 1.2, y: base.y + b * 0.7 + 0.7 }; };

export const SWINGS: Record<string, [Pose, Pose, Pose]> = {
  down: [pose({ t: -16, h: 8, af: 205, ef: 34, w: 22, ab: 50, eb: 40, lf: 26, kf: 18, lb: -16, kb: 10 }), pose({ t: 24, h: -10, af: 48, ef: 4, w: -14, ab: -40, eb: 20, lf: 40, kf: 34, lb: -34, kb: 14, y: 5 }), pose({ t: 14, af: 14, ef: 8, w: 0, lf: 26, kf: 22, lb: -22, y: 3 })],
  up: [pose({ t: 20, h: -8, af: -38, ef: 4, w: -20, ab: 30, lf: 34, kf: 36, lb: -24, kb: 18, y: 6 }), pose({ t: -12, h: 12, af: 158, ef: 10, w: 26, ab: -30, eb: 30, lf: 22, kf: 8, lb: -26, kb: 4, y: -2 }), pose({ t: -4, af: 120, ef: 40, w: 30, lf: 16, lb: -16 })],
  thrust: [pose({ t: -8, h: 4, af: -46, ef: 116, w: 18, ab: 60, eb: 30, lf: 24, kf: 30, lb: -10, kb: 26, y: 5 }), pose({ t: 30, h: -18, af: 86, ef: 4, w: 0, ab: -60, eb: 8, lf: 54, kf: 44, lb: -48, kb: 6, y: 9 }), pose({ t: 22, af: 76, ef: 12, w: 0, ab: -30, lf: 44, kf: 40, lb: -38, y: 7 })],
  plunge: [pose({ t: 6, af: 150, ef: 30, w: -170, lf: 40, kf: 70, lb: 10, kb: 80 }), pose({ t: 10, h: 14, af: 34, ef: -8, w: -26, ab: 30, eb: 20, lf: 42, kf: 88, lb: 14, kb: 84 }), pose({ t: 10, h: 14, af: 34, ef: -8, w: -26, ab: 30, eb: 20, lf: 42, kf: 88, lb: 14, kb: 84 })],
  shoot: [pose({ t: -3, af: 86, ef: 4, w: 0, ab: 62, eb: 44, lf: 22, lb: -20 }), pose({ t: -8, af: 90, ef: 0, w: 0, ab: 34, eb: 104, lf: 24, lb: -24 }), pose({ t: -2, af: 84, ef: 4, w: 0, ab: 10, eb: 60, lf: 20, lb: -18 })],
};
/** Wind-up, strike and recovery for a swing, at progress p with the active window [on, off]. */
export function swingPose(kind: string, p: number, on: number, off: number): Pose { const [a, b, c] = SWINGS[kind]; return keyed([[on * 0.72, a], [lerp(on, off, 0.55), b], [off + (1 - off) * 0.4, b], [1, c]], p); }

