/** Every sound in the game is synthesised here; there are no audio files. */
const SR = 22050;
type Gen = (t: number, i: number) => number;

export function wavUri(ch: Float32Array[], sr = SR): string {
  const n = ch[0].length, c = ch.length, buf = new ArrayBuffer(44 + n * c * 2), v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * c * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, sr, true); v.setUint32(28, sr * c * 2, true); v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * c * 2, true);
  const pcm = new Int16Array(buf, 44);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) pcm[i * c + k] = Math.max(-1, Math.min(1, ch[k][i])) * 32767;
  const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return `data:audio/wav;base64,${btoa(s)}`;
}
function render(dur: number, g: Gen, gain = 0.8): string {
  const n = Math.floor(dur * SR), a = new Float32Array(n); let peak = 0.001;
  for (let i = 0; i < n; i++) { a[i] = g(i / SR, i); peak = Math.max(peak, Math.abs(a[i])); }
  const f = Math.min(n, 200); for (let i = 0; i < f; i++) a[n - 1 - i] *= i / f;
  for (let i = 0; i < n; i++) a[i] = (a[i] / peak) * gain;
  return wavUri([a]);
}
const TAU = Math.PI * 2, sin = Math.sin, exp = Math.exp;
const noise = () => Math.random() * 2 - 1;
/** One-pole filtered noise with a moving cutoff (0..1). */
const hiss = (cut: (t: number) => number, high = false) => { let y = 0; return (t: number) => { const x = noise(); y += (x - y) * Math.min(1, cut(t)); return high ? x - y : y; }; };
/** Oscillator following a frequency curve. */
const osc = (f: (t: number) => number, w: 'sin' | 'saw' | 'tri' | 'sq' = 'sin') => { let p = 0; return (t: number) => { p = (p + f(t) / SR) % 1; return w === 'sin' ? sin(p * TAU) : w === 'saw' ? p * 2 - 1 : w === 'sq' ? (p < 0.5 ? 1 : -1) : Math.abs(p * 4 - 2) - 1; }; };
const env = (t: number, a: number, d: number) => (t < a ? t / a : exp(-(t - a) / d));
const bell = (f: number, d: number) => (t: number) => (sin(TAU * f * t) + 0.5 * sin(TAU * f * 2.01 * t) * exp(-t * 4) + 0.28 * sin(TAU * f * 3.9 * t) * exp(-t * 9)) * exp(-t / d);
const chord = (fs: number[], gap: number, d: number): Gen => { const b = fs.map((f) => bell(f, d)); return (t) => b.reduce((s, q, i) => s + (t > i * gap ? q(t - i * gap) : 0), 0); };

