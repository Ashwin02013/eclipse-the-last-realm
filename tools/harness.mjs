// Opens the built game in a headless browser with test hooks, for playtests and screenshots.
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export async function open() {
  const exe = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(existsSync);
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e.stack || e))); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await page.goto('file://' + fileURLToPath(new URL('../dist/index.html', import.meta.url)) + '#test');
  await page.waitForFunction(() => window.eclipse?.ui.view === 'main', null, { timeout: 90000 });
  await page.waitForTimeout(900);
  /** Runs the simulation by hand: n seconds, optional per-step script (t, helpers). */
  const sim = (sec, script = '') => page.evaluate(([sec, script]) => {
    const E = window.eclipse, g = E.play(), v = (E.input.virtual ??= { held: new Set(), x: 0, y: 0 }); g.manual = true;
    const f = new Function('t', 'g', 'v', 'E', 'p', 'b', script), n = Math.round(sec * 120); let r;
    for (let i = 0; i < n; i++) { if (E.ui.blocking) break; r = f(i / 120, g, v, E, g.player, g.player.body); if (r === 'stop') break; g.tick(1 / 120); if (i % 4 === 3) g.player.render(4 / 120), g.foes.forEach((q) => q.render(4 / 120)); if (i % 8 === 7) g.camera(8 / 120); }
    return r;
  }, [sec, script]);
  const draw = () => page.evaluate(() => { const g = window.eclipse.play(); for (let i = 0; i < 3; i++) g.draw(1 / 60, 1 / 60); });
  const shot = async (name) => { await draw(); await page.waitForTimeout(250); await page.screenshot({ path: `/tmp/shots/${name}.jpg`, type: 'jpeg', quality: 82 }); };
  const go = async (room, x, y, flags = {}, extra = '') => { await page.evaluate(([room, x, y, flags, extra]) => { const E = window.eclipse; E.ui.closeAll(); Object.assign(E.run.data.flags, flags); new Function('d', extra)(E.run.data); E.play().manual = false; E.enter({ room, x: x * 48, y: y * 48 }); }, [room, x, y, flags, extra]); await page.waitForTimeout(1500); await page.evaluate(() => (window.eclipse.play().manual = true)); };
  return { browser, page, errors, sim, draw, shot, go };
}
