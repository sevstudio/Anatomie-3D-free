import { useSyncExternalStore } from 'react';
const largeur = (px: number) => { const mq = matchMedia(`(max-width: ${px}px)`); return () => useSyncExternalStore((f) => { mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, () => mq.matches); };
/** Téléphone, et écran moyen où un seul panneau tient à côté du modèle. Mêmes seuils que styles.css. */
export const useEtroit = largeur(760), useMoyen = largeur(1180);