export const SFX: Record<string, () => string> = {
  step: () => { const n = hiss(() => 0.16); return render(0.1, (t) => n(t) * env(t, 0.004, 0.022), 0.35); },
  jump: () => { const n = hiss((t) => 0.1 + t * 2); return render(0.18, (t) => n(t) * env(t, 0.01, 0.05), 0.4); },
  double: () => { const n = hiss((t) => 0.2 + t); const b = bell(660, 0.12), c = bell(990, 0.15); return render(0.4, (t) => n(t) * env(t, 0.01, 0.07) + (b(t) + (t > 0.05 ? c(t - 0.05) : 0)) * 0.2, 0.45); },
  land: () => { const n = hiss(() => 0.08), o = osc((t) => 90 - t * 200); return render(0.18, (t) => n(t) * env(t, 0.002, 0.05) + o(t) * env(t, 0.002, 0.04) * 0.6, 0.5); },
  roll: () => { const n = hiss((t) => 0.06 + 0.1 * sin(t * 12)); return render(0.34, (t) => n(t) * env(t, 0.05, 0.12), 0.45); },
  dash: () => { const n = hiss((t) => 0.5 - t * 1.6); return render(0.28, (t) => n(t) * env(t, 0.008, 0.08), 0.55); },
  swing: () => { const n = hiss((t) => 0.12 + 0.5 * sin(Math.min(1, t / 0.16) * 3.14), false), h = hiss(() => 0.5, true); return render(0.2, (t) => (n(t) + h(t) * 0.25) * sin(Math.min(1, t / 0.18) * 3.14), 0.42); },
  swingHeavy: () => { const n = hiss((t) => 0.05 + 0.26 * sin(Math.min(1, t / 0.34) * 3.14)); return render(0.38, (t) => n(t) * sin(Math.min(1, t / 0.36) * 3.14), 0.65); },
  hit: () => { const n = hiss((t) => 0.6 * exp(-t * 20)), o = osc((t) => 190 * exp(-t * 14) + 50); return render(0.22, (t) => n(t) * env(t, 0.001, 0.04) + o(t) * env(t, 0.001, 0.05) * 0.8, 0.75); },
  hitHeavy: () => { const n = hiss((t) => 0.5 * exp(-t * 9)), o = osc((t) => 150 * exp(-t * 9) + 36); return render(0.42, (t) => n(t) * env(t, 0.001, 0.07) + o(t) * env(t, 0.001, 0.13), 0.9); },
  crit: () => { const n = hiss((t) => 0.8 * exp(-t * 12)), b = bell(1250, 0.12), o = osc((t) => 170 * exp(-t * 10) + 40); return render(0.42, (t) => n(t) * env(t, 0.001, 0.05) + b(t) * 0.4 + o(t) * env(t, 0.001, 0.12) * 0.8, 0.85); },
  block: () => { const b = bell(430, 0.09), n = hiss(() => 0.5); return render(0.26, (t) => b(t) + n(t) * env(t, 0.001, 0.02), 0.6); },
  parry: () => { const a = bell(1480, 0.28), b = bell(2217, 0.2), n = hiss(() => 0.5, true); return render(0.7, (t) => a(t) + b(t) * 0.7 + n(t) * env(t, 0.001, 0.02), 0.75); },
  hurt: () => { const o = osc((t) => 260 * exp(-t * 6) + 60, 'saw'), n = hiss(() => 0.25); return render(0.34, (t) => (o(t) * 0.4 + n(t)) * env(t, 0.002, 0.08), 0.7); },
  death: () => { const o = osc((t) => 220 * exp(-t * 1.6) + 30, 'tri'), n = hiss((t) => 0.2 * exp(-t * 2)); return render(1.6, (t) => o(t) * env(t, 0.01, 0.6) + n(t) * env(t, 0.02, 0.4), 0.8); },
  heal: () => render(1.1, chord([392, 494, 587, 784], 0.09, 0.4), 0.5),
  flame: () => { const n = hiss((t) => 0.35 * exp(-t * 4) + 0.03), o = osc((t) => 120 + 260 * exp(-t * 9)); return render(0.5, (t) => n(t) * env(t, 0.02, 0.15) * (0.7 + 0.3 * noise()) + o(t) * env(t, 0.005, 0.08) * 0.4, 0.75); },
  flameHit: () => { const n = hiss((t) => 0.4 * exp(-t * 7)), o = osc((t) => 130 * exp(-t * 8) + 40); return render(0.5, (t) => n(t) * env(t, 0.003, 0.13) + o(t) * env(t, 0.002, 0.12), 0.75); },
  arrow: () => { const n = hiss((t) => 0.7 - t * 2), o = osc((t) => 320 * exp(-t * 20) + 90, 'tri'); return render(0.24, (t) => n(t) * env(t, 0.002, 0.04) * 0.7 + o(t) * env(t, 0.001, 0.05), 0.55); },
  charge: () => { const o = osc((t) => 220 + t * 420), b = bell(1320, 0.2); return render(0.55, (t) => o(t) * Math.min(1, t * 3) * (t < 0.36 ? 0.3 : 0) + (t > 0.36 ? b(t - 0.36) : 0), 0.4); },
  pickup: () => render(0.6, chord([880, 1320], 0.06, 0.16), 0.4),
  glint: () => render(0.2, bell(1760 + Math.random() * 200, 0.06), 0.22),
  relic: () => render(2.4, chord([294, 440, 587, 740, 880, 1175], 0.13, 0.9), 0.65),
  ui: () => render(0.09, bell(740, 0.025), 0.25), back: () => render(0.14, bell(440, 0.04), 0.3),
  confirm: () => render(0.5, chord([587, 880], 0.05, 0.16), 0.4),
  brazier: () => { const n = hiss((t) => 0.3 * exp(-t * 1.6) + 0.05), c = chord([220, 330, 440, 660], 0.08, 0.7); return render(1.9, (t, i) => n(t) * env(t, 0.03, 0.45) * 1.4 + c(t, i) * 0.4, 0.75); },
  gate: () => { const n = hiss(() => 0.05), o = osc((t) => 44 + 8 * sin(t * 30), 'saw'); return render(1.5, (t) => (n(t) * 1.6 + o(t) * 0.25) * Math.min(1, t * 8) * (t < 1.1 ? 0.7 + 0.3 * sin(t * 46) : exp(-(t - 1.1) * 9)), 0.75); },
  wall: () => { const n = hiss((t) => 0.35 * exp(-t * 3)); return render(0.9, (t) => n(t) * (env(t, 0.002, 0.14) + (Math.random() < 0.006 ? 0.8 : 0) * exp(-t * 3)), 0.85); },
  chest: () => { const n = hiss(() => 0.08), c = chord([440, 554, 659, 880], 0.08, 0.5); return render(1.5, (t, i) => n(t) * env(t, 0.03, 0.09) + (t > 0.2 ? c(t - 0.2, i) * 0.4 : 0), 0.6); },
  chitter: () => { const o = osc((t) => 520 + 240 * sin(t * 90), 'sq'); return render(0.24, (t) => o(t) * env(t, 0.01, 0.07) * 0.5, 0.28); },
  rattle: () => { const n = hiss(() => 0.4), o = osc((t) => 130 - t * 60, 'saw'); return render(0.5, (t) => (n(t) * (sin(t * 130) > 0.6 ? 1 : 0.1) + o(t) * 0.35) * env(t, 0.03, 0.18), 0.45); },
  screech: () => { const o = osc((t) => 1300 - 900 * t + 160 * sin(t * 70), 'saw'), n = hiss(() => 0.5, true); return render(0.42, (t) => (o(t) * 0.6 + n(t) * 0.3) * env(t, 0.02, 0.13), 0.32); },
  roar: () => { const o = osc((t) => 78 + 16 * sin(t * 24) - t * 14, 'saw'), n = hiss(() => 0.12); return render(1.1, (t) => (o(t) * 0.7 + n(t) * 1.8) * Math.min(1, t * 9) * exp(-Math.max(0, t - 0.5) * 5), 0.7); },
  die: () => { const n = hiss((t) => 0.3 * exp(-t * 4) + 0.02), o = osc((t) => 210 * exp(-t * 4) + 40, 'tri'); return render(0.7, (t) => n(t) * env(t, 0.004, 0.18) + o(t) * env(t, 0.004, 0.15), 0.6); },
  slam: () => { const n = hiss((t) => 0.3 * exp(-t * 6) + 0.02), o = osc((t) => 90 * exp(-t * 5) + 28); return render(0.95, (t) => n(t) * env(t, 0.002, 0.2) + o(t) * env(t, 0.002, 0.3) * 1.3, 0.95); },
  spike: () => { const n = hiss((t) => 0.6 * exp(-t * 9)), o = osc((t) => 60 + 500 * t, 'tri'); return render(0.34, (t) => n(t) * env(t, 0.005, 0.08) + o(t) * env(t, 0.005, 0.05) * 0.5, 0.6); },
  stag: () => { const a = osc((t) => 210 + 130 * sin(Math.min(1, t / 1.1) * 3.14) + 5 * sin(t * 36), 'saw'), b = osc((t) => 106 + 64 * sin(Math.min(1, t / 1.1) * 3.14), 'saw'), n = hiss(() => 0.16); let y = 0; return render(2.1, (t) => { const x = (a(t) * 0.5 + b(t) * 0.6 + n(t)) * Math.min(1, t * 6) * exp(-Math.max(0, t - 1.1) * 2.6); y += (x - y) * 0.3; return y; }, 0.9); },
  hoof: () => { const n = hiss(() => 0.1), o = osc((t) => 110 * exp(-t * 22) + 40); return render(0.16, (t) => n(t) * env(t, 0.001, 0.03) + o(t) * env(t, 0.001, 0.04), 0.6); },
  warn: () => { const b = bell(311, 0.25), c = bell(330, 0.25); return render(0.6, (t) => b(t) + c(t) * 0.8, 0.42); },
  level: () => render(1.9, chord([392, 523, 659, 784, 1047], 0.09, 0.6), 0.6),
  shrine: () => render(3, chord([196, 294, 392, 587, 784], 0.2, 1.2), 0.65),
  bell: () => { const p = [[1, 1, 2.2], [2.02, 0.6, 1.5], [2.41, 0.45, 1.1], [3.01, 0.3, 0.8], [4.5, 0.2, 0.4], [0.5, 0.5, 2.6]]; return render(3.6, (t) => p.reduce((s, [m, a, d]) => s + sin(TAU * 146 * m * t) * a * exp(-t / d), 0) * Math.min(1, t * 400), 0.85); },
  whisper: () => { const n = hiss((t) => 0.12 + 0.1 * sin(t * 23)), h = hiss(() => 0.4, true); return render(0.6, (t) => (n(t) + h(t) * 0.25 * (sin(t * 31) > 0 ? 1 : 0.3)) * sin(Math.min(1, t / 0.58) * 3.14), 0.4); },
  victory: () => render(5, chord([147, 220, 294, 370, 440, 587, 740, 880], 0.22, 1.9), 0.75),
  defeat: () => render(3.6, chord([294, 277, 220, 147], 0.4, 1.3), 0.7),
  thunder: () => { const n = hiss((t) => 0.1 * exp(-t * 1.4) + 0.012); let r = 1; return render(3, (t, i) => { if (i % 900 === 0) r = 0.4 + Math.random(); return n(t) * r * env(t, 0.04, 0.8); }, 0.8); },
  // Footsteps, by what is underfoot.
  step_stone: () => { const n = hiss(() => 0.5), o = osc((t) => 210 - t * 900); return render(0.1, (t) => n(t) * env(t, 0.001, 0.012) + o(t) * env(t, 0.001, 0.016) * 0.5, 0.34); },
  step_wood: () => { const n = hiss(() => 0.22), o = osc((t) => 170 - t * 420), p = osc(() => 118); return render(0.16, (t) => n(t) * env(t, 0.001, 0.014) * 0.6 + (o(t) + p(t) * 0.6) * env(t, 0.001, 0.034), 0.38); },
  step_snow: () => { const n = hiss((t) => 0.5 - t * 2.4, true), c = hiss(() => 0.3); return render(0.17, (t) => (n(t) * 0.7 + c(t) * 0.6) * env(t, 0.014, 0.04) * (Math.random() < 0.5 ? 1 : 0.35), 0.36); },
  step_glass: () => { const b = bell(1500 + Math.random() * 300, 0.03), n = hiss(() => 0.5, true); return render(0.12, (t) => b(t) * 0.35 + n(t) * env(t, 0.001, 0.01), 0.24); },
  step_wet: () => { const n = hiss((t) => 0.1 + t * 1.6), o = osc((t) => 190 + t * 900); return render(0.16, (t) => n(t) * env(t, 0.008, 0.035) + o(t) * env(t, 0.004, 0.018) * 0.24, 0.4); },
  step_ash: () => { const n = hiss(() => 0.28, true), m = hiss(() => 0.1); return render(0.14, (t) => (n(t) * 0.5 + m(t)) * env(t, 0.006, 0.03), 0.34); },
  // A voice for each kind of keeper.
  v_human: () => { const a = osc((t) => 92 - t * 16 + 5 * sin(t * 31), 'saw'), b = osc((t) => 139 - t * 26, 'saw'), n = hiss((t) => 0.12 + 0.1 * sin(t * 3)); return render(1.5, (t) => (a(t) * 0.5 + b(t) * 0.25 + n(t) * 1.2) * env(t, 0.09, 0.42) * (0.8 + 0.2 * sin(t * 43)), 0.75); },
  v_beast: () => { const a = osc((t) => 150 * exp(-t * 1.1) + 60 + 16 * sin(t * 70), 'saw'), n = hiss((t) => 0.3 * exp(-t * 1.5) + 0.05); return render(1.3, (t) => (a(t) * 0.55 + n(t) * 1.1) * env(t, 0.03, 0.36) * (0.62 + 0.38 * sin(t * 170)), 0.8); },
  v_serpent: () => { const n = hiss((t) => 0.5 - t * 0.2, true), a = osc((t) => 64 + 40 * sin(Math.min(1, t) * 3.14), 'saw'); return render(1.6, (t) => (n(t) * 0.8 * (0.7 + 0.3 * sin(t * 90)) + a(t) * 0.5) * Math.min(1, t * 7) * exp(-Math.max(0, t - 0.7) * 3.4), 0.7); },
  v_wing: () => { const a = osc((t) => 520 + 420 * sin(Math.min(1, t / 0.7) * 3.14) + 34 * sin(t * 88), 'saw'), n = hiss((t) => 0.4 * exp(-t * 2), true); return render(1.3, (t) => (a(t) * 0.36 + n(t) * 0.7) * env(t, 0.05, 0.34), 0.62); },
  v_mask: () => { const f = [196, 233, 294, 349].map((q, i) => osc((t) => q * (1 + 0.012 * sin(t * (5 + i))) * (1 - t * 0.05), 'tri')), n = hiss(() => 0.06); return render(2, (t) => (f.reduce((s, o) => s + o(t), 0) * 0.26 + n(t) * 0.7) * Math.min(1, t * 4) * exp(-Math.max(0, t - 0.6) * 2.2), 0.62); },
  hush: () => { const n = hiss((t) => 0.02 + t * 0.5), b = bell(247, 0.5); return render(1.1, (t) => (t < 0.62 ? n(t) * t * 1.8 : 0) + (t > 0.62 ? b(t - 0.62) * 0.7 : 0), 0.6); },
  tick: () => { const b = bell(1900, 0.012), o = osc(() => 240); return render(0.09, (t) => b(t) + o(t) * env(t, 0.001, 0.01), 0.36); },
  flow: () => render(0.7, chord([523, 784, 1047], 0.05, 0.22), 0.3),
  toll: () => render(1.5, bell(294, 0.55), 0.6),
  ...Object.fromEntries([294, 349, 440, 523, 587, 698].map((f, i) => [`note${i}`, () => render(0.8, bell(f, 0.28), 0.42)])),
  linen: () => { const n = hiss((t) => 0.16 + 0.12 * sin(t * 30), true), m = hiss((t) => 0.2 + 0.1 * sin(t * 19)); return render(0.95, (t) => (n(t) * 0.7 + m(t) * 0.5) * Math.max(0, sin(t * 13)) * exp(-t * 0.7) * Math.min(1, t * 20), 0.32); },
  inject: () => { const c = hiss(() => 0.7, true), h = hiss((t) => 0.5 - t * 0.5, true), b = bell(2100, 0.03), o = osc((t) => 150 * exp(-t * 20) + 60); return render(0.75, (t) => (c(t) * env(t, 0.001, 0.008) + b(t) * 0.5) * 1.2 + o(t) * env(t, 0.001, 0.04) * 0.8 + (t > 0.09 ? h(t) * env(t - 0.09, 0.02, 0.16) * 0.45 + (t < 0.115 ? c(t) * 0.7 : 0) : 0), 0.7); },
  heart: () => { const o = osc((t) => (t < 0.2 ? 62 * exp(-t * 7) + 34 : 54 * exp(-(t - 0.2) * 7) + 32)); return render(0.5, (t) => o(t) * (env(t, 0.008, 0.05) + (t > 0.2 ? env(t - 0.2, 0.008, 0.06) * 0.75 : 0)), 0.9); },
  breath: () => { const n = hiss((t) => 0.1 + 0.07 * sin(t * 3.4)), m = hiss(() => 0.3, true); return render(1.5, (t) => (n(t) * 1.6 + m(t) * 0.12) * (t < 0.6 ? sin((t / 0.6) * 3.14) * 0.7 : t > 0.74 ? sin(((t - 0.74) / 0.76) * 3.14) : 0), 0.5); },
  surge: () => { const a = osc((t) => 70 + 150 * Math.min(1, t * 1.6)), b = osc((t) => 141 + 302 * Math.min(1, t * 1.6), 'tri'), n = hiss((t) => 0.03 + 0.24 * Math.min(1, t * 1.8)); return render(1.7, (t) => (a(t) + b(t) * 0.3 + n(t) * 0.9) * Math.min(1, t * 5) * (t < 0.62 ? 0.35 + t : exp(-(t - 0.62) * 3.4)), 0.75); },
  splash: () => { const n = hiss((t) => 0.3 * exp(-t * 5) + 0.05); return render(0.5, (t) => n(t) * env(t, 0.01, 0.13), 0.45); },
};

