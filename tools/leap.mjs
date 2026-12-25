// A thumb on glass: nothing but quick taps, from the bottom of the Burrow back to the shrine. And the advice for someone who keeps jumping under a ledge.
import { open } from './harness.mjs';
const h = await open(), { page, sim, errors, go } = h; let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? ' ok ' : 'FAIL', n, x); };
const S = 'd.trial = null; d.abilities.flame = true; d.abilities.double = true; Object.assign(d.flags, { brazier_glade: true, gate_glade: true, brute_burrow: true });';
const PEACE = "g.foes.forEach((f) => { if (f.alive && f.body) f.body.x = 66 * 48; }); E.run.data.hp = E.run.maxHp; g.player.invuln = 1;";
await page.evaluate(() => { window.eclipse.ui.closeAll(); window.eclipse.ui.hooks.newGame(1, 'normal', []); }); await page.waitForTimeout(1500); await page.evaluate(() => { window.eclipse.ui.skip(); window.eclipse.ui.closeAll(); });
await go('burrow', 51.5, 37, {}, S); await sim(0.5);
// Straight up on taps alone from the exact spot in the player's picture.
const way = [[51.5, 34], [54.5, 32], [51.5, 29], [48, 27], [41, 27]];
for (const [x, y] of way) { const r = await sim(5, `${PEACE} v.held.clear(); const tx = ${x} * 48, ty = ${y} * 48; v.x = Math.abs(tx - b.x) > 10 && !(b.grounded && b.y > ty + 4 && Math.abs(tx - b.x) < 150 && 0) ? Math.sign(tx - b.x) * (Math.abs(tx - b.x) < 40 ? 0.45 : 1) : 0; if (b.grounded && Math.abs(b.y - ty) < 4 && Math.abs(tx - b.x) < 40) return 'stop'; const k = g.__tap ?? -1; if (b.grounded && b.y > ty + 4 && t > 0.1 && k < t - 0.35) { g.__tap = t; E.input.press('jump'); } else if (!b.grounded && !p.motor.usedDouble && b.vy > -140 && b.y > ty - 30 && k < t - 0.12) { g.__tap = t; E.input.press('jump'); } if (t - (g.__tap ?? -9) < 0.09) v.held.add('jump');`); await page.evaluate(() => { window.eclipse.play().__tap = undefined; }); const p = await page.evaluate(() => { const b = window.eclipse.play().player.body; return [(b.x / 48).toFixed(1), (b.y / 48).toFixed(1)]; }); ok(`by taps to ${x}, ${y}`, r === 'stop', p); }
// Someone who jumps once at a time and gets nowhere
await go('burrow', 55, 37, {}, S); await page.evaluate(() => { const g = window.eclipse.play(), G = g.grid; void G; g.guide.quiet?.clear(); });
await sim(9, `${PEACE} v.held.clear(); v.x = 0; if (b.grounded && Math.floor(t * 120) % 150 === 20) E.input.press('jump'); if (g.guide.tip) return 'stop';`); const tip = await page.evaluate(() => { const g = window.eclipse.play(), t = g.guide.tip; return t && [t.id, ...t.make().lines]; }); ok('the hint explains the second leap', tip?.[0] === 'leap', JSON.stringify(tip));
const er = errors.filter((e) => !/GPU stall/.test(e)); ok('no errors', !er.length, er[0] ?? ''); console.log(bad ? `${bad} failed` : 'All passed.'); await h.browser.close();
