import { melanger } from './aleatoire';
import { CARTES, COURS, FICHES, MENTIONS, ORDRES, PAR_ID, QCM, REPERES, REPERES_PAR_HOTE, STRUCTURES } from './donnees';
import { normaliser } from './texte';
import type { IdRegion, IdSysteme, Repere, Structure } from './types';

export type Genre = 'localiser' | 'identifier' | 'reperes' | 'pointer' | 'qcm' | 'muscles' | 'ordre';
interface Base { cle: string; explication?: string }
export type Question = Base & (
  | { genre: 'localiser'; structure: Structure }
  | { genre: 'identifier'; structure: Structure; choix: string[]; bonne: number }
  | { genre: 'reperes'; repere: Repere; choix: string[]; bonne: number }
  | { genre: 'pointer'; repere: Repere; points: Repere[] }
  | { genre: 'qcm' | 'muscles'; enonce: string; choix: string[]; bonne: number; theme: string; structure?: string }
  | { genre: 'ordre'; enonce: string; etapes: string[] }
);
/** tout : aussi les structures dont le cours ne parle pas. */
export interface Portee { systemes: IdSysteme[]; region: IdRegion | ''; chapitre: string; tout: boolean }
export const PORTEE_LIBRE: Portee = { systemes: ['os'], region: '', chapitre: '', tout: true };

export const SYSTEMES_QUIZ: IdSysteme[] = ['os', 'articulations', 'muscles', 'arteres', 'veines', 'coeur', 'cerveau', 'nerfs', 'sens', 'respiratoire', 'digestif', 'urinaire', 'genital', 'femme', 'endocrine', 'lymphe', 'peau'];
const dansPortee = (p: Portee) => (s: Structure) => p.systemes.includes(s.sys) && (!p.region || s.region === p.region);
/** Les plus importantes : celles que le cours décrit ou cite. */
const essentielle = (s: Structure) => !!(FICHES[s.id] || MENTIONS[s.id]);
let cours: string | undefined;
const repereEssentiel = (r: Repere) => {
  cours ??= ` ${COURS.flatMap((c) => c.sections.map((s) => normaliser(s.texte))).join(' ')} `;
  return !/^(Bord|Face|Corps|Paroi)/.test(r.fr) && [r.fr, r.fr.replace(/ (du|de la|de l’|des|de) .*/, '')].some((x) => cours!.includes(` ${normaliser(x)} `));
};
/** Trop peu d'éléments essentiels pour un quiz : on les prend tous. */
const trier = <T,>(l: T[], p: Portee, essentiel: (x: T) => boolean) => { const e = p.tout ? l : l.filter(essentiel); return e.length < 5 ? l : e; };
/** Ce qu'il faut retenir d'une structure, montré après la réponse. */
const retenir = (s: Structure) => { const f = FICHES[s.id]?.[0]; return f ? `${f.infos.slice(0, 2).map(([k, v]) => `${k} : ${v}`).join('. ')}.` : s.groupe ? `Fait partie de : ${s.groupe}.` : undefined; };

function choisir(bonne: string, candidats: string[], alea: () => number) {
  const autres = [...new Set(candidats)].filter((c) => c !== bonne).slice(0, 3), choix = melanger([bonne, ...autres], alea);
  return { choix, bonne: choix.indexOf(bonne) };
}
/** Leurres du plus proche au plus lointain : même groupe, même région, même système. */
function leurres(s: Structure, alea: () => number) {
  const l = melanger(STRUCTURES.filter((x) => x.sys === s.sys && x.fr !== s.fr), alea);
  const rang = (x: Structure) => (x.groupe && x.groupe === s.groupe ? 0 : x.region === s.region ? 1 : 2);
  return l.sort((a, b) => rang(a) - rang(b)).map((x) => x.fr);
}
const localiser = (s: Structure): Question => ({ genre: 'localiser', cle: `localiser:${s.id}`, structure: s, explication: retenir(s) });
const identifier = (s: Structure, alea: () => number): Question => ({ genre: 'identifier', cle: `identifier:${s.id}`, structure: s, explication: retenir(s), ...choisir(s.fr, leurres(s, alea), alea) });
const repere = (r: Repere, alea: () => number): Question => {
  const l = melanger(REPERES.filter((x) => x.fr !== r.fr), alea).sort((a, b) => Number(b.hote === r.hote) - Number(a.hote === r.hote));
  return { genre: 'reperes', cle: `reperes:${r.id}`, repere: r, ...choisir(r.fr, l.map((x) => x.fr), alea) };
};
/** Le bon point parmi d'autres du même os et du même côté. */
const voisins = (r: Repere) => (REPERES_PAR_HOTE.get(r.hote) ?? []).filter((x) => x.cote === r.cote && x.fr !== r.fr);
const pointer = (r: Repere, alea: () => number): Question => ({ genre: 'pointer', cle: `pointer:${r.id}`, repere: r, points: melanger([r, ...melanger(voisins(r), alea).slice(0, 9)], alea) });
const qcm = (q: (typeof QCM)[number], alea: () => number): Question => {
  const m = melanger(q.choix, alea);
  return { genre: 'qcm', cle: `qcm:${q.id}`, enonce: q.question, choix: m, bonne: m.indexOf(q.choix[q.bonne]), explication: q.explication, theme: q.chapitre };
};