/** Seamless ambience beds. */
export const AMBIENCE: Record<string, () => string> = {
  forest: () => loop(9, () => { const w = hiss(() => 0.02), h = hiss(() => 0.35, true); return (t) => w(t) * (2.4 + sin(TAU * t / 9) + sin(TAU * t / 4.5) * 0.7) + h(t) * 0.012 + (sin(TAU * t * 2.1) > 0.6 ? sin(TAU * 4100 * t) * (sin(TAU * t * 31) > 0 ? 0.012 : 0) : 0); }, 0.3),
  rain: () => loop(8, () => { const w = hiss(() => 0.03), h = hiss(() => 0.3, true); return (t) => w(t) * (2 + sin(TAU * t / 8)) + h(t) * (0.24 + Math.random() * 0.1); }, 0.36),
  wind: () => loop(10, () => { const w = hiss(() => 0.018), h = hiss(() => 0.05); return (t) => w(t) * (2 + 1.4 * sin(TAU * t / 10) + 0.8 * sin(TAU * t / 3.33)) + h(t) * 0.3 * Math.max(0, sin(TAU * t / 5)) + sin(TAU * (196 + 5 * sin(TAU * t / 5)) * t) * 0.006; }, 0.32),
  cave: () => loop(11, () => { const w = hiss(() => 0.01), drops = [1.2, 3.9, 4.6, 7.7, 9.4].map((s, i) => ({ s, b: bell(900 + i * 260, 0.07) })); return (t) => w(t) * 3 + sin(TAU * 55 * t) * 0.05 * (1 + sin(TAU * t / 11)) + drops.reduce((a, d) => a + (t > d.s ? d.b(t - d.s) * 0.12 + (t > d.s + 0.23 ? d.b(t - d.s - 0.23) * 0.05 : 0) : 0), 0); }, 0.34),
};
function loop(dur: number, mk: () => (t: number) => number, gain: number): string {
  const n = Math.floor(dur * SR), f = Math.floor(0.8 * SR), g = mk(), a = new Float32Array(n + f);
  for (let i = 0; i < n + f; i++) a[i] = g(i / SR);
  const o = a.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f; o[i] = a[i] * k + a[n + i] * (1 - k); }
  let p = 0.001; for (const x of o) p = Math.max(p, Math.abs(x)); for (let i = 0; i < n; i++) o[i] = (o[i] / p) * gain;
  return wavUri([o]);
}
