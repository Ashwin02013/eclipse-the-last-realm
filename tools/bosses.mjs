// A scripted player fights each keeper with Trial equipment. Usage: node tools/bosses.mjs [from] [to] [tries] [mode] [immortal]
import { open } from './harness.mjs';
import { ANSWER, HELP } from './answers.mjs';
const [from = 0, to = 24, tries = 1, mode = 'normal', god = ''] = process.argv.slice(2), h = await open(), { page, sim, errors } = h, CASES = Object.entries(ANSWER).map(([id, f]) => `case '${id}': { ${f} } break;`).join(' '), GL = (e) => !/GPU stall/.test(e);
for (let i = +from; i <= +to; i++) { const out = [], moves = {}; let name = '';
  for (let n = 0; n < +tries; n++) {
    const e0 = errors.filter(GL).length;
    await page.evaluate(([i, mode]) => { const E = window.eclipse; E.ui.closeAll(); E.ui.skip(); E.play().manual = false; E.trialAt(mode, i); }, [i, mode]); await page.waitForTimeout(900);
    await page.evaluate(() => { const g = window.eclipse.play(); g.manual = true; g.__m = {}; g.__hits = 0; g.__t = 0; });
    let sec = 0;
    for (let k = 0; k < 40; k++) {
      const r = await sim(15, `
        const s = g.boss; if (!g.player.alive) return 'stop'; if (!s) { v.x = 1; return; } if (!s.alive) { v.x = 0; v.held.clear(); g.__dead = (g.__dead ?? 0) + 1; return g.__dead > 60 ? 'stop' : undefined; }
        v.held.clear(); if (g.player.frozen) return; g.__t += 1/120; const d = E.run.data; const hp = d.hp; if (g.__last && hp < g.__last - 1) { g.__hits++; const q = "HIT " + s.st + (s.mv ? ":" + s.mv : "") + "@" + s.stT.toFixed(1); g.__m[q] = (g.__m[q] ?? 0) + 1; } if (${!!god}) d.hp = E.run.maxHp; g.__last = d.hp; d.energy = Math.max(d.energy, 20);
        const k = Math.floor(g.time2 * 120), dx = s.body.x - b.x, ad = Math.abs(dx), dir = Math.sign(dx) || 1, st = s.st, key = s.mv ? st + ':' + s.mv : st; if (g.__k !== key) { g.__k = key; if (st === 'do' || !s.mv) g.__m[s.mv || st] = (g.__m[s.mv || st] ?? 0) + 1; g.__r = false; }
        if (s.mv === 'sig' && (st === 'warn' || st === 'do')) { const q = s.sig?.see(), l = s.arena.l, r = s.arena.r, F = s.floor, mid = (l + r) / 2, p = g.player; v.x = 0; if (!q) return; ${HELP} switch (s.env.id) { ${CASES} } return; } g.__way = undefined;
        const W = { cut: .46, lunge: .6 }, titan = !!s.mv || !!s.fig, near = ad < 300, up = { bashUp: 1, sweepUp: 1, cutUp: 1, raise: 0 }[st]; let parry = false;
        if (titan && st === 'warn' && W[s.mv] && near && s.stT > W[s.mv] / s.speed - 0.1) parry = true; if (titan && st === 'do' && W[s.mv] && near && s.stT < 0.16) parry = true; if (up && near && s.stT > (st === 'cutUp' ? 0.4 / s.speed - 0.07 : 0.3)) parry = true;
        if (st === 'cut' && s.stT < 0.16 && near) parry = true; const bell = g.bossState === 'fight' && s.b?.weak === 'bells' && g.foes.find((f) => f.cool !== undefined && f.cool <= 0 && Math.abs(f.body.x - s.body.x) < 380); if (bell) { const q = bell.body.x - b.x; v.x = Math.abs(q) > 50 ? Math.sign(q) : 0; if (Math.abs(q) < 90 && k % 40 === 0) g.input2.press('jump'); if (Math.abs(q) < 90) v.held.add('jump'); if (Math.abs(q) < 90 && k % 12 === 6) g.input2.press('attack'); return; }
        if (parry) { v.x = 0; g.player.motor.facing = dir; v.held.add('guard'); return; }
        const wait = g.bossState === 'fight' && s.b?.weak === 'back' && (st === 'idle' || st === 'settle') && dir === -s.facing;
        const reach = 95 + (s.fig ? s.fig.size.w * 0.42 : s.body.w * 0.5); v.x = ad > reach ? dir : ad < reach * 0.5 ? -dir * 0.6 : 0;
        const shots = g.shots.live.some((q) => q.foe && Math.abs(q.x - b.x) < 110 && Math.abs(q.y - b.y + 40) < 110 && (q.vx * (b.x - q.x) > 0 || Math.abs(q.vx) < 60));
        const beams = s.beams && s.beams.some((q) => Math.abs(q.x - b.x) < 90), tide = s.mv === 'tide' && st === 'do';
        if (shots && k % 34 === 0) g.input2.press(Math.random() < 0.5 ? 'dodge' : 'jump'); if (beams) v.x = b.x < (s.arena.l + s.arena.r) / 2 ? 1 : -1; if (beams && k % 40 === 0) g.input2.press('dodge');
        if (st === 'do' && ['cut','lunge','charge','leap','dive','stomp'].includes(s.mv) && ad < 260 && !g.__r) { g.__r = true; g.input2.press(s.mv === 'stomp' ? 'jump' : 'dodge'); v.x = s.mv === 'cut' ? dir : -dir; } if (tide && k % 50 === 0) g.input2.press('jump'); if (tide) v.held.add('jump');
        if (d.hp < E.run.maxHp * 0.42 && d.flasks > 0 && ad > 160 && k % 60 === 0) { v.x = 0; g.input2.press('heal'); }
        else if (wait) { v.x = ad < 170 ? -dir : 0; } else if (ad < reach + 25 && k % 12 === 0) { g.player.motor.facing = dir; g.input2.press('attack'); if (s.body.y < b.y - 140) g.input2.press('jump'); }
        else if (ad > 200 && k % 150 === 0 && d.energy > 20) { g.player.motor.facing = dir; g.input2.press('ability'); }`);
      sec += 15; if (r === 'stop') break; if (errors.filter(GL).length > e0) break;
    }
    const q = await page.evaluate(() => { const g = window.eclipse.play(), s = g.boss, E = window.eclipse; return { won: !!s && !s.alive, left: s ? Math.round((s.hp / s.maxHp) * 100) : -1, t: Math.round(g.__t), hits: g.__hits, hp: Math.round(E.run.data.hp), max: E.run.maxHp, name: E.run.data.room, m: g.__m, y: Math.round((s?.body.y ?? 0) / 48) }; });
    name = q.name; for (const k in q.m) moves[k] = (moves[k] ?? 0) + q.m[k]; out.push(`${q.won ? 'WIN' : 'lost@' + q.left + '%'} ${q.t}s ${q.hits}hits ${q.hp}/${q.max}`); const er = errors.filter(GL).slice(e0); if (er.length) { console.log('ERROR', name, er[0].slice(0, 700)); break; }
  }
  console.log(String(i).padStart(2), name.padEnd(13), out.join(' | '), process.env.M || god ? JSON.stringify(moves) : '');
}
await h.browser.close();