const ENONCES: Record<string, (m: string) => string> = {
  Origine: (m) => `Quelle est l’origine de ce muscle : ${m} ?`, Terminaison: (m) => `Où se termine ce muscle : ${m} ?`, Nerf: (m) => `Quel nerf commande ce muscle : ${m} ?`, Action: (m) => `Quelle est l’action de ce muscle : ${m} ?`,
};
const lignesMuscles = CARTES.filter((c) => /^Muscle/.test(c.type)).flatMap((c) => c.verso.flatMap(([col, val]) => {
  const k = Object.keys(ENONCES).find((e) => col.startsWith(e));
  return k ? [{ id: `${c.id}|${k}`, carte: c, k, val }] : [];
}));
/** « Médian (C6, C7) » et « Médian (C7, C8) » : même réponse. */
const sansPrecision = (v: string) => normaliser(v.replace(/\([^)]*\)/g, ' '));
const recouvre = (a: string, b: string) => ` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `);
const muscle = (l: (typeof lignesMuscles)[number], alea: () => number): Question => {
  const val = sansPrecision(l.val), vus = new Set<string>();
  const autres = melanger(lignesMuscles.filter((x) => x.k === l.k && !recouvre(sansPrecision(x.val), val)), alea).sort((a, b) => Number(b.carte.section === l.carte.section) - Number(a.carte.section === l.carte.section));
  return { genre: 'muscles', cle: `muscles:${l.id}`, enonce: ENONCES[l.k](l.carte.recto), theme: l.k, structure: l.carte.structure, explication: l.carte.verso.map(([a, b]) => `${a} : ${b}`).join('. ') + '.', ...choisir(l.val, autres.map((x) => x.val).filter((v) => !vus.has(sansPrecision(v)) && vus.add(sansPrecision(v))), alea) };
};
const ordre = (o: (typeof ORDRES)[number]): Question => ({ genre: 'ordre', cle: `ordre:${o.id}`, enonce: o.consigne, etapes: o.etapes, explication: o.explication });

function reserve(genre: Genre, p: Portee): ((alea: () => number) => Question)[] {
  const chapitre = (c: string) => !p.chapitre || c === p.chapitre;
  switch (genre) {
    case 'localiser': return trier(STRUCTURES.filter(dansPortee(p)), p, essentielle).map((s) => () => localiser(s));
    case 'identifier': return trier(STRUCTURES.filter(dansPortee(p)), p, essentielle).map((s) => (a) => identifier(s, a));
    case 'reperes': case 'pointer': {
      const vus = new Set<string>(); // un seul côté par repère
      return trier(REPERES.filter((r) => { const h = PAR_ID.get(r.hote); return h && dansPortee(p)(h) && !vus.has(r.id) && (genre === 'reperes' || voisins(r).length > 1) && vus.add(r.id); }), p, repereEssentiel).map((r) => (a) => (genre === 'reperes' ? repere : pointer)(r, a));
    }
    case 'qcm': return QCM.filter((q) => chapitre(q.chapitre)).map((q) => (a) => qcm(q, a));
    case 'muscles': return lignesMuscles.map((l) => (a) => muscle(l, a));
    case 'ordre': return ORDRES.map((o) => () => ordre(o));
  }
}
export const compter = (genre: Genre, p: Portee) => reserve(genre, p).length;
export function tirer(genre: Genre, p: Portee, n: number, alea = Math.random): Question[] {
  return melanger(reserve(genre, p), alea).slice(0, n).map((f) => f(alea)).filter((q) => !('choix' in q) || q.choix.length > 1);
}
/** Examen blanc : deux tiers de QCM, un tiers de questions sur les muscles. */
export const examen = (n: number, alea = Math.random) => melanger([...tirer('qcm', PORTEE_LIBRE, Math.ceil((n * 2) / 3), alea), ...tirer('muscles', PORTEE_LIBRE, Math.floor(n / 3), alea)], alea);
/** Reconstruit une question à partir de sa clé, pour revoir ses erreurs. */
export function depuisCle(cle: string, alea = Math.random): Question | undefined {
  const i = cle.indexOf(':'), genre = cle.slice(0, i), id = cle.slice(i + 1);
  if (genre === 'localiser' || genre === 'identifier') { const s = PAR_ID.get(id); return s && (genre === 'localiser' ? localiser(s) : identifier(s, alea)); }
  if (genre === 'reperes' || genre === 'pointer') { const r = REPERES.find((x) => x.id === id); return r && (genre === 'reperes' ? repere : pointer)(r, alea); }
  if (genre === 'qcm') { const q = QCM.find((x) => x.id === id); return q && qcm(q, alea); }
  if (genre === 'muscles') { const l = lignesMuscles.find((x) => x.id === id); return l && muscle(l, alea); }
  if (genre === 'ordre') { const o = ORDRES.find((x) => x.id === id); return o && ordre(o); }
}
/** Les erreurs à reprendre, la plus ancienne d'abord. Une question retirée du cours depuis n'y est plus. */
export const aReprendre = (erreurs: Record<string, number>) => Object.keys(erreurs).filter((c) => depuisCle(c)).sort((a, b) => erreurs[a] - erreurs[b]);
