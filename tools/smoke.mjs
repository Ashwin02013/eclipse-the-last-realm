// Enters every room in the built game, runs it for two seconds and reports any error.
import { open } from './harness.mjs';
const only = process.argv[2] && new RegExp(process.argv[2]), { browser, page, errors, sim, draw, shot } = await open(); console.log('started, errors:', errors.length);
const rooms = await page.evaluate(() => { const E = window.eclipse; E.ui.closeAll(); E.ui.hooks.newGame(1, 'normal', []); return E.rooms(); });
await page.waitForTimeout(1500); await page.evaluate(() => { const d = window.eclipse.run.data; for (const k in d.abilities) d.abilities[k] = true; d.baseHp = 99999; d.hp = 99999; });
let bad = 0;
for (const r of rooms.filter((x) => !only || only.test(x))) {
  const n = errors.length;
  await page.evaluate((r) => { const E = window.eclipse; for (let i = 0; i < 40 && E.ui.blocking; i++) { E.ui.skip(); } E.play().manual = false; E.enter({ room: r, exit: E.firstExit(r) }); }, r); await page.waitForTimeout(700);
  await page.evaluate(() => { const E = window.eclipse; E.play().manual = true; E.ui.skip(); });
  await sim(2, 'v.x = t < 0.8 ? (b.x < g.room.w * 24 ? 1 : -1) : 0;'); await draw(); if (process.argv[3]) await shot(r);
  const at = await page.evaluate(() => { const g = window.eclipse.play(), b = g.player.body; return { room: window.eclipse.run.data.room, foes: g.foes.length, x: Math.round(b.x / 48), y: Math.round(b.y / 48), nan: !Number.isFinite(b.x + b.y) }; });
  if (errors.length > n || at.room !== r || at.nan) { bad++; console.log('PROBLEM', r, JSON.stringify(at), [...new Set(errors.slice(n))].slice(0, 2).join(' | ').slice(0, 500)); }
}
console.log(rooms.length, 'rooms,', bad, 'with problems'); await browser.close();
