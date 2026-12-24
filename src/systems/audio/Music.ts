import { ENVS } from '../../data/realm';
import { seeded } from '../../utils/math';
import { wavUri } from './Synth';

/** Score sketches: chords per bar, a melody in scale steps, and which voices play. Rendered offline, looped seamlessly. */
interface Piece { bpm: number; bars: number; chords: number[][]; melody: (number | null)[]; pluck: number; pad: number; bass: number; drums: 0 | 1 | 2; lead: 'flute' | 'bell' | 'strings'; bright: number }
const D = 62; // D4
const PIECES: Record<string, Piece> = {
  menu: { bpm: 60, bars: 8, chords: [[-12, 0, 7, 14], [-14, -2, 5, 12], [-16, -4, 3, 10], [-17, -5, 2, 7], [-12, 0, 7, 15], [-9, 3, 7, 14], [-16, -4, 3, 8], [-17, -5, 2, 11]], melody: [null, null, 12, 14, 15, null, 14, 12, 10, null, null, 7, 8, null, 7, null, null, null, 12, 14, 15, 19, 17, 15, 14, null, 12, null, 11, null, null, null], pluck: 0.22, pad: 0.55, bass: 0.4, drums: 0, lead: 'strings', bright: 900 },
  woods: { bpm: 76, bars: 8, chords: [[-12, 0, 7, 14], [-12, 0, 5, 9], [-14, -2, 5, 14], [-12, 0, 7, 10], [-9, 3, 7, 14], [-14, -2, 5, 10], [-7, 5, 9, 12], [-12, 0, 7, 14]], melody: [null, 14, 12, null, 9, null, null, null, null, 10, 9, 7, 5, null, null, null, null, 15, 14, null, 10, null, 12, null, 9, null, 7, null, 7, null, null, null], pluck: 0.5, pad: 0.42, bass: 0.35, drums: 0, lead: 'flute', bright: 1300 },
  burrow: { bpm: 58, bars: 6, chords: [[-24, -12, 3, 7], [-24, -12, 1, 8], [-24, -12, 3, 7], [-26, -14, 2, 5], [-24, -12, 1, 8], [-24, -12, 0, 7]], melody: [null, null, 15, null, null, 13, null, null, 12, null, null, null, null, null, 8, null, null, 7, null, null, null, null, null, null], pluck: 0.16, pad: 0.5, bass: 0.5, drums: 0, lead: 'bell', bright: 520 },
  village: { bpm: 63, bars: 8, chords: [[-17, -5, 2, 7], [-14, -2, 3, 10], [-16, -4, 0, 7], [-17, -5, -1, 2], [-17, -5, 2, 7], [-21, -9, 3, 7], [-16, -4, 3, 8], [-19, -7, 0, 5]], melody: [null, 14, null, 15, 14, null, 10, null, null, 7, null, 10, 8, null, null, null, null, 14, null, 19, 17, null, 15, null, 14, null, 12, null, 11, null, null, null], pluck: 0.3, pad: 0.42, bass: 0.34, drums: 0, lead: 'bell', bright: 800 },
  hearth: { bpm: 72, bars: 8, chords: [[-14, -2, 3, 7], [-9, 3, 7, 10], [-16, -4, 3, 8], [-7, 5, 10, 14], [-14, -2, 3, 7], [-12, 0, 3, 7], [-16, -4, 3, 8], [-14, -2, 5, 10]], melody: [10, null, 14, null, 15, 14, 10, null, 12, null, 8, null, 10, null, null, null, 10, null, 14, null, 19, 17, 15, null, 14, null, 12, null, 10, null, null, null], pluck: 0.55, pad: 0.4, bass: 0.32, drums: 0, lead: 'flute', bright: 1500 },
  guardian: { bpm: 104, bars: 8, chords: [[-17, -5, -2, 2], [-17, -5, -1, 3], [-21, -9, -2, 3], [-19, -7, 0, 5], [-17, -5, -2, 2], [-16, -4, 0, 3], [-21, -9, -5, 3], [-15, -3, 0, 6]], melody: [7, null, null, 10, null, null, 14, null, 15, null, 14, null, 10, null, null, null, 7, null, null, 12, null, null, 15, null, 14, null, 11, null, 6, null, null, null], pluck: 0.3, pad: 0.45, bass: 0.7, drums: 1, lead: 'strings', bright: 1300 },
  guardian2: { bpm: 124, bars: 8, chords: [[-17, -5, -2, 2], [-16, -4, 0, 3], [-17, -5, -2, 2], [-14, -2, 3, 7], [-12, 0, 3, 8], [-16, -4, 0, 3], [-15, -3, 0, 6], [-15, -3, 0, 9]], melody: [14, null, 10, 7, 14, null, 15, 14, 12, null, 8, null, 7, null, null, null, 19, null, 15, 14, 19, null, 20, 19, 18, null, 15, null, 12, null, 6, null], pluck: 0.45, pad: 0.42, bass: 0.75, drums: 2, lead: 'strings', bright: 2000 },
  caves: { bpm: 56, bars: 8, chords: [[-22, -10, 2, 9], [-22, -10, 4, 9], [-24, -12, 3, 7], [-22, -10, 2, 5], [-26, -14, 1, 5], [-22, -10, 2, 9], [-24, -12, -1, 7], [-22, -10, 2, 9]], melody: [21, null, null, 16, null, null, 14, null, null, null, 19, null, 15, null, null, null, 17, null, null, 13, null, null, 14, null, null, null, 11, null, 9, null, null, null], pluck: 0.34, pad: 0.46, bass: 0.46, drums: 0, lead: 'bell', bright: 700 },
  devourer: { bpm: 118, bars: 8, chords: [[-22, -10, 2, 5], [-22, -10, 3, 6], [-22, -10, 2, 5], [-23, -11, 1, 4], [-22, -10, 2, 5], [-19, -7, 0, 5], [-22, -10, 3, 6], [-21, -9, 0, 6]], melody: [2, null, 3, null, 2, null, null, null, 6, null, 5, null, 3, null, null, null, 2, null, 3, null, 9, null, 8, null, 6, null, 5, 3, 2, null, null, null], pluck: 0.5, pad: 0.36, bass: 0.85, drums: 1, lead: 'strings', bright: 1100 },
  ruins: { bpm: 68, bars: 8, chords: [[-15, -3, 4, 9], [-13, -1, 6, 11], [-15, -3, 4, 9], [-8, 4, 8, 11], [-15, -3, 4, 9], [-13, -1, 6, 9], [-10, 2, 6, 9], [-8, 4, 8, 11]], melody: [null, 13, 11, null, 9, null, 16, null, null, 15, 13, null, 11, null, null, null, null, 13, 16, null, 18, null, 16, null, 14, null, 13, null, 11, null, null, null], pluck: 0.42, pad: 0.42, bass: 0.32, drums: 0, lead: 'flute', bright: 1500 },
  sentinel: { bpm: 126, bars: 8, chords: [[-15, -3, 0, 4], [-15, -3, 1, 6], [-13, -1, 2, 6], [-8, -4, -1, 4], [-15, -3, 0, 4], [-10, 2, 6, 9], [-13, -1, 2, 6], [-8, -4, 2, 8]], melody: [9, null, 12, 9, 16, null, 12, null, 14, null, 13, null, 9, null, null, null, 11, null, 14, 11, 18, null, 14, null, 16, null, 14, null, 8, null, null, null], pluck: 0.6, pad: 0.36, bass: 0.62, drums: 1, lead: 'bell', bright: 1900 },
  dusk: { bpm: 52, bars: 8, chords: [[-18, -6, 1, 6], [-18, -6, 0, 6], [-20, -8, -1, 4], [-19, -7, 0, 5], [-18, -6, 1, 6], [-23, -11, 1, 7], [-20, -8, -1, 4], [-17, -5, 1, 7]], melody: [null, null, 13, null, null, 12, null, null, 11, null, null, null, 8, null, null, null, null, null, 13, null, null, 19, null, null, 16, null, 11, null, 13, null, null, null], pluck: 0.14, pad: 0.6, bass: 0.5, drums: 0, lead: 'strings', bright: 640 },
  warden: { bpm: 144, bars: 8, chords: [[-18, -6, 1, 6], [-18, -6, 1, 6], [-20, -8, -1, 4], [-19, -7, 0, 5], [-18, -6, 1, 6], [-15, -3, 4, 9], [-20, -8, -1, 4], [-17, -5, 1, 7]], melody: [13, null, 13, 16, 18, null, 16, null, 13, null, 11, null, 13, null, null, null, 21, null, 20, 18, 16, null, 18, null, 16, null, 13, null, 12, null, 13, null], pluck: 0.55, pad: 0.38, bass: 0.72, drums: 2, lead: 'strings', bright: 2300 },
  clearing: { bpm: 54, bars: 4, chords: [[-24, -12, -5, 0], [-24, -12, -4, 1], [-24, -12, -5, 3], [-24, -12, -6, 1]], melody: [null, null, null, null, 12, null, 13, null, null, null, null, null, 12, null, 6, null], pluck: 0, pad: 0.6, bass: 0.55, drums: 0, lead: 'strings', bright: 480 },
  boss: { bpm: 138, bars: 8, chords: [[-12, 0, 3, 7], [-12, 0, 3, 7], [-16, -4, 0, 3], [-17, -5, -1, 2], [-12, 0, 3, 7], [-9, 3, 7, 10], [-16, -4, 0, 8], [-17, -5, 2, 11]], melody: [12, null, null, 15, 14, null, 12, null, null, null, 7, null, 12, 14, 15, null, 20, null, 19, null, 15, null, 14, null, 14, null, 11, null, 7, null, null, null], pluck: 0.4, pad: 0.35, bass: 0.6, drums: 1, lead: 'strings', bright: 1700 },
  boss2: { bpm: 152, bars: 8, chords: [[-12, 0, 3, 7], [-11, 1, 5, 8], [-12, 0, 3, 7], [-14, -2, 1, 5], [-16, -4, 0, 3], [-11, 1, 5, 8], [-17, -5, -1, 2], [-17, -5, 2, 11]], melody: [19, null, 15, null, 12, null, 15, 19, 20, null, 17, null, 13, null, null, null, 24, null, 22, 20, 19, null, 15, null, 17, null, 14, null, 11, null, 14, null], pluck: 0.5, pad: 0.4, bass: 0.7, drums: 2, lead: 'strings', bright: 2400 },
};
PIECES.champion = { ...PIECES.boss, bpm: 132, chords: PIECES.boss.chords.map((c) => c.map((n) => n - 5)), melody: [7, null, 7, 10, null, 7, null, 14, 15, null, 14, null, 10, null, null, null, 7, null, 7, 10, null, 7, null, 17, 15, null, 14, 10, 6, null, null, null], lead: 'strings', drums: 2, bass: 0.75 };
PIECES.ambush = { ...PIECES.clearing, bpm: 118, bars: 4, melody: [null, null, 12, null, null, 13, null, null, 12, null, null, 6, null, null, 7, null], drums: 1, bass: 0.7, pluck: 0.35, pad: 0.4, bright: 1100 };
for (const k of ['devourer', 'sentinel', 'warden']) PIECES[`${k}2`] = { ...PIECES[k], bpm: PIECES[k].bpm + 16, drums: 2, bright: PIECES[k].bright * 1.35 };
const SCALES = [[0, 2, 3, 5, 7, 8, 10], [0, 1, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10]];
/** Composes a place or its keeper from three numbers, the same way every time. */
function compose(root: number, mode: number, bpm: number, seed: number, fight: 0 | 1 | 2): Piece {
  const r = seeded(seed * 7919 + fight), sc = SCALES[mode], deg = (d: number) => root + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), roots = [0, [5, 3, 4, 6][Math.floor(r() * 4)], [3, 5, 2][Math.floor(r() * 3)], 4, 0, [2, 5, 3][Math.floor(r() * 3)], [5, 6, 1][Math.floor(r() * 3)], 4];
  const chords = roots.map((d) => [deg(d) - 12, deg(d), deg(d + 2), deg(d + 4) + (r() < 0.3 ? 12 : 0)]), melody: (number | null)[] = []; let at = 7 + Math.floor(r() * 4);
  for (let i = 0; i < 32; i++) { const tone = roots[Math.floor(i / 4)], strong = i % 4 === 0; if (r() < (fight ? (strong ? 0.95 : 0.55) : strong ? 0.72 : 0.36) && i < 29) { at += Math.round((r() - 0.5) * 5); if (strong) { const c = [0, 2, 4, 7, 9, 11].map((k) => tone + k); at = c.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a)); } at = Math.max(4, Math.min(16, at)); melody.push(deg(at) + (fight ? 0 : 0)); } else melody.push(null); }
  return { bpm: fight ? 108 + ((seed * 37) % 44) + (fight - 1) * 16 : bpm, bars: 8, chords, melody, pluck: fight ? 0.35 + r() * 0.25 : r() * 0.5, pad: fight ? 0.38 : 0.48, bass: fight ? 0.7 : 0.38, drums: fight, lead: (['flute', 'bell', 'strings'] as const)[(seed + (fight ? 1 : 0)) % 3], bright: (fight ? 1500 : 800) + r() * 900 };
}
ENVS.forEach((e, i) => { PIECES[`env_${e.id}`] = compose(...e.music, i + 3, 0); PIECES[`keeper_${e.id}`] = compose(e.music[0] - 2, e.music[1] === 2 ? 0 : 1, 0, i + 3, 1); PIECES[`keeper_${e.id}2`] = compose(e.music[0] - 2, 1, 0, i + 3, 2); });
const hz = (n: number) => 440 * Math.pow(2, (D + n - 69) / 12);

