import { COURS, NOM_REGION, NOM_SYSTEME, REPERES, STRUCTURES } from './donnees';
import { normaliser } from './texte';

export interface Resultat { type: 'structure' | 'repere' | 'cours'; id: string; titre: string; detail: string; lien: string }
interface Entree extends Resultat { cles: string[]; poids: number }

let index: Entree[] | undefined;
function construire(): Entree[] {
  const vus = new Set<string>();
  return [
    ...STRUCTURES.filter((s) => s.sys !== 'insertions').map((s) => ({ type: 'structure' as const, id: s.id, titre: s.fr, detail: `${NOM_SYSTEME[s.sys]} · ${NOM_REGION[s.region]}`, lien: `#/atlas/${s.id}`, cles: [s.fr, s.la, s.en].map(normaliser), poids: s.sys === 'peau' ? 1 : 0 })),
    ...REPERES.filter((r) => !vus.has(r.id) && vus.add(r.id)).map((r) => ({ type: 'repere' as const, id: r.id, titre: r.fr, detail: 'Repère', lien: `#/atlas/${r.hote}?repere=${r.id}`, cles: [r.fr, r.la, r.en].map(normaliser), poids: 1 })),
    ...COURS.flatMap((c) => c.sections.map((s) => ({ type: 'cours' as const, id: s.id, titre: s.titre, detail: `Cours · ${c.titre}`, lien: `#/cours/${s.id}`, cles: [normaliser(`${s.titre} ${c.titre}`), normaliser(s.texte)], poids: 2 }))),
  ];
}
/** Structures déjà ouvertes, la dernière d'abord, proposées avant toute saisie. */
export const recents = (vus: string[], max = 6): Resultat[] => { index ??= construire(); return vus.slice(-max).reverse().flatMap((id) => index!.find((e) => e.type === 'structure' && e.id === id) ?? []); };
/** Tous les mots doivent être trouvés dans un même nom ; un début de nom passe devant. */
export function chercher(requete: string, max = 30): Resultat[] {
  const mots = normaliser(requete).split(' ').filter(Boolean);
  if (!mots.length) return [];
  index ??= construire();
  const phrase = mots.join(' '), res: [number, Entree][] = [];
  for (const e of index) {
    let score = Infinity;
    e.cles.forEach((c, i) => {
      if (!mots.every((m) => c.includes(m))) return;
      const s = c === phrase ? 0 : c.startsWith(phrase) ? 1 : (' ' + c).includes(' ' + phrase) ? 2 : mots.every((m) => (' ' + c).includes(' ' + m)) ? 3 : 5;
      score = Math.min(score, s + i * 0.4 + e.poids + Math.min(c.length, 80) / 100);
    });
    if (score < Infinity) res.push([score, e]);
  }
  return res.sort((a, b) => a[0] - b[0]).slice(0, max).map(([, e]) => e);
}
