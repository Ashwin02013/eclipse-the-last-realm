// Films each skill in the real game, first without it and then with it, for the skills screen.
// Run after changing how fighting or the hero looks: npm run build && node tools/film.mjs [id,id], then build again
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { open } from './harness.mjs';
const W = 528, H = 296, FPS = 15, OUT = new URL('../public/skills/', import.meta.url).pathname, TMP = '/tmp/film/'; mkdirSync(OUT, { recursive: true });
const h = await open(), { page } = h, wait = (ms) => page.waitForTimeout(ms), only = process.argv[2]?.split(',');
await page.evaluate(() => { eclipse.ui.settings.numbers = true; eclipse.ui.settings.shake = true; eclipse.ui.closeAll(); eclipse.ui.hooks.newGame(1, 'normal', []); }); await wait(1300);
await page.evaluate(() => { eclipse.ui.skip(); eclipse.run.data.abilities.flame = true; eclipse.enter({ room: 'glade', x: 11 * 48, y: 22 * 48 }); }); await wait(1800);

/** Every clip: `foes` [kind, distance, hp, facing], `each` runs 120 times a second, `meter` is drawn over the picture. s = side (0 without, 1 with). */
const strikes = (gap, n) => `if (S.n < ${n} && t > 0.25 + S.n * ${gap}) { S.n++; press('attack'); }`, swing = `if (!p.act && S.busy) S.busy = 0;`;
const CLIPS = {
  edge: { sec: 1.9, foes: [['hollow', 66, 220]], each: strikes(0.36, 3), meter: { text: 'Damage {dealt}' } },
  follow: { sec: 2.1, foes: [['hollow', 66, 220]], each: strikes(0.3, 3), meter: { text: 'Last hit {last}' } },
  breath: { sec: 1.6, foes: [['hollow', 74, 260]], each: `if (!S.n) { S.n = 1; press('attack'); hold('attack'); } if (p.act?.k === 'charge') { S.c = Math.min(1, p.act.t / (S.full * (s ? 0.65 : 1))); S.time = p.act.t.toFixed(2); if (p.act.rang) { v.held.clear(); } } else if (S.c) S.c = p.act ? 1 : 0;`, meter: { bar: 'Charge', num: 'S.time + " s"', of: 'S.c', color: '#ffb050' } },
  sunder: { sec: 2, view: 560, foes: [['hollow', 74, 200], ['thornling', 230, 200], ['hollow', 330, 200]], each: `if (!S.n) { S.n = 1; press('attack'); hold('attack'); } if (p.act?.k === 'charge' && p.act.rang) v.held.clear();` },
  eye: { sec: 2, weapon: 'twins', foes: [['hollow', 60, 900]], crits: [[6], [3, 8]], each: `if (S.hits < 9) press('attack');`, meter: { text: 'Critical {crits} of {hits}' } },
  ghost: { sec: 2, foes: [['hollow', 86, 220]], each: `if (!S.n) { S.n = 1; f[0].go('windup'); } if (S.n === 1 && f[0].st === 'slash') { S.n = 2; v.x = 1; press('dodge'); f[0].body.vx = 0; } if (S.n === 2 && f[0].st !== 'slash') f[0].think = () => { f[0].body.vx *= 0.8; }; if (S.n === 2 && p.motor.dodge === 'none' && t > 0.8) { S.n = 3; v.x = 0; p.motor.facing = Math.sign(f[0].body.x - b.x) || 1; press('attack'); }`, brain: true, meter: { text: 'Hit {last}' } },
  back: { sec: 1.8, foes: [['hollow', 62, 220, 1]], each: strikes(0.62, 2), meter: { text: 'Damage {dealt}' } },
  slip: { sec: 1.8, view: 520, foes: [['hollow', 86, 220], ['hollow', 330, 220]], each: `if (!S.n) { S.n = 1; f[0].go('windup'); } if (S.n === 1 && f[0].st === 'slash') { S.n = 2; v.x = 1; press('dodge'); } if (S.n === 2 && t > 0.85) { v.x = 0; }`, brain: true, meter: { text: 'E.play().slowT > 0 ? "Foes slowed" : "Foes at full speed"', js: true } },
  kindle: { sec: 2.6, view: 520, foes: [['hollow', 340, 900]], each: `if (p.act?.k !== 'cast' && t > 0.2 && t > S.next && eclipse.run.data.energy >= eclipse.run.flameCost) { S.next = t + 0.42; press('ability'); S.casts++; }`, meter: { bar: 'Energy', of: 'E.run.data.energy / 60', color: '#6fb8e8', text: '{casts} flames' } },
  wild: { sec: 4.1, foes: [['hollow', 150, 90]], each: `if (!S.n && t > 0.15) { S.n = 1; press('ability'); }`, meter: { text: 'Damage {dealt}' } },
  twin: { sec: 1.7, view: 480, foes: [['hollow', 260, 160]], each: `if (!S.n && t > 0.2) { S.n = 1; press('ability'); }`, meter: { text: 'Damage {dealt}' } },
  burst: { sec: 2.4, view: 480, foes: [['thornling', 130, 19], ['hollow', 205, 120], ['hollow', 245, 120]], each: `if (!S.n && t > 0.2) { S.n = 1; press('ability'); }`, meter: { text: 'Damage {dealt}' } },
  skin: { sec: 2.1, foes: [['hollow', 66, 220]], blows: 30, each: `if (S.n < 2 && t > 0.15 + S.n * 0.95) { S.n++; f[0].body.x = b.x + 66; f[0].facing = -1; f[0].go('windup'); f[0].stT = 0.2; } if (p.act?.k !== 'hurt') { b.x += (S.x - b.x) * 0.06; p.motor.facing = 1; }`, brain: true, meter: { bar: 'Health', of: 'E.run.data.hp / 125', max: 'E.run.maxHp / 125', color: '#e8603c', num: 'Math.max(0, Math.round(E.run.data.hp)) + " of " + E.run.maxHp' } },
  patient: { sec: 2.9, foes: [['hollow', 66, 220]], blows: 20, each: `hold('guard'); if (S.n < 3 && t > 0.15 + S.n * 0.95) { S.n++; f[0].body.x = b.x + 66; f[0].facing = -1; f[0].go('windup'); f[0].stT = 0.2; } b.x += (S.x - b.x) * 0.06; if (p.act?.k === 'guard') p.act.t = Math.max(p.act.t, 1);`, brain: true, meter: { bar: 'Energy', of: 'E.run.data.energy / 60', color: '#6fb8e8' } },
  deep: { sec: 1.9, foes: [], start: 'E.run.data.hp = 15;', each: `if (!S.n && t > 0.3) { S.n = 1; press('heal'); }`, meter: { bar: 'Health', of: 'E.run.data.hp / E.run.maxHp', color: '#e8603c', num: 'Math.round(E.run.data.hp) + " of " + E.run.maxHp' } },
  last: { sec: 2.1, foes: [['hollow', 66, 220]], blows: 40, start: 'E.run.data.hp = 12;', each: `if (!S.n && t > 0.25) { S.n = 1; f[0].go('windup'); f[0].stT = 0.1; } if (S.n && f[0].st !== 'windup' && f[0].st !== 'slash') f[0].st = 'recover', f[0].stT = 0;`, brain: true, meter: { bar: 'Health', of: 'E.run.data.hp / E.run.maxHp', color: '#e8603c', num: 'Math.max(0, Math.round(E.run.data.hp)) + " of " + E.run.maxHp' } },
};