export async function renderMusic(id: string): Promise<string> {
  const p = PIECES[id], beat = 60 / p.bpm, len = p.bars * 4 * beat, TAIL = 4, SR = 22050;
  const ctx = new OfflineAudioContext(2, Math.ceil((len + TAIL) * SR), SR);
  const dry = ctx.createGain(), wet = ctx.createGain(), rev = ctx.createConvolver(); dry.connect(ctx.destination); wet.gain.value = p.drums ? 0.28 : 0.6; dry.connect(rev); rev.connect(wet); wet.connect(ctx.destination);
  const ir = ctx.createBuffer(2, SR * 3, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { y += ((Math.random() * 2 - 1) - y) * 0.45; d[i] = y * Math.exp(-i / (SR * 0.75)); } } rev.buffer = ir;
  const note = (f: number, t: number, d: number, v: number, type: OscillatorType, a: number, r: number, cut: number, pan = 0, det = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), q = ctx.createBiquadFilter(), P = ctx.createStereoPanner(); o.type = type; o.frequency.value = f; o.detune.value = det; q.type = 'lowpass'; q.frequency.value = cut; P.pan.value = pan;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d - r * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + r); o.connect(q); q.connect(g); g.connect(P); P.connect(dry); o.start(t); o.stop(t + d + r + 0.05); return o;
  };
  const nb = ctx.createBuffer(1, SR, SR); { const d = nb.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = Math.random() * 2 - 1; }
  const hit = (t: number, f: number, v: number, d: number, type: BiquadFilterType) => { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(q); q.connect(g); g.connect(dry); s.start(t, Math.random() * 0.5, d); };
  const drum = (t: number, f: number, v: number) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); o.connect(g); g.connect(dry); o.start(t); o.stop(t + 0.45); hit(t, 300, v * 0.35, 0.08, 'lowpass'); };

  for (let b = 0; b < p.bars; b++) {
    const t = b * 4 * beat, ch = p.chords[b % p.chords.length];
    ch.forEach((n, i) => { for (const det of [-7, 6]) note(hz(n), t, 4 * beat, p.pad * 0.055, 'sawtooth', p.drums ? 0.12 : 1.1, p.drums ? 0.3 : 1.3, p.bright, (i - 1.5) * 0.35, det); });
    note(hz(ch[0] - (ch[0] < -20 ? 0 : 12)), t, 3.8 * beat, p.bass * 0.2, 'triangle', 0.05, 0.4, 420);
    if (p.pluck) for (let e = 0; e < 8; e++) { if (!p.drums && (e * 7 + b * 3) % 5 === 0) continue; const n = ch[1 + ((e * 2 + b) % 3)] + 12 * (e % 3 === 2 ? 1 : 0); note(hz(n + (p.drums ? 0 : 12)), t + (e / 2) * beat, 0.05, p.pluck * (p.drums ? 0.11 : 0.09), p.drums ? 'sawtooth' : 'triangle', 0.005, p.drums ? 0.12 : 0.7, p.drums ? 1500 : 2600, Math.sin(e * 1.7) * 0.5); }
    if (p.drums) {
      for (const [q, v] of [[0, 1], [1.5, 0.6], [2, 0.9], [3.5, 0.7]]) drum(t + q * beat, 52, v * 0.5);
      for (const q of [1, 3]) { drum(t + q * beat, 92, 0.3); hit(t + q * beat, 1300, 0.12, 0.16, 'bandpass'); }
      for (let e = 0; e < (p.drums === 2 ? 16 : 8); e++) hit(t + (e * 4 * beat) / (p.drums === 2 ? 16 : 8), 6000, e % 2 ? 0.02 : 0.035, 0.05, 'highpass');
      for (let e = 0; e < 8; e++) note(hz(ch[0] - 12), t + (e / 2) * beat, 0.09, 0.1, 'sawtooth', 0.005, 0.08, 520);
    }
  }
  const stepLen = len / p.melody.length;
  p.melody.forEach((n, i) => {
    if (n === null) return; let hold = 1; while (i + hold < p.melody.length && p.melody[i + hold] === null && hold < 3) hold++;
    const t = i * stepLen, d = stepLen * hold * 0.92, f = hz(n);
    if (p.lead === 'flute') { const o = note(f * 2, t, d, 0.07, 'sine', 0.12, 0.5, 3000, 0.15), l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 5; g.gain.value = 7; l.connect(g); g.connect(o.detune); l.start(t); l.stop(t + d + 1); note(f * 2, t, d, 0.018, 'triangle', 0.12, 0.4, 3000, 0.15, 5); }
    else if (p.lead === 'bell') for (const [m, v, r] of [[2, 0.07, 2.2], [4.02, 0.03, 1.2], [7.9, 0.012, 0.5]]) note(f * m, t, 0.02, v, 'sine', 0.004, r, 8000, -0.2);
    else for (const det of [-9, 0, 8]) note(f, t, d, p.drums ? 0.045 : 0.03, 'sawtooth', p.drums ? 0.05 : 0.35, p.drums ? 0.15 : 0.7, p.bright * 1.5, det / 20, det);
  });
  const buf = await ctx.startRendering(), n = Math.floor(len * SR), out: Float32Array[] = []; let peak = 0.01;
  for (let c = 0; c < 2; c++) { const s = buf.getChannelData(c), o = s.slice(0, n); for (let i = n; i < s.length; i++) o[i - n] += s[i]; for (const x of o) peak = Math.max(peak, Math.abs(x)); out.push(o); }
  out.forEach((o) => { for (let i = 0; i < n; i++) o[i] = (o[i] / peak) * 0.82; });
  return wavUri(out, SR);
}
