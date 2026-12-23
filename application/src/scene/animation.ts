import { BASE } from '../etat/hote';
import { Matrix4, Quaternion, Vector3 } from 'three';

export type Image = number[]; // quaternion x y z w puis translation
export interface Mouvement {
  id: string; nom: string; articulation: string; groupe: string; amplitude: number; plan: string; axe: string; muscles: string[]; description: string;
  vue: 'face' | 'profil' | 'trois-quarts' | 'dos' | 'dessus'; cycle: boolean; angles: number[]; pistes: Record<string, Image[]>; boite: [[number, number, number], [number, number, number]];
}
export interface Animations { os: Record<string, string>; mouvements: Mouvement[] }
export interface Piece { piece: 'fixe' | 'mobile' | 'axe'; p: number[]; t: number[] }
export type Schemas = Record<string, { pieces: Piece[]; piste: Image[] }>;

const cache = new Map<string, Promise<unknown>>();
function lire<T>(f: string): Promise<T> {
  let p = cache.get(f);
  if (!p) { p = fetch(`${BASE}${f}`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); }); p.catch(() => cache.delete(f)); cache.set(f, p); }
  return p as Promise<T>;
}
export const chargerAnimations = () => lire<Animations>('animations.json');
export const chargerSchemas = () => lire<Schemas>('schemas.json');

const q0 = new Quaternion(), q1 = new Quaternion(), p0 = new Vector3(), p1 = new Vector3(), UN = new Vector3(1, 1, 1);
/** Transformation d'une piste au temps t (0 à 1). */
export function interpoler(piste: Image[], t: number, sortie = new Matrix4()) {
  const x = Math.min(Math.max(t, 0), 1) * (piste.length - 1), i = Math.min(Math.floor(x), piste.length - 2), k = x - i;
  q0.fromArray(piste[i]); q1.fromArray(piste[i + 1]); p0.fromArray(piste[i], 4); p1.fromArray(piste[i + 1], 4);
  return sortie.compose(p0.lerp(p1, k), q0.slerp(q1, k).normalize(), UN);
}
export function angle(angles: number[], t: number) {
  const x = Math.min(Math.max(t, 0), 1) * (angles.length - 1), i = Math.min(Math.floor(x), angles.length - 2);
  return angles[i] + (angles[i + 1] - angles[i]) * (x - i);
}