await page.evaluate(() => {
  const E = eclipse, g = E.play(), G = E.game; g.manual = true; G.loop.sleep(); const cv = document.createElement('canvas'), real = Math.random; let clock = performance.now(); const day = Date.now() - clock; Date.now = () => Math.round(day + clock); // effects follow the film's clock, not the wall's
 
  g.asWorld.onPlayerDeath = () => {}; g.dropGlints = () => {}; g.asWorld.dropGlints = () => {}; g.prompts = () => {}; g.air.update = () => {}; const bu = g.back.update.bind(g.back); g.back.update = (_r, ...a) => bu(0, ...a); for (const q of g.props) for (const o of Object.values(q)) o?.setVisible?.(false); for (const o of g.children.list) if (o.type === 'ParticleEmitter' && !Object.values(g.fx).includes(o)) o.setVisible(false); g.explore = () => {};
  /** Plays one side of a clip and returns its frames. */
  for (const o of g.children.list) if (/lore|stele|stone/.test(o.texture?.key ?? '')) { o.setAlpha(0); o.setAlpha = () => o; }
  window.film = (id, C, s, W, H, FPS) => {
    const p = g.player, b = p.body, v = (E.input.virtual ??= { held: new Set(), x: 0, y: 0 }), d = E.run.data, X = 11 * 48, Y = 22 * 48; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); Math.random = rnd;
    v.x = v.y = 0; v.held.clear(); g.input2.clear?.(); g.shots.live.forEach((q) => (q.life = 0)); for (const f of g.foes) f.destroy(); g.foes = []; g.timers = []; g.slowT = 0; g.fx.shakeAmt = 0;
    d.level = 1; d.xp = 0; d.skills = s ? [id] : []; d.items = ['sword', 'twins']; d.equipped.weapon = C.weapon ?? 'sword'; d.energy = 60; d.flasks = 3; d.hp = E.run.maxHp; p.refreshWeapon(); Object.assign(p, { frozen: false, act: null, invuln: 0, combo: 0, comboT: 0, frenzy: 0, riposte: 0, ghost: 0, flashT: 0, attackBuf: 0, slamming: false }); p.spent.clear(); p.resetRevive(); p.motor.dodge = 'none'; p.motor.dodgeCd = 0; p.place(X, Y - 1, 1); p.scarf.reset(X, Y - 60);
    const S = { n: 0, c: 0, x: X, next: 0, dealt: 0, last: 0, hits: 0, crits: 0, casts: 0, time: '0.00', full: p.wd.chargeTime }, step = p.stepAct;
    const per = 120 / FPS, N = Math.round(C.sec * FPS), frame = (dt) => { g.cam.x = X - 640 + 60; g.draw(dt, dt); clock += dt * 1000; G.step(clock, dt * 1000); }; for (let i = 0; i < 20; i++) { g.tick(1 / 120); frame(0.1); } d.energy = 60; p.place(X, Y - 1, 1);
    const f = C.foes.map(([kind, dx, hp, face = -1]) => { const q = E.duel(kind, g.asWorld, X + dx, Y - (kind === 'gloomwing' ? 90 : 2)); q.maxHp = q.hp = hp; q.facing = face; q.aware = 4; q.guards = () => false; q.armour = 1; if (!C.brain) { q.think = () => { if (q.gravity) q.body.vx *= 0.8; }; q.onTouched = () => {}; q.onStagger = () => {}; } const dmg = q.damage.bind(q); q.damage = (n, crit, col) => { S.dealt += Math.round(n); S.last = Math.round(n); S.hits++; if (crit) S.crits++; dmg(n, crit, col); }; if (C.blows) q.def = { ...q.def, damage: C.blows }; q.trait = null; return q; }); g.foes = f;
    // Only the chance in a blow is fixed, so both sides roll the same and nothing but the skill differs.
    const scan = Object.getPrototypeOf(p).hitScan; p.hitScan = function (a) { const nth = S.hits; let n = 0; const crit = C.crits?.[s].includes(nth + 1); Math.random = () => (n++ === 0 ? (crit ? 0.01 : 0.5) : n === 2 ? 0.5 : rnd()); scan.call(this, a); Math.random = rnd; };
    if (C.start) new Function('E', C.start)(E); const each = new Function('t', 's', 'S', 'g', 'v', 'E', 'p', 'b', 'f', 'press', 'hold', C.each), press = (a) => g.input2.press(a), hold = (a) => v.held.add(a);
    const val = (src) => new Function('S', 'E', 's', 'return ' + src)(S, E, s), view = C.view ?? 420, vh = (view * H) / W; cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true }), out = [];
    const snap = (t) => { const cam = g.cameras.main, src = G.canvas, k = src.width / 1280, left = X - view * (view > 440 ? 0.2 : 0.36), top = Y - vh * 0.8; x.imageSmoothingQuality = 'high'; x.drawImage(src, (left - cam.scrollX) * k, (top - cam.scrollY) * k, view * k, vh * k, 0, 0, W, H);
      // Blocks that barely changed keep their last picture, which makes the files far smaller.
      const now = x.getImageData(0, 0, W, H), a = now.data, o = S.old; if (o) for (let by = 0; by < H; by += 8) for (let bx = 0; bx < W; bx += 8) { let big = 0; for (let y = by; y < Math.min(H, by + 8); y++) for (let q = (y * W + bx) * 4, e = q + 32; q < e; q += 4) { const m = Math.abs(a[q] - o[q]) + Math.abs(a[q + 1] - o[q + 1]) + Math.abs(a[q + 2] - o[q + 2]); if (m > big) big = m; } if (big < 15) for (let y = by; y < Math.min(H, by + 8); y++) { const q = (y * W + bx) * 4; a.set(o.subarray(q, q + 32), q); } } S.old = a.slice(); x.putImageData(now, 0, 0);
      x.textBaseline = 'middle'; x.font = "600 27px 'Alegreya Sans'"; const tag = s ? 'With it' : 'Without', tw = x.measureText(tag).width; x.fillStyle = s ? C.color : 'rgba(6,10,18,.82)'; x.fillRect(12, 12, tw + 26, 38); x.fillStyle = s ? '#0a0d14' : '#d8d2c4'; x.textAlign = 'left'; x.fillText(tag, 25, 32);
      const M = C.meter; if (M) { x.textAlign = 'right';  const text = M.num ? val(M.num) : M.js ? val(M.text) : M.text?.replace(/\{(\w+)\}/g, (_, q) => S[q]) ?? M.bar, full = M.num ? `${M.bar} ${text}` : text, fw = Math.max(M.bar ? 214 : 0, x.measureText(full).width); x.fillStyle = 'rgba(6,10,18,.82)'; x.fillRect(W - 12 - fw - 24, 12, fw + 24, M.bar ? 62 : 38); x.fillStyle = '#f4ecd8'; x.fillText(full, W - 24, 32); if (M.bar) { const w = 210, m = M.max ? val(M.max) : 1; x.fillStyle = '#26303f'; x.fillRect(W - 24 - w, 54, w * m, 12); x.fillStyle = M.color; x.fillRect(W - 24 - w, 54, w * Math.max(0, Math.min(1, val(M.of))), 12); } }
      out.push(cv.toDataURL('image/png')); };
    for (let i = 0; i < 4; i++) frame(1 / FPS);
    for (let i = 0; i < N; i++) { for (let k = 0; k < per; k++) { each((i * per + k) / 120, s, S, g, v, E, p, b, f, press, hold); if (p.act?.k === 'cast' && !p.act.done) Math.random = () => 0.5; g.tick(1 / 120); Math.random = rnd; } frame(1 / FPS); snap(i / FPS); }
    delete p.hitScan; Math.random = real; delete S.old; return { out, S, hp: d.hp, energy: d.energy };
  };
});
const { PATHS, SKILLS } = await (async () => { const src = (await import('node:fs')).readFileSync(new URL('../src/data/skills.ts', import.meta.url), 'utf8'); return { PATHS: Object.fromEntries([...src.matchAll(/\['(\w+)', '\w+', '(#\w+)'\]/g)].map((m) => [m[1], m[2]])), SKILLS: [...src.matchAll(/s\('(\w+)', '(\w+)'/g)].map((m) => [m[1], m[2]]) }; })();
for (const [id, path] of SKILLS) {
  if (only && !only.includes(id)) continue; const C = { ...CLIPS[id], color: PATHS[path] }, dir = `${TMP}${id}/`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); let n = 0;
  for (const s of [0, 1]) { const r = await page.evaluate((a) => window.film(...a), [id, C, s, W, H, FPS]); for (const u of r.out) writeFileSync(`${dir}${String(n++).padStart(3, '0')}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log(id, s ? 'with   ' : 'without', JSON.stringify(r.S), 'hp', Math.round(r.hp), 'energy', Math.round(r.energy)); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}%03d.png`, '-c:v', 'libwebp_anim', '-quality', '70', '-compression_level', '5', '-loop', '0', `${OUT}${id}.webp`]);
}
console.log(h.errors.filter((e) => !/GPU|404|Failed/.test(e)).slice(0, 3)); await h.browser.close();
