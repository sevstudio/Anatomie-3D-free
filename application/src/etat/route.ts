import { useSyncExternalStore } from 'react';
import { hote } from './hote';

export interface Route { chemin: string[]; params: URLSearchParams }
/**
 * Sur téléphone, la route vit en mémoire et l'adresse de la page ne bouge jamais.
 * Changer le « # » y faisait recharger toute la page par la vue web : écran noir à chaque onglet.
 */
const pile = hote.base === undefined ? null : ['#/'], ecouteurs = new Set<() => void>();
const prevenir = () => ecouteurs.forEach((f) => f());
export const adresse = () => (pile ? pile[pile.length - 1] : location.hash);
export const suivreRoute = (f: () => void) => {
  if (pile) { ecouteurs.add(f); return () => { ecouteurs.delete(f); }; }
  addEventListener('hashchange', f); return () => removeEventListener('hashchange', f);
};
export function analyser(hash: string): Route {
  const [c, q] = hash.replace(/^#\/?/, '').split('?');
  return { chemin: c.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } }), params: new URLSearchParams(q) };
}
export const useRoute = () => analyser(useSyncExternalStore(suivreRoute, adresse));
export const aller = (h: string) => {
  if (!pile) { location.hash = h; return; }
  if (h !== adresse()) { pile.push(h); prevenir(); }
};
export const reculer = () => { if (!pile) history.back(); else if (pile.length > 1) { pile.pop(); prevenir(); } };
if (pile) document.addEventListener('click', (e) => {
  const lien = (e.target as Element).closest?.('a[href^="#/"]');
  if (lien) { e.preventDefault(); aller(lien.getAttribute('href')!); }
});
