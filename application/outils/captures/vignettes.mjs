// Images des systèmes pour l'accueil. Usage : node outils/captures/vignettes.mjs <adresse> [systèmes séparés par des virgules]
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const VUES = { os: 'face', cerveau: 'droite', sens: 'trois-quarts', coeur: 'face', femme: 'trois-quarts', articulations: 'face' };
const IDS = process.argv[3]?.split(',') ?? ['os', 'articulations', 'muscles', 'fascias', 'arteres', 'veines', 'coeur', 'cerveau', 'nerfs', 'sens', 'respiratoire', 'digestif', 'urinaire', 'genital', 'femme', 'endocrine', 'lymphe', 'peau'];
const dossier = new URL('../../public/vignettes/', import.meta.url); mkdirSync(dossier, { recursive: true });
const nav = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: 988, height: 900 } });
for (const id of IDS) {
  await p.goto(`${process.argv[2]}/?essai=${id}#/atlas?sys=${id}`); await p.waitForFunction(() => window.scene && !document.querySelector('.tournis'), null, { timeout: 20000 }); await p.waitForTimeout(500);
  const url = await p.evaluate((vue) => {
    const s = window.scene; s.definirMarges({}); const b = s.boite(() => true), h = b.max.y - b.min.y; if (h > 1.2) { b.min.y = b.max.y - 0.78; b.min.x = -0.3; b.max.x = 0.3; } s.cadrer(b, vue, true); s.controles.update(); s.camera.updateMatrixWorld(); s.rendu.render(s.scene, s.camera);
    const c = document.createElement('canvas'); c.width = c.height = 320; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s.rendu.domElement, 0, 0, 320, 320); return c.toDataURL('image/webp', 0.86);
  }, VUES[id] ?? 'face');
  writeFileSync(new URL(`${id}.webp`, dossier), Buffer.from(url.split(',')[1], 'base64'));
}
await nav.close();
