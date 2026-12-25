// Every signature move, in all three phases: does it run, can it be answered, does it clean up? node tools/signatures.mjs [from] [to]
import { open } from './harness.mjs';
import { ANSWER, HELP } from './answers.mjs';
const [from = 0, to = 19] = process.argv.slice(2), h = await open(), { page, sim, errors } = h; let bad = 0; const GL = (e) => !/GPU stall/.test(e);
for (let i = +from; i <= +to; i++) { const line = []; let id = '', name = '';
  for (const phase of [1, 2, 3]) for (const play of ['still', 'answer']) {
    const e0 = errors.filter(GL).length; await page.evaluate((i) => { const E = window.eclipse; E.ui.closeAll(); E.ui.skip(); E.play().manual = false; E.trialAt('normal', i); }, i + 5); await page.waitForTimeout(700);
    await page.evaluate(() => { const g = window.eclipse.play(); g.manual = true; g.__way = undefined; }); for (let k = 0; k < 14; k++) if ((await sim(1, 'v.x = 1; v.held.clear(); if (g.bossState === "fight" && g.boss?.awake) return "stop"')) === 'stop') break;
    await page.evaluate(() => { const g = window.eclipse.play(); window.eclipse.ui.closeAll(); g.player.frozen = false; });
    id = await page.evaluate((phase) => { const g = window.eclipse.play(), s = g.boss, E = window.eclipse; if (!s) return null; s.phase = phase; s.hp = s.maxHp * [0.95, 0.6, 0.3][phase - 1]; g.shots.clear(); s.start('sig'); s.stT = 0; g.__c = { foes: g.foes.length, grid: 0, hits: 0, lost: 0, hp: 0 }; E.run.data.hp = g.__hp = E.run.maxHp; const G = g.grid; g.__snap = []; for (let y = 8; y < 18; y++) for (let x = 0; x < 38; x++) g.__snap.push(G.at(x, y)); g.player.body.x = (s.arena.l + s.arena.r) / 2 + 60; g.__n = 0; g.player.act = null; return s.env.id; }, phase); if (!id) { console.log(i, 'no boss'); bad++; break; }
    const end = await sim(24, `const s = g.boss, q = s.sig?.see(), l = s.arena.l, r = s.arena.r, F = s.floor, mid = (l + r) / 2; g.__n++; const k = g.__n; v.x = 0; v.held.clear(); const d = E.run.data; if (d.hp < g.__hp - 0.5) { g.__c.hits++; g.__c.lost += g.__hp - d.hp; } g.__hp = d.hp = E.run.maxHp; if (!(s.mv === 'sig' && (s.st === 'warn' || s.st === 'do'))) { g.__c.t = k / 120; g.__c.st = s.st; g.__c.wait = s.wait ?? 0; return 'stop'; }
      ${HELP}
      if (${play === 'answer'} && q) { ${ANSWER[id]} }`);
    const c = await page.evaluate(() => { const g = window.eclipse.play(), s = g.boss, G = g.grid; const now = []; for (let y = 8; y < 18; y++) for (let x = 0; x < 38; x++) now.push(G.at(x, y)); return { ...g.__c, hits: g.__c.hits, clean: !s.sig && !s.hid && now.every((v, i) => v === g.__snap[i]) && g.foes.filter((f) => f.alive && f.constructor === s.constructor).length === 1 && g.foes.filter((f) => f.alive).length <= g.__c.foes, x: s.x > s.arena.l && s.x < s.arena.r, name: s.env.boss.name }; }); name = c.name;
    const er = errors.filter(GL).slice(e0), ok = end === 'stop' && c.clean && c.x && !er.length && (play === 'still' || c.hits <= (phase > 1 ? 2 : 1)); if (!ok) bad++;
    line.push(`${play === 'still' ? 'P' + phase + ' still' : 'answer'} ${c.hits}h/${Math.round(c.lost)} ${c.t?.toFixed(1)}s ${c.st}${ok ? '' : ' <<' + (end !== 'stop' ? 'NEVER ENDS ' : '') + (c.clean ? '' : 'DIRTY ') + (c.x ? '' : 'OUT ') + (er[0]?.slice(0, 160) ?? '')}`);
  }
  console.log(String(i).padStart(2), `${id}`.padEnd(11), line.join(' | '));
}
console.log(bad ? `${bad} problem(s)` : 'All signatures run, can be answered, and clean up.'); await h.browser.close();
