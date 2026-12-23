// Essai des outils de l'atlas, des coupes, des animations et de l'espace personnel. Usage : node outils/captures/atlas.mjs <adresse> <dossier>
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [adresse, dossier] = process.argv.slice(2); mkdirSync(dossier, { recursive: true });
const nav = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const pret = (p) => p.waitForFunction(() => !document.querySelector('.tournis')).then(() => p.waitForTimeout(800));
const photo = (p, n) => p.screenshot({ path: `${dossier}/${n}.png` });
const plus = async (p, nom) => { await p.getByRole('button', { name: 'Plus' }).click(); await photo(p, 'plus'); await p.getByRole('button', { name: nom }).click(); };
const verifier = (v, m) => { if (!v) throw new Error(m); };
const essais = {
  async dissection(p) {
    await p.goto(`${adresse}/?essai#/atlas?sys=os,muscles`); await pret(p); await photo(p, 'muscles');
    const total = () => p.evaluate(() => { const s = window.scene; return s.modeles.flatMap((m) => m.instances).filter((i) => s.opacite(i) > 0).length; });
    const n = await total(); await p.getByRole('button', { name: 'Disséquer' }).click(); await p.mouse.click(880, 230); await p.mouse.click(880, 300); await p.waitForTimeout(300);
    verifier(await total() < n, 'rien retiré'); await photo(p, 'dissection'); await p.getByRole('button', { name: 'Annuler' }).click(); await p.getByRole('button', { name: 'Rétablir' }).click(); await p.waitForTimeout(200); verifier(await total() === n, 'rétablir incomplet');
  },
  async selection(p) {
    await p.goto(`${adresse}/?essai#/atlas?sys=os,muscles`); await pret(p); await p.mouse.click(880, 200); await p.waitForSelector('.panneau.droite'); await p.waitForTimeout(700); await photo(p, 'selection');
    await p.getByRole('radio', { name: 'Transparent' }).click(); await p.waitForTimeout(500); await photo(p, 'transparent');
    await p.locator('.panneau.droite [aria-label*="avori"]').click(); await p.goto(`${adresse}/?essai#/espace/favoris`); await p.waitForSelector('.liens a');
  },
  async coupe(p) { await p.goto(`${adresse}/?essai#/atlas?sys=os,muscles,cerveau,coeur,digestif,respiratoire`); await pret(p); await p.getByRole('button', { name: 'Couper' }).click(); await p.waitForTimeout(600); await photo(p, 'couper'); },
  async eclate(p) { await p.goto(`${adresse}/?essai#/atlas?sys=os&region=tete`); await pret(p); await plus(p, 'Écarter les structures'); await p.locator('.reglage input[type=range]').fill('60').catch(() => {}); await p.waitForTimeout(700); await photo(p, 'eclate'); },
  async vue(p) {
    await p.goto(`${adresse}/?essai#/atlas?sys=coeur`); await pret(p); await plus(p, 'Enregistrer cette vue'); await p.locator('dialog input').first().fill('Mon cœur'); await p.locator('dialog .principal').click();
    await p.goto(`${adresse}/?essai#/espace/vues`); await p.getByRole('link', { name: 'Mon cœur' }).click(); await pret(p); await photo(p, 'vue');
  },
  async dessin(p) { await p.goto(`${adresse}/?essai#/atlas/scapula`); await pret(p); await plus(p, 'Dessiner sur la vue'); await p.mouse.move(600, 300); await p.mouse.down(); await p.mouse.move(800, 500, { steps: 8 }); await p.mouse.up(); await photo(p, 'dessin'); },
  async recherche(p) { await p.goto(`${adresse}/?essai#/`); await p.waitForSelector('.barre-recherche'); await p.keyboard.press('Control+k'); await p.keyboard.type('nerf median'); await p.waitForTimeout(200); await photo(p, 'recherche'); await p.keyboard.press('Enter'); await p.waitForFunction(() => location.hash.startsWith('#/atlas/')); await pret(p); await photo(p, 'nerf'); },
  async insertions(p) { await p.goto(`${adresse}/?essai#/atlas/humerus`); await pret(p); await p.getByRole('button', { name: 'Insertions' }).click(); await p.waitForTimeout(1500); await photo(p, 'insertions'); },
};
let echecs = 0;
const seuls = process.argv.slice(4);
await Promise.all(Object.entries(essais).filter(([n]) => !seuls.length || seuls.includes(n)).map(async ([nom, f]) => {
  const p = await (await nav.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), err = []; p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (x) => x.type() === 'error' && err.push(x.text().slice(0, 200)));
  try { await f(p); if (err.length) throw new Error(err.join(' | ')); console.log(nom, 'ok'); } catch (e) { echecs++; await photo(p, `${nom}-echec`); console.log(nom, 'ÉCHEC', e.message.slice(0, 500)); }
}));
await nav.close(); process.exit(echecs ? 1 : 0);
