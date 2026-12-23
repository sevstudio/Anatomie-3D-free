// Rassemble les licences des bibliothèques livrées avec l'application dans public/licences.txt. Usage : npm run licences (après npm install ici et dans mobile/).
// shortcut: bibliothèques du web et dépendances directes du mobile ; ajouter les bibliothèques natives avant une publication sur un magasin.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const ici = new URL('../', import.meta.url), mobile = new URL('../../mobile/', import.meta.url), lire = (u) => JSON.parse(readFileSync(u, 'utf8')), vus = new Map();
const ajouter = (nom, racine, suivre) => {
  const d = new URL(`node_modules/${nom}/`, racine); if (vus.has(nom) || !existsSync(d)) return;
  const p = lire(new URL('package.json', d)), f = readdirSync(d).find((x) => /^licen[cs]e(\.(md|txt))?$/i.test(x));
  vus.set(nom, `${nom} ${p.version} (${p.license})\n${typeof p.repository === 'string' ? p.repository : p.repository?.url ?? p.homepage ?? ''}\n\n${f ? readFileSync(new URL(f, d), 'utf8').trim() : `Licence ${p.license}. Le paquet ne contient pas de fichier de licence.`}`);
  if (suivre) for (const x of Object.keys(p.dependencies ?? {})) ajouter(x, racine, true);
};
for (const x of Object.keys(lire(new URL('package.json', ici)).dependencies)) ajouter(x, ici, true);
if (!existsSync(new URL('node_modules/', mobile))) throw new Error('Lancez d’abord npm install dans mobile/');
for (const x of Object.keys(lire(new URL('package.json', mobile)).dependencies)) ajouter(x, mobile, false);
const tri = [...vus].sort(([a], [b]) => (a < b ? -1 : 1));
writeFileSync(new URL('public/licences.txt', ici), `Licences des bibliothèques utilisées par Anatomie 3D\n\n${tri.map(([, t]) => t.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '')).join(`\n\n${'-'.repeat(72)}\n\n`)}\n`);
console.log(tri.map(([n]) => n).join(', '));
