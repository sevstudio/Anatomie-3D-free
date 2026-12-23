// Captures d'écran et erreurs de console. Usage : node outils/captures/captures.mjs <adresse> <dossier> [mobile|tablette] [sombre] [nom=route ...]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [adresse, dossier, ...reste] = process.argv.slice(2), mobile = reste.includes('mobile'), tablette = reste.includes('tablette'), sombre = reste.includes('sombre');
const pages = reste.filter((r) => r.includes('=')).map((r) => { const i = r.indexOf('='); return [r.slice(0, i), r.slice(i + 1)]; });
mkdirSync(dossier, { recursive: true });
const nav = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ctx = await nav.newContext({ viewport: mobile ? { width: 390, height: 844 } : tablette ? { width: 834, height: 1112 } : { width: 1440, height: 900 }, hasTouch: mobile, isMobile: mobile, colorScheme: sombre ? 'dark' : 'light' });
await Promise.all(pages.map(async ([nom, route]) => {
  const p = await ctx.newPage(), err = [];
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && err.push(m.text().slice(0, 300))); p.on('pageerror', (e) => err.push(String(e.stack).slice(0, 500)));
  await p.goto(`${adresse}/?essai#/${route}`); await p.waitForTimeout(1500);
  await p.waitForFunction(() => !document.querySelector('.tournis'), null, { timeout: 25000 }).catch(() => err.push('chargement non terminé'));
  await p.waitForTimeout(1500); await p.screenshot({ path: `${dossier}/${nom}.png` });
  const deborde = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(nom, deborde > 0 ? `déborde de ${deborde}px` : 'ok', err.length ? [...new Set(err)] : '');
}));
await nav.close();
