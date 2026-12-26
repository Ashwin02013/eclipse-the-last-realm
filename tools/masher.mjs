// The laziest way to fight: stand under the keeper and press attack, never dodge, never block, never drink. It must not work.
// Also measures how much each keeper moves, and how long it is left lying. node tools/masher.mjs [from] [to] [tries] [weapon]
import { open } from './harness.mjs';
const [from = 0, to = 24, tries = 2, weapon = ''] = process.argv.slice(2), h = await open(), { page, sim, errors } = h; let bad = 0;
for (let i = +from; i <= +to; i++) { const out = []; let name = '', worst = 0, wins = 0;
  for (let n = 0; n < +tries; n++) {
    await page.evaluate((i) => { const E = window.eclipse; E.ui.closeAll(); E.ui.skip(); E.play().manual = false; E.trialAt('normal', i); }, i); await page.waitForTimeout(800); await page.evaluate((w) => { const g = window.eclipse.play(); g.manual = true; if (w) window.eclipse.run.data.equipped.weapon = w; window.eclipse.run.data.temper = {}; g.__m = { t: 0, stun: 0, dist: 0, still: 0, most: 0, x: null, ax: 0, ay: 0 }; }, weapon);
    for (let k = 0; k < 14; k++) if ((await sim(1, 'v.held.clear(); v.x = 1; if (g.bossState === "fight" && g.boss?.awake !== false && g.boss.hurtRects().length) return "stop"')) === 'stop') break;
    for (let k = 0; k < 9; k++) if ((await sim(20, `const s = g.boss, m = g.__m; if (!g.player.alive || !s.alive) return 'stop'; m.t += 1 / 120; const q = s.hurtRects(), r = q[0], bx = r ? r.x + r.w / 2 : s.body.x, by = r ? r.y + r.h / 2 : s.body.y; const down = ['stunned'].includes(s.st); if (down) m.stun += 1 / 120; if (m.x !== null) m.dist += Math.min(60, Math.hypot(bx - m.x, by - m.y)); m.x = bx; m.y = by; if (Math.hypot(bx - m.ax, by - m.ay) > 70) { m.ax = bx; m.ay = by; m.still = 0; } else if (!down) m.still += 1 / 120; m.most = Math.max(m.most, m.still);
      v.held.clear(); g.player.frozen = false; const dx = bx - b.x; v.x = Math.abs(dx) > 22 ? Math.sign(dx) : 0; if (Math.abs(dx) > 4) p.motor.facing = Math.sign(dx); if (Math.abs(dx) < 150 && Math.floor(m.t * 120) % 24 === 0) E.input.press('attack');`)) === 'stop') break;
    const c = await page.evaluate(() => { const g = window.eclipse.play(), s = g.boss, m = g.__m; return { win: !s.alive, left: Math.round((100 * s.hp) / s.maxHp), t: m.t, stun: m.stun / m.t, v: m.dist / m.t, most: m.most, name: s.env?.id ?? g.room.id }; }); name = c.name; if (c.win) wins++; worst = Math.max(worst, c.most); out.push(`${c.win ? 'WON ' : `lost@${c.left}%`} ${c.t.toFixed(0)}s down ${(c.stun * 100).toFixed(0)}% moves ${c.v.toFixed(0)}/s still ${c.most.toFixed(1)}s`);
  }
  if (wins) bad++; console.log(String(i).padStart(2), name.padEnd(11), wins ? '<<' : '  ', out.join(' | '));
}
console.log(`${bad} keepers can be beaten by mashing`, errors.filter((e) => !/GPU stall/.test(e)).slice(0, 2)); await h.browser.close();
