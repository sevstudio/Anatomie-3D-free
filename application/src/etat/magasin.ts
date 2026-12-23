import { useSyncExternalStore } from 'react';
import type { Portee } from '../noyau/exercices';
import type { SuiviCarte } from '../noyau/revision';
import type { IdRegion, IdSysteme } from '../noyau/types';
import { hote } from './hote';
import type { Camera } from '../scene/Scene3D';

export interface VueEnregistree { id: string; nom: string; date: number; systemes: IdSysteme[]; region: IdRegion | ''; masques: string[]; selection: string | null; mode: 'normal' | 'fantome' | 'isole'; camera: Camera }
export interface Score { date: number; genre: string; portee: string; bons: number; total: number; secondes: number }
export interface Reponse { juste: boolean; donnee: string; /** Trouvé, mais pas au premier essai. */ tardif?: boolean }
/** Le dernier quiz commencé, enregistré à chaque réponse pour pouvoir le reprendre. Fini quand n atteint le nombre de clés. */
export interface Seance { id: number; genre: string; portee: Portee; nombre: number; clavier: boolean; cles: string[]; n: number; reponses: (Reponse | null)[]; aides: number; secondes: number }
export interface Etat {
  version: 1;
  theme: 'auto' | 'clair' | 'sombre'; verre: boolean; latin: boolean; anglais: boolean; survol: boolean;
  favoris: string[]; notes: Record<string, string>; vues: VueEnregistree[];
  cartes: Record<string, SuiviCarte>; scores: Score[]; erreurs: Record<string, number>; reussites: Record<string, number>;
  jours: string[]; lus: string[]; vus: string[];
  /** dernier : adresse de la dernière fiche ou section ouverte. */
  seance: Seance | null; dernier: string;
}
const CLE = 'anatomie-3d';
export const VIDE: Etat = {
  version: 1, theme: 'auto', verre: true, latin: true, anglais: false, survol: true, favoris: [], notes: {}, vues: [], cartes: {}, scores: [], erreurs: {}, reussites: {}, jours: [], lus: [], vus: [], seance: null, dernier: '',
};

/** Complète une sauvegarde ancienne et refuse ce qui n'en est pas une. */
export function valider(brut: unknown): Etat {
  if (typeof brut !== 'object' || !brut || (brut as Etat).version !== 1) throw new Error('Ce fichier n’est pas une sauvegarde d’Anatomie 3D.');
  const res = { ...VIDE } as Record<string, unknown>;
  for (const [k, defaut] of Object.entries(VIDE)) {
    const v = (brut as Record<string, unknown>)[k];
    if (v !== undefined && typeof v === typeof defaut && Array.isArray(v) === Array.isArray(defaut) && v !== null) res[k] = v;
  }
  const s = res.seance as Partial<Seance> | null;
  if (s && !(Array.isArray(s.cles) && Array.isArray(s.reponses) && Array.isArray(s.portee?.systemes) && typeof s.n === 'number')) res.seance = null;
  return res as unknown as Etat;
}
function lire(): Etat {
  try { const s = hote.enregistrer ? hote.sauvegarde : localStorage.getItem(CLE); return s ? valider(JSON.parse(s)) : VIDE; } catch { return VIDE; }
}
let etat = lire();
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());
addEventListener('storage', (e) => { if (e.key === CLE) { etat = lire(); prevenir(); } });

/** Vrai si le navigateur refuse d'enregistrer (navigation privée, stockage plein). */
export let stockageEnPanne = false;
export function modifier(f: (e: Etat) => Partial<Etat>) {
  etat = { ...etat, ...f(etat) };
  try { const s = JSON.stringify(etat); if (hote.enregistrer) hote.enregistrer(s); else localStorage.setItem(CLE, s); stockageEnPanne = false; } catch { stockageEnPanne = true; }
  prevenir();
}
export const lireEtat = () => etat;
export const useEtat = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, lireEtat);

export const jourLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const bascule = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
export const basculerFavori = (id: string) => modifier((e) => ({ favoris: bascule(e.favoris, id) }));
export const marquerVu = (id: string) => modifier((e) => ({ dernier: `atlas/${id}`, vus: e.vus.includes(id) ? e.vus : [...e.vus, id] }));
export const noterSection = (id: string) => modifier(() => ({ dernier: `cours/${id}` }));
export const marquerLu = (id: string) => { if (!etat.lus.includes(id)) modifier((e) => ({ lus: [...e.lus, id] })); };
export const noterJour = () => { const j = jourLocal(); if (!etat.jours.includes(j)) modifier((e) => ({ jours: [...e.jours, j].slice(-400) })); };
export function noterReponse(cle: string, juste: boolean) {
  noterJour();
  modifier((e) => {
    const erreurs = { ...e.erreurs };
    if (juste) delete erreurs[cle]; else erreurs[cle] = Date.now();
    return { erreurs, reussites: juste ? { ...e.reussites, [cle]: (e.reussites[cle] ?? 0) + 1 } : e.reussites };
  });
}
/** Jours d'affilée jusqu'à aujourd'hui, ou jusqu'à hier si rien n'a encore été fait. */
export function serie(jours: string[], maintenant = new Date()) {
  const s = new Set(jours), d = new Date(maintenant); let n = 0;
  if (!s.has(jourLocal(d))) d.setDate(d.getDate() - 1);
  while (s.has(jourLocal(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
