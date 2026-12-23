// Signale les liens cassés, les notes isolées et les noms en double du coffre.
import fs from 'node:fs';
import path from 'node:path';
import { COFFRE, lireNotes, liens } from './coffre.mjs';

// « _local » reste sur l'ordinateur, hors du dépôt.
const notes = lireNotes().filter((n) => !n.chemin.includes('_local'));
const fichiers = new Set(fs.readdirSync(COFFRE, { recursive: true }).map((f) => path.basename(f)));
const noms = new Set(notes.map((n) => n.nom)), cites = new Set(), erreurs = [];
if (noms.size !== notes.length) erreurs.push('Noms de notes en double');
for (const n of notes) for (const l of liens(n.brut)) {
  const cible = l.split('/').pop();
  if (noms.has(cible)) { if (cible !== n.nom) cites.add(cible); } else if (!fichiers.has(cible)) erreurs.push(`Lien cassé dans « ${n.nom} » : ${l}`);
}
for (const n of notes) {
  if (!liens(n.brut).length) erreurs.push(`Note sans lien : ${n.nom}`);
  if (!cites.has(n.nom) && n.nom !== 'Accueil') erreurs.push(`Note que rien ne cite : ${n.nom}`);
}
console.log(erreurs.length ? erreurs.join('\n') : `Coffre en ordre : ${notes.length} notes, aucun lien cassé.`);
process.exit(erreurs.length ? 1 : 0);
