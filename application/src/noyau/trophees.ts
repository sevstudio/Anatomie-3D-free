import type { Etat } from '../etat/magasin';
import { serie } from '../etat/magasin';
import { COURS } from './donnees';

export interface Trophee { id: string; nom: string; but: string; fait: number; total: number }
const somme = (o: Record<string, number>, prefixe: string) => Object.keys(o).filter((k) => k.startsWith(prefixe)).length;

export const trophees = (e: Etat): Trophee[] => [
  { id: 'curieux', nom: 'Première dissection', but: 'Ouvrir 10 fiches de structure', fait: e.vus.length, total: 10 },
  { id: 'explorateur', nom: 'Explorateur', but: 'Ouvrir 150 fiches de structure', fait: e.vus.length, total: 150 },
  { id: 'osteologue', nom: 'Ostéologue', but: 'Reconnaître 60 repères', fait: somme(e.reussites, 'reperes:') + somme(e.reussites, 'pointer:'), total: 60 },
  { id: 'oeil', nom: 'Œil exercé', but: 'Localiser 100 structures', fait: somme(e.reussites, 'localiser:'), total: 100 },
  { id: 'nomenclature', nom: 'Nomenclature', but: 'Identifier 100 structures', fait: somme(e.reussites, 'identifier:'), total: 100 },
  { id: 'myologue', nom: 'Myologue', but: 'Répondre juste à 80 questions sur les muscles', fait: somme(e.reussites, 'muscles:'), total: 80 },
  { id: 'theorie', nom: 'Théorie acquise', but: 'Répondre juste à 80 QCM', fait: somme(e.reussites, 'qcm:'), total: 80 },
  { id: 'sansfaute', nom: 'Sans faute', but: 'Finir un quiz de 10 questions ou plus sans erreur', fait: e.scores.some((s) => s.total >= 10 && s.bons === s.total) ? 1 : 0, total: 1 },
  { id: 'examen', nom: 'Prêt pour l’épreuve', but: 'Obtenir 80 % à un examen blanc', fait: Math.max(0, ...e.scores.filter((s) => s.genre === 'examen').map((s) => Math.round((s.bons / s.total) * 100))), total: 80 },
  { id: 'assidu', nom: 'Assidu', but: 'Travailler 7 jours d’affilée', fait: serie(e.jours), total: 7 },
  { id: 'lecteur', nom: 'Lecteur', but: 'Lire toutes les sections du cours', fait: e.lus.length, total: COURS.reduce((a, c) => a + c.sections.length, 0) },
  { id: 'memoire', nom: 'Mémoire longue', but: 'Avoir 100 cartes revues à plus de 7 jours', fait: Object.values(e.cartes).filter((c) => c.intervalle > 7).length, total: 100 },
];
