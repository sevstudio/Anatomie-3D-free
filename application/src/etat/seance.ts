import { NOM_REGION, NOM_SYSTEME } from '../noyau/donnees';
import { aReprendre, examen, type Genre, PORTEE_LIBRE, tirer } from '../noyau/exercices';
import { lireEtat, modifier, type Seance } from './magasin';
import { aller } from './route';

export const NOM_GENRE: Record<string, string> = {
  localiser: 'Localiser', identifier: 'Identifier', pointer: 'Pointer un repère', reperes: 'Nommer un repère', qcm: 'QCM', muscles: 'Muscles', ordre: 'Mise en ordre', examen: 'Examen blanc', erreurs: 'Erreurs à reprendre',
};
export const EN_3D = ['localiser', 'identifier', 'pointer', 'reperes'];
export const nomPortee = ({ genre, portee, cles }: Seance) =>
  EN_3D.includes(genre) ? `${portee.systemes.map((s) => NOM_SYSTEME[s]).join(', ')}${portee.region && `, ${NOM_REGION[portee.region]}`}`
    : genre === 'qcm' ? portee.chapitre || 'Tout le programme' : `${cles.length} question${cles.length > 1 ? 's' : ''}`;

type Depart = Pick<Seance, 'genre' | 'nombre'> & Partial<Pick<Seance, 'portee' | 'clavier'>>;
/** Tire les questions, les enregistre et ouvre le quiz. */
export function commencer({ genre, nombre, portee = PORTEE_LIBRE, clavier = false }: Depart) {
  const cles = genre === 'erreurs' ? aReprendre(lireEtat().erreurs).slice(0, nombre) : (genre === 'examen' ? examen(nombre) : tirer(genre as Genre, portee, nombre)).map((q) => q.cle);
  if (!cles.length) { aller(`#/quiz/${genre}`); return; }
  modifier(() => ({ seance: { id: Date.now(), genre, portee, nombre, clavier, cles, n: 0, reponses: [], aides: 3, secondes: 0 } }));
  aller('#/quiz/seance');
}
export const QUIZ_RAPIDE: Depart = { genre: 'identifier', nombre: 5, portee: { ...PORTEE_LIBRE, tout: false } };
