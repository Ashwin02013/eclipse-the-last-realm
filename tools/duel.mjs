// Hollow Soldier duels: mashing should hurt, dodging and parrying should be rewarded. Prints the share of health lost.
import { open } from './harness.mjs'; const h = await open(); const { page } = h, ev = (f, a) => page.evaluate(f, a);
await ev(() => { const E = eclipse; E.ui.closeAll(); E.ui.hooks.newGame(1, 'normal', []); }); await page.waitForTimeout(1300);
await ev(() => { eclipse.ui.skip(); eclipse.run.data.abilities.flame = true; eclipse.enter({ room: 'rootway', exit: eclipse.exits('rootway')[0].id }); }); await page.waitForTimeout(1500);
for (const mode of ['mash', 'dodge', 'parry']) for (const m of ['story', 'normal', 'hard']) {
  await ev(() => { eclipse.ui.closeAll(); eclipse.play().manual = false; eclipse.run.data.hp = eclipse.run.maxHp; eclipse.enter({ room: 'rootway', exit: eclipse.exits('rootway')[0].id }); }); await page.waitForTimeout(1300);
  const r = await ev(([mode, m]) => {
    eclipse.ui.skip(); const g = eclipse.play(), E = eclipse; g.manual = true; const old = E.run.data.mode; E.run.data.mode = m; const v = (E.input.virtual ??= { held: new Set(), x: 0, y: 0 }); const out = { win: 0, lost: 0, hits: 0, blocked: 0, taken: 0, time: 0, n: 0, when: {} };
    const all = g.foes, home = { x: 42.5 * 48, y: 23 * 48 };
    for (let k = 0; k < 14; k++) {
      g.foes.filter((f) => !all.includes(f)).forEach((f) => f.destroy()); const p = g.player; p.frozen = false; E.run.data.hp = E.run.maxHp; p.place(home.x - 150, home.y - 2, 1); const s = E.duel('hollow', g.asWorld ?? g, home.x, home.y - 2); g.foes = [s]; const th = s.takeHit.bind(s); s.takeHit = (h) => { const st0 = s.st, q = th(h); if (q === 'blocked') out.blocked++; else if (q === 'hit') { out.hits++; const key = s.stagger > 0 ? 'stagger' : st0; out.when[key] = (out.when[key] ?? 0) + 1; } return q; };
      let t = 0; const hp0 = E.run.data.hp; for (; t < 40 && s.alive && E.run.data.hp > 25 && p.alive; t += 1 / 60) {
        const dx = s.body.x - p.body.x, near = Math.abs(dx) < 80; v.x = near ? 0 : Math.sign(dx); if (near && Math.sign(dx) !== p.facing) v.x = Math.sign(dx) * 0.6;
        const f = Math.round(t * 60), open = mode === 'mash' || s.st === 'recover' || s.stagger > 0; if (mode === 'patient' && (s.st === 'windup' || s.st === 'slash' || s.st === 'second')) v.x = -Math.sign(dx);
        if (near && open && f % 9 === 0) E.input.pressed.add('attack'); if (mode === 'dodge' && Math.abs(dx) < 170 && s.st === 'windup' && s.stT > 0.38 && s.stT < 0.4) { v.x = Math.sign(dx); E.input.pressed.add('dodge'); } if (mode === 'parry') { if (Math.abs(dx) < 170 && ((s.st === 'windup' && s.stT > 0.4) || s.st === 'slash' || s.st === 'second')) { v.x = 0; if (!v.held.has('guard')) E.input.pressed.add('guard'); v.held.add('guard'); } else v.held.delete('guard'); } g.tick(1 / 60);
      }
      out.n++; out.time += t; out.taken += Math.max(0, hp0 - Math.max(0, E.run.data.hp)) / E.run.maxHp; if (!s.alive) out.win++; else if (E.run.data.hp <= 25) out.lost++; v.held.clear(); v.x = 0;
    }
    E.run.data.mode = old; return { ...out, time: (out.time / out.n).toFixed(1), taken: Math.round((out.taken / out.n) * 100) + '%' };
  }, [mode, m]); console.log(mode, m, JSON.stringify(r));
}
await h.browser.close();
