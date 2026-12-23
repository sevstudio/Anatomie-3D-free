import coursJson from '../donnees/cours.json';
import exercicesJson from '../donnees/exercices.json';
import fichesJson from '../donnees/fiches.json';
import reperesJson from '../donnees/reperes.json';
import structuresJson from '../donnees/structures.json';
import type { Carte, Chapitre, Fiche, IdRegion, IdSysteme, MiseEnOrdre, QuestionQcm, Repere, Structure } from './types';
import { grouper } from './grouper';

export const STRUCTURES = structuresJson as Structure[];
export const COURS = coursJson as Chapitre[];
export const QCM = exercicesJson.quiz as QuestionQcm[];
export const ORDRES = exercicesJson.ordres as MiseEnOrdre[];
export const CARTES = exercicesJson.cartes as unknown as Carte[];
export const FICHES = fichesJson.fiches as unknown as Record<string, Fiche[] | undefined>;
export const MENTIONS = fichesJson.mentions as unknown as Record<string, string[] | undefined>;

export const PAR_ID = new Map(STRUCTURES.map((s) => [s.id, s]));
// Un point qui porte le nom de sa structure n'est pas un repère.
export const REPERES = (reperesJson as unknown as Repere[]).filter((r) => r.fr !== PAR_ID.get(r.hote)?.fr).sort((a, b) => a.fr.localeCompare(b.fr, 'fr'));
export const REPERES_PAR_HOTE = grouper(REPERES, (r) => r.hote);
export const SECTIONS = new Map(COURS.flatMap((c) => c.sections.map((s) => [s.id, { ...s, chapitre: c }] as const)));

export const SYSTEMES: { id: IdSysteme; nom: string; couleur: string }[] = [
  { id: 'os', nom: 'Squelette', couleur: '#cdbf9e' },
  { id: 'articulations', nom: 'Articulations', couleur: '#8fb0b8' },
  { id: 'muscles', nom: 'Muscles', couleur: '#b4524a' },
  { id: 'fascias', nom: 'Fascias et bourses', couleur: '#c3b49e' },
  { id: 'arteres', nom: 'Artères', couleur: '#c8392f' },
  { id: 'veines', nom: 'Veines', couleur: '#3f6fb0' },
  { id: 'coeur', nom: 'Cœur', couleur: '#9c3a36' },
  { id: 'cerveau', nom: 'Encéphale et moelle', couleur: '#cf9d90' },
  { id: 'nerfs', nom: 'Nerfs', couleur: '#d1a52b' },
  { id: 'sens', nom: 'Organes des sens', couleur: '#5f8f9d' },
  { id: 'respiratoire', nom: 'Respiratoire', couleur: '#d08a84' },
  { id: 'digestif', nom: 'Digestif', couleur: '#b8764f' },
  { id: 'urinaire', nom: 'Urinaire', couleur: '#a8574b' },
  { id: 'genital', nom: 'Génital masculin', couleur: '#b97a77' },
  { id: 'femme', nom: 'Bassin et sein féminins', couleur: '#c77f86' },
  { id: 'endocrine', nom: 'Glandes endocrines', couleur: '#c98a3c' },
  { id: 'lymphe', nom: 'Lymphatique', couleur: '#5f9e5a' },
  { id: 'peau', nom: 'Peau et régions', couleur: '#d9ab8e' },
  { id: 'insertions', nom: 'Insertions musculaires', couleur: '#8a5aa0' },
];
export const NOM_SYSTEME = Object.fromEntries(SYSTEMES.map((s) => [s.id, s.nom])) as Record<IdSysteme, string>;

export const REGIONS: { id: IdRegion; nom: string }[] = [
  { id: 'tete', nom: 'Tête' }, { id: 'cou', nom: 'Cou' }, { id: 'thorax', nom: 'Thorax' }, { id: 'dos', nom: 'Dos' },
  { id: 'abdomen', nom: 'Abdomen' }, { id: 'bassin', nom: 'Bassin et périnée' }, { id: 'membre-superieur', nom: 'Membre supérieur' }, { id: 'membre-inferieur', nom: 'Membre inférieur' },
];
export const NOM_REGION = Object.fromEntries(REGIONS.map((r) => [r.id, r.nom])) as Record<IdRegion, string>;
export const COTES = { g: 'gauche', d: 'droite', '': '' } as const;
