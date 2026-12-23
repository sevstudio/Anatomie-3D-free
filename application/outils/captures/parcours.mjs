// Parcours réel dans le navigateur : chaque quiz est joué jusqu'au bilan. Usage : node outils/captures/parcours.mjs <adresse> <dossier> [mobile]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [adresse, dossier, m] = process.argv.slice(2), mobile = m === 'mobile'; mkdirSync(dossier, { recursive: true });
const nav = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
let echecs = 0;
await Promise.all(['localiser', 'identifier', 'reperes', 'pointer', 'qcm', 'muscles', 'ordre', 'examen', 'cartes'].map(async (g) => {
  const ctx = await nav.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: mobile, isMobile: mobile }), p = await ctx.newPage(), err = [];
  p.setDefaultTimeout(12000); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (x) => x.type() === 'error' && err.push(x.text().slice(0, 200)));
  try {
    await p.goto(`${adresse}/?essai#/quiz/${g}`);
    if (g === 'cartes') {
      await p.getByRole('button', { name: /^Réviser/ }).click(); await p.getByRole('button', { name: 'Voir la réponse' }).click(); await p.screenshot({ path: `${dossier}/${g}.png` });
      await p.getByRole('button', { name: 'Su', exact: true }).click(); if (await p.evaluate(() => Object.keys(JSON.parse(localStorage['anatomie-3d']).cartes).length) !== 1) throw new Error('carte non enregistrée');
    } else {
      if (g !== 'examen') await p.getByRole('radio', { name: '5', exact: true }).click();
      await p.getByRole('button', { name: /^Commencer/ }).click();
      const n = g === 'examen' ? 20 : 5;
      for (let i = 0; i < n; i++) {
        if (['localiser', 'identifier', 'reperes', 'pointer'].includes(g)) { await p.waitForFunction(() => !document.querySelector('.tournis')); await p.waitForTimeout(700); }
        if (i === 0) await p.screenshot({ path: `${dossier}/${g}-1.png` });
        if (g === 'localiser') {
          // Vise des points de l'écran jusqu'à épuiser les trois essais ou trouver.
          const b = await p.locator('.toile canvas').boundingBox();
          for (let k = 0; k < 260 && !(await p.locator('.verdict').count()); k++) {
            const pt = await p.evaluate(([b, k]) => { for (let t = 0; t < 400; t++) { const x = b.x + Math.random() * b.width, y = b.y + Math.random() * b.height; if (document.elementFromPoint(x, y)?.tagName === 'CANVAS' && window.scene.viser(x, y)) return [x, y]; } return null; }, [b, k]);
            if (!pt) throw new Error('aucune structure touchable'); await p.mouse.click(...pt); await p.waitForTimeout(40);
          }
        } else if (g === 'pointer') { for (let k = 0; k < 12 && !(await p.locator('.verdict').count()); k++) await p.locator('.point').nth(k).evaluate((b) => b.click()); }
        else if (g === 'ordre') { for (;;) { const e = p.locator('.ordonner .puces button'); if (!(await e.count())) break; await e.first().click(); } await p.getByRole('button', { name: 'Vérifier' }).click(); }
        else await p.locator('.propositions button').first().click();
        // Au milieu du quiz : ouvrir une fiche, revenir, puis recharger la page ne doit rien perdre.
        if (g === 'identifier' && i === 1) { await p.locator('.verdict a').click(); await p.waitForSelector('.fiche'); await p.goBack(); await p.waitForFunction(() => document.querySelector('.tete-session span')?.textContent === '3 sur 5'); await p.reload(); await p.goto(`${adresse}/?essai#/quiz`); await p.getByRole('link', { name: 'Reprendre', exact: true }).click(); continue; }
        if (g !== 'examen') { await p.waitForSelector('.verdict'); await p.waitForTimeout(i === 0 ? 900 : 0); if (i === 0) await p.screenshot({ path: `${dossier}/${g}-2.png` }); await p.locator('.verdict .bouton').click(); }
      }
      await p.waitForSelector('.bilan'); await p.screenshot({ path: `${dossier}/${g}-bilan.png` });
      const s = await p.evaluate(() => JSON.parse(localStorage['anatomie-3d'])); if (s.scores.length !== 1 || s.scores[0].total !== n) throw new Error('score non enregistré');
    }
    if (err.length) throw new Error(err.join(' | ')); console.log(g, 'ok');
  } catch (e) { echecs++; await p.screenshot({ path: `${dossier}/${g}-echec.png` }); console.log(g, 'ÉCHEC', e.message.slice(0, 400)); }
}));
await nav.close(); process.exit(echecs ? 1 : 0);
