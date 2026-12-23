import { lazy } from 'react';

/** Écrans chargés à la demande. L'application mobile prend tous.web.ts à la place : Expo ne sait pas découper du code situé hors de son dossier. */
export const Atlas = lazy(() => import('./Atlas').then((m) => ({ default: m.Atlas })));
export const Entrainement = lazy(() => import('./Entrainement').then((m) => ({ default: m.Entrainement })));
export const Coupes = lazy(() => import('./Coupes').then((m) => ({ default: m.Coupes })));
export const Animations = lazy(() => import('./Animations').then((m) => ({ default: m.Animations })));
export const Cours = lazy(() => import('./Cours').then((m) => ({ default: m.Cours })));
export const Espace = lazy(() => import('./Espace').then((m) => ({ default: m.Espace })));
