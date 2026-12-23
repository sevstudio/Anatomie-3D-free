// Répétition espacée, d'après SM-2 simplifié : trois réponses possibles, intervalles en jours.
export interface SuiviCarte { intervalle: number; facilite: number; echeance: number }
export type Note = 'oublie' | 'difficile' | 'su';
export const JOUR = 86_400_000;

export function reviser(s: SuiviCarte | undefined, note: Note, maintenant: number): SuiviCarte {
  const { intervalle, facilite } = s ?? { intervalle: 0, facilite: 2.3 };
  if (note === 'oublie') return { intervalle: 0, facilite: Math.max(1.3, facilite - 0.2), echeance: maintenant + 10 * 60_000 };
  const f = note === 'difficile' ? Math.max(1.3, facilite - 0.1) : facilite + 0.05;
  const i = intervalle < 1 ? (note === 'su' ? 2 : 1) : Math.max(intervalle + (note === 'su' ? 1 : 0), Math.round(intervalle * (note === 'su' ? f : 1.2)));
  const borne = Math.min(i, 365);
  return { intervalle: borne, facilite: f, echeance: maintenant + borne * JOUR };
}
