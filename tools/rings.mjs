// A scripted player fights every champion's ring with the equipment the Trial gives at that point of the road.
import { open } from './harness.mjs';
const h = await open(), { page, sim, errors } = h, ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), tries = Number(process.argv[3] ?? 2), mode = process.argv[4] ?? 'normal', only = process.argv[2] && new RegExp(process.argv[2]);
await ev(() => { eclipse.ui.closeAll(); eclipse.ui.hooks.newGame(1, 'normal', []); }); await wait(1200);
const rooms = await ev(() => eclipse.rooms().filter((r) => eclipse.objects(r).some((o) => o.type === 'ambush'))); let W = 0, N = 0, total = 0;
for (const [i, r] of rooms.entries()) { if (only && !only.test(r)) continue; const out = []; let name = '';
  for (let n = 0; n < tries; n++) {
    await ev(([mode, i]) => { const v = eclipse.input.virtual; if (v) { v.x = v.y = 0; v.held.clear(); } eclipse.ui.closeAll(); eclipse.ui.skip(); eclipse.play().manual = false; eclipse.trialAt(mode, i); }, [mode, i]); await page.waitForFunction((i) => eclipse.play().room?.id === eclipse.arenas[i] && !eclipse.play().leaving, i); await wait(900); await ev(([r, i]) => { const d = eclipse.run.data; d.trial = null; d.flags = {}; d.level = Math.max(3, d.level); d.hp = eclipse.run.maxHp; eclipse.ui.skip(); eclipse.play().manual = false; eclipse.enter({ room: r, exit: 'west' }); }, [r, i]); await page.waitForFunction((r) => eclipse.play().room?.id === r && !eclipse.play().leaving, r); await wait(900);
    name = await ev(() => { eclipse.ui.skip(); const g = eclipse.play(), a = g.room.objects.find((o) => o.type === 'ambush'); g.manual = true; g.player.frozen = false; g.foes.forEach((f) => f.destroy()); g.foes = []; g.player.place(a.x + a.w * 0.35, a.y + a.h - 1, 1); g.__t = 0; g.__a = a; return a.props.name; });
    let end = ''; for (let k = 0; k < 16 && !end; k++) { end = (await sim(8, `
      const a=g.__a,d=E.run.data; v.held.clear(); if(!g.player.alive) return 'lost'; if(E.run.has(a.props.id)) return 'won'; if(g.player.frozen) return; g.__t+=1/120; const K=Math.floor(g.time2*120);
      const F=g.foes.filter(f=>f.alive&&f.stagger!==undefined); if(!F.length){ v.x=Math.abs(a.x+a.w/2-b.x)>40?Math.sign(a.x+a.w/2-b.x):0; return; } const s=F.sort((p,q)=>Math.hypot(p.body.x-b.x,(p.body.y-b.y)*1.5)-Math.hypot(q.body.x-b.x,(q.body.y-b.y)*1.5))[0], dx=s.body.x-b.x, ad=Math.abs(dx), dir=Math.sign(dx)||1, dy=b.y-s.body.y;
      const threat=F.some(f=>Math.abs(f.body.x-b.x)<200&&/windup|raise|crouch|bite|lunge|slash|second|cast|tell|aim|leap|pounce|slam|thrust|swing/.test(f.st)), late=F.some(f=>Math.abs(f.body.x-b.x)<200&&/windup|raise|tell|crouch/.test(f.st)&&f.stT>0.3);
      if(d.hp<E.run.maxHp*0.45&&d.flasks>0&&!threat&&K%70===0){ v.x=0; g.input2.press('heal'); return; }
      if(late&&K%50===0){ v.x=dir; g.input2.press('dodge'); return; } if(threat&&s.stagger<=0&&/slash|bite|second|lunge|thrust|swing/.test(s.st)&&ad<150){ g.player.motor.facing=dir; v.held.add('guard'); return; }
      if(g.shots.live.some(q=>q.foe&&Math.abs(q.x-b.x)<110&&Math.abs(q.y-b.y+40)<100)&&K%40===0){ g.input2.press(Math.random()<.5?'dodge':'jump'); }
      const reach=88+s.body.w*0.4; v.x=ad>reach?dir:ad<30?-dir*0.6:0; if(dy>110&&ad<140&&K%70===0) g.input2.press('jump'); if(dy>110) v.held.add('jump'); if(ad<reach+20&&K%14===0){ g.player.motor.facing=dir; g.input2.press('attack'); } else if(ad>180&&K%130===0&&d.energy>20){ g.player.motor.facing=dir; g.input2.press('ability'); }`)) || ''; }
    const q = await ev(() => ({ t: Math.round(eclipse.play().__t), hp: Math.round((eclipse.run.data.hp / eclipse.run.maxHp) * 100), fl: eclipse.run.data.flasks, left: eclipse.play().foes.filter((f) => f.alive && f.stagger !== undefined).map((f) => (f.title ? '*' : '') + f.kind + Math.round((f.hp / f.maxHp) * 100)).join(',') })); N++; if (end === 'won') { W++; total += q.t; } out.push(`${end || 'time'} ${q.t}s ${Math.max(0, q.hp)}% ${end === 'won' ? '' : q.left}`); await ev(() => { eclipse.ui.skip(); });
  }
  console.log(r.padEnd(12), name.padEnd(24), out.join(' | '));
}
console.log(`${W} of ${N} won, ${Math.round(total / Math.max(1, W))}s each`, errors.filter((e) => !/GPU|404|Failed/.test(e)).slice(0, 2)); await h.browser.close();
