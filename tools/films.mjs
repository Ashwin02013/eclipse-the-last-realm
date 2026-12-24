// Checks that every skill shows its film, that the panel fits on the screen, and that the films load on a phone.
import { open } from './harness.mjs';
const h = await open(), { page } = h; let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? ' ok ' : 'FAIL', n, x); };
for (const [w, ht, name] of [[852, 393, 'phone'], [1024, 768, 'tablet'], [1280, 720, 'computer']]) {
  await page.setViewportSize({ width: w, height: ht }); await page.evaluate((t) => { eclipse.ui.closeAll(); eclipse.ui.hooks.newGame(1, 'normal', []); eclipse.run.data.level = 3; if (t) { eclipse.input.device = 'touch'; document.querySelector('#ui')?.classList.add('istouch'); } }, name !== 'computer'); await page.waitForTimeout(1300);
  await page.evaluate(() => { eclipse.ui.skip(); eclipse.ui.open('skills'); }); const n = await page.locator('.node').count(); let shown = 0, over = 0;
  for (let i = 0; i < n; i++) { await page.evaluate((i) => eclipse.ui.select(i, false), i); await page.waitForFunction(() => document.querySelector('.film img')?.naturalWidth > 0, null, { timeout: 5000 }).then(() => shown++, () => {}); const b = await page.evaluate(() => { const r = document.querySelector('.side').getBoundingClientRect(); return [r.bottom, innerHeight, r.right, innerWidth]; }); if (b[0] > b[1] || b[2] > b[3]) over++; }
  ok(`${name}: every skill shows its film`, n === 16 && shown === 16, `${shown} of ${n}`); ok(`${name}: the panel fits`, over === 0, `${over} too tall`);
  await page.evaluate(() => eclipse.ui.select(2, false)); await page.waitForTimeout(500); await page.screenshot({ path: `/tmp/v2/skills_${name}.png` }); await page.evaluate(() => eclipse.ui.closeAll());
}
console.log(bad, 'failed', h.errors.filter((e) => !/GPU|404|Failed/.test(e)).slice(0, 3)); await h.browser.close();
