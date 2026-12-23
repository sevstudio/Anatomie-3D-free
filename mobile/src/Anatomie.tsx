'use dom';
import { type ComponentType, type Ref, useEffect, useState } from 'react';
import { type DOMImperativeFactory, type DOMProps, useDOMImperativeHandle } from 'expo/dom';
import type { Hote } from '../../application/src/etat/hote';
import '../../application/src/styles.css';

/** Chargé avec l'application, une fois l'hôte posé. */
let nav: typeof import('../../application/src/etat/route') | undefined;

export interface Commandes extends DOMImperativeFactory { aller: (route: unknown) => void; chercher: () => void; retour: () => void }
interface Props {
  ref?: Ref<Commandes>; dom?: DOMProps;
  /** Bords de l'écran à éviter, en points. */
  haut: number; bas: number;
  /** La barre de navigation est dessinée par le téléphone : celle de la page se retire. */
  barreNative: boolean;
  /** Relue à chaque chargement : le téléphone peut recharger la page après l'avoir mise en veille. */
  lire: () => Promise<string | null>;
  enregistrer: (json: string) => Promise<void>;
  partager: (nom: string, type: string, base64: string) => Promise<void>;
  ouvrir: (adresse: string) => Promise<void>;
  changerPage: (route: string) => Promise<void>;
  changerTheme: (theme: string) => Promise<void>;
  changerPlein: (oui: boolean) => Promise<void>;
  /** Le premier écran est affiché : le téléphone retire son écran d'attente. */
  pret: () => Promise<void>;
}

export default function Anatomie({ ref, haut, bas, barreNative, lire, enregistrer, partager, ouvrir, changerPage, changerTheme, changerPlein, pret }: Props) {
  // L'application lit son hôte au chargement de ses modules : il doit donc être posé avant.
  const [App, setApp] = useState<ComponentType | null>(null);
  useEffect(() => { lire().catch(() => null).then((sauvegarde) => {
    const hote: Hote = { base: location.protocol === 'file:' ? './' : process.env.EXPO_BASE_URL || '/', sauvegarde, enregistrer, partager, theme: changerTheme, plein: changerPlein };
    Object.assign(globalThis, { anatomie3d: hote });
    nav = require('../../application/src/etat/route') as NonNullable<typeof nav>;
    setApp(() => require('../../application/src/App').App);
  }).catch((e) => { pret(); throw e; }); }, []); // une panne doit rester visible, pas cachée par l'attente
  useEffect(() => { if (App) requestAnimationFrame(() => requestAnimationFrame(() => { pret(); })); }, [App]);
  useDOMImperativeHandle(ref ?? null, () => ({
    aller: (route) => { nav?.aller(String(route)); },
    chercher: () => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true })); },
    retour: () => nav?.reculer(),
  }), []);
  useEffect(() => {
    const s = document.documentElement.style;
    s.setProperty('--sur-haut', `${haut}px`); s.setProperty('--sur-bas', `${bas}px`);
    document.documentElement.classList.toggle('barre-native', barreNative);
  }, [haut, bas, barreNative]);
  useEffect(() => {
    document.documentElement.lang = 'fr';
    const lien = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a');
      if (a && /^https?:/.test(a.getAttribute('href') ?? '')) { e.preventDefault(); ouvrir(a.href); }
    };
    document.addEventListener('click', lien);
    return () => document.removeEventListener('click', lien);
  }, []);
  useEffect(() => {
    if (!App || !nav) return;
    const { adresse, suivreRoute } = nav, page = () => { changerPage(adresse()); };
    page(); return suivreRoute(page);
  }, [App]);
  return App && <App />;
}
