// Essai de la page embarquée, avec un faux téléphone à la place du pont natif.
// Page telle qu'elle est dans l'APK et l'IPA : npx expo export:embed --platform android --dev false --bundle-output <d>/index.bundle --assets-dest <d>/res --entry-file index.ts, puis l'adresse file:///<d>/www.bundle/<page>.html
// npx expo start --port 8092 --localhost, puis : node outils/essai.mjs http://localhost:8092 <dossier de captures>
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(new URL('../../application/package.json', import.meta.url))('playwright-core');
const [adresse, dossier] = process.argv.slice(2); mkdirSync(dossier, { recursive: true });
const nav = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const faux = ({ haut, bas, barreNative }) => {
  window.recus = []; window.memoire = sessionStorage.getItem('memoire');
  const initialProps = { props: { haut, bas, barreNative }, names: ['lire', 'enregistrer', 'partager', 'ouvrir', 'changerPage', 'changerTheme', 'changerPlein', 'pret'] };
  window.ReactNativeWebView = { injectedObjectJson: () => JSON.stringify({ EXPO_DOM_HOST_OS: 'ios', initialProps }), postMessage: (m) => {
    const { type, data } = JSON.parse(m); window.recus.push([type, data?.actionId, JSON.stringify(data?.args)?.slice(0, 80)]);
    if (type !== '$$native_action') return;
    if (data.actionId === 'enregistrer') sessionStorage.setItem('memoire', window.memoire = data.args[0]);
    const result = data.actionId === 'lire' ? window.memoire : null;
    setTimeout(() => window.dispatchEvent(new CustomEvent('$$dom_event', { detail: { type: '$$native_action_result', data: { uid: data.uid, actionId: data.actionId, result } } })), 5);
  } };
};
let echec = 0; const verifier = (nom, ok) => { console.log(ok ? 'ok   ' : 'ÉCHEC', nom); if (!ok) echec++; };
for (const [nom, l, h, bords] of [['telephone', 390, 844, { haut: 47, bas: 34, barreNative: false }], ['telephone-natif', 390, 844, { haut: 47, bas: 34, barreNative: true }], ['tablette', 1024, 1366, { haut: 24, bas: 20, barreNative: false }], ['tablette-couchee', 1366, 1024, { haut: 24, bas: 20, barreNative: false }]]) {
  const ctx = await nav.newContext({ viewport: { width: l, height: h }, hasTouch: true, isMobile: true, colorScheme: nom === 'tablette' ? 'dark' : 'light' }), p = await ctx.newPage(), err = [];
  p.on('pageerror', (e) => err.push(String(e.message).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && err.push(m.text().slice(0, 300)));
  let chargements = 0; p.on('framenavigated', (f) => { if (f === p.mainFrame()) chargements++; });
  await p.addInitScript(faux, bords);
  await p.goto(adresse.startsWith('file:') ? adresse : `${adresse}/_expo/@dom/Anatomie.tsx?file=src/Anatomie.tsx`, { timeout: 120000 });
  const depart = p.url();
  await p.waitForSelector('.accueil', { timeout: 120000 }); await p.waitForTimeout(1500); await p.screenshot({ path: `${dossier}/${nom}-accueil.png` });
  verifier(`${nom} : vignettes chargées`, await p.evaluate(() => [...document.images].every((i) => i.naturalWidth)));
  for (const r of ['atlas/femur', 'coupes', 'animations/coude-flexion', 'cours']) {
    await p.evaluate((x) => window._domRefProxy.aller(`#/${x}`), r); await p.waitForTimeout(700); await p.waitForFunction(() => !document.querySelector('main:not([inert]) .tournis'), null, { timeout: 60000 }); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${dossier}/${nom}-${r.split('/')[0]}.png` });
    verifier(`${nom} : ${r}`, await p.evaluate(() => !document.querySelector('.bloquant') && !!document.querySelector('main:not([inert]) :is(.atlas canvas, .coupes canvas, .animations canvas, .sommaire)') && document.querySelectorAll('main:not([inert])').length === 1 && document.documentElement.scrollWidth <= innerWidth));
  }
  verifier(`${nom} : le téléphone est prévenu que la page est prête`, await p.evaluate(() => window.recus.some((r) => r[1] === 'pret')));
  // Un onglet déjà ouvert doit revenir tel quel : même canvas, dès l'image suivante, sans chargement.
  verifier(`${nom} : retour immédiat sur l'atlas`, await p.evaluate(async () => {
    const image = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))), c = document.querySelector('.atlas canvas'); window._domRefProxy.aller('#/'); await image(); await image(); window._domRefProxy.aller('#/atlas/femur'); await image(); await image();
    const m = c.closest('main'); return c.isConnected && !m.inert && getComputedStyle(m).visibility === 'visible' && !m.querySelector('.tournis');
  }));
  await p.evaluate(() => { window._domRefProxy.aller('#/quiz/localiser'); }); await p.getByRole('button', { name: 'Commencer' }).click(); await p.waitForSelector('.session'); await p.waitForTimeout(3500); await p.screenshot({ path: `${dossier}/${nom}-quiz.png` });
  verifier(`${nom} : le téléphone sait qu'un exercice est en cours`, await p.evaluate(() => window.recus.some((r) => r[1] === 'changerPlein' && r[2] === '[true]')));
  verifier(`${nom} : progression confiée au téléphone, rien dans la page`, await p.evaluate(() => JSON.parse(window.memoire).vus.includes('femur') && !localStorage.getItem('anatomie-3d')));
  await p.reload(); await p.waitForSelector('.quiz, .page, .session', { timeout: 60000 }); await p.evaluate(() => { window._domRefProxy.aller('#/espace/progression'); }); await p.waitForTimeout(1200);
  verifier(`${nom} : progression retrouvée après rechargement`, /Fiches ouvertes\s*1\b/.test(await p.locator('.chiffres').innerText()));
  await p.evaluate(() => { window._domRefProxy.aller('#/'); }); await p.waitForTimeout(400); verifier(`${nom} : quiz à reprendre après rechargement`, await p.locator('main:not([inert]) .a-faire a[href="#/quiz/seance"]').count() === 1);
  await p.locator('main:not([inert]) .grille-systemes a').first().click(); await p.waitForTimeout(500); const surAtlas = await p.evaluate(() => !!document.querySelector('main:not([inert]) .atlas'));
  await p.evaluate(() => window._domRefProxy.retour()); await p.waitForTimeout(500);
  verifier(`${nom} : un lien ouvre l'atlas, puis le bouton retour ramène à l'accueil`, surAtlas && await p.evaluate(() => !!document.querySelector('main:not([inert]) .accueil')));
  // Sur iPhone, une adresse qui change suffisait à recharger toute la page.
  verifier(`${nom} : l'adresse de la page n'a jamais changé, un seul chargement voulu`, p.url() === depart && chargements === 2);
  verifier(`${nom} : aucune erreur${err.length ? ` ${[...new Set(err)].join(' | ')}` : ''}`, !err.length); await ctx.close();
}
await nav.close(); process.exit(echec ? 1 : 0);
