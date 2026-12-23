import { CARTES, COURS, PAR_ID } from '../noyau/donnees';
import { aReprendre } from '../noyau/exercices';
import type { Etat } from './magasin';
import { nomPortee, NOM_GENRE } from './seance';

export interface Tache { id: 'seance' | 'atlas' | 'cartes' | 'erreurs' | 'fiche' | 'cours' | 'quiz'; titre: string; texte: string; bouton: string; lien: string }

export const cartesDues = (e: Etat, maintenant: number) => CARTES.filter((c) => e.cartes[c.id] && e.cartes[c.id].echeance <= maintenant);
const s = (n: number) => (n > 1 ? 's' : '');

/** La section à lire : celle qui est ouverte, sinon la suivante, sinon la première non lue. */
export function aLire(e: Etat) {
  const l = COURS.flatMap((c) => c.sections.map((x) => ({ ...x, chapitre: c.titre }))), i = l.findIndex((x) => `cours/${x.id}` === e.dernier || (!e.dernier.startsWith('cours/') && x.id === e.lus.at(-1)));
  const nonLue = (x: (typeof l)[number]) => !e.lus.includes(x.id);
  return l.slice(Math.max(0, i)).find(nonLue) ?? l.find(nonLue);
}
/** Ce que l'étudiant peut faire maintenant, le plus utile d'abord. Jamais vide. */
export function aFaire(e: Etat, maintenant: number): Tache[] {
  const l: Tache[] = [], q = e.seance, dues = cartesDues(e, maintenant).length, erreurs = aReprendre(e.erreurs).length, lire = aLire(e);
  const fiche = e.dernier.startsWith('atlas/') ? PAR_ID.get(e.dernier.slice(6)) : undefined;
  if (q && q.n < q.cles.length) l.push({ id: 'seance', titre: `Quiz en cours : ${NOM_GENRE[q.genre]}`, texte: `${nomPortee(q)}. Question ${q.n + 1} sur ${q.cles.length}.`, bouton: 'Reprendre', lien: '#/quiz/seance' });
  if (dues) l.push({ id: 'cartes', titre: `${dues} carte${s(dues)} à revoir`, texte: 'C’est le bon moment pour ne pas les oublier.', bouton: 'Réviser', lien: '#/quiz/cartes' });
  if (erreurs) l.push({ id: 'erreurs', titre: `${erreurs} question${s(erreurs)} à reprendre`, texte: 'Une bonne réponse la retire de la liste.', bouton: 'M’entraîner', lien: '#/quiz/erreurs' });
  if (!e.vus.length) l.push({ id: 'atlas', titre: 'Découvrir le squelette', texte: 'Faites tourner le modèle et touchez un os : sa fiche s’ouvre.', bouton: 'Ouvrir l’atlas', lien: '#/atlas?sys=os' });
  if (fiche) l.push({ id: 'fiche', titre: fiche.fr, texte: 'Dernière fiche ouverte.', bouton: 'Revoir en 3D', lien: `#/${e.dernier}` });
  if (lire) l.push({ id: 'cours', titre: `Lire : ${lire.titre}`, texte: `Cours, ${lire.chapitre}.`, bouton: 'Ouvrir le cours', lien: `#/cours/${lire.id}` });
  l.push({ id: 'quiz', titre: 'Choisir un quiz', texte: 'Sur le modèle 3D ou sur le cours.', bouton: 'Voir les quiz', lien: '#/quiz' });
  return l;
}
