export type IdSysteme =
  | 'os' | 'articulations' | 'muscles' | 'fascias' | 'arteres' | 'veines' | 'coeur' | 'cerveau' | 'nerfs' | 'sens'
  | 'respiratoire' | 'digestif' | 'urinaire' | 'genital' | 'femme' | 'endocrine' | 'lymphe' | 'peau' | 'insertions';
export type IdRegion = 'tete' | 'cou' | 'thorax' | 'dos' | 'abdomen' | 'bassin' | 'membre-superieur' | 'membre-inferieur';
export type Cote = 'g' | 'd' | '';

export interface Structure { id: string; fr: string; la: string; en: string; sys: IdSysteme; region: IdRegion; groupe: string; schema?: true }
export interface Repere { id: string; fr: string; la: string; en: string; hote: string; cote: Cote; p: [number, number, number] }
export interface Section { id: string; titre: string; html: string; texte: string }
export interface Chapitre { id: string; titre: string; intro: string; sections: Section[] }
export interface QuestionQcm { id: string; chapitre: string; question: string; choix: string[]; bonne: number; explication: string }
export interface MiseEnOrdre { id: string; consigne: string; etapes: string[]; explication: string }
export interface Carte { id: string; section: string; chapitre: string; type: string; recto: string; verso: [string, string][]; structure?: string }
export interface Fiche { section: string; nom: string; infos: [string, string][] }
