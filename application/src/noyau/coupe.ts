import type { Instance, Modele } from '../scene/modeles';

export type Axe = 0 | 1 | 2; // x : sagittale, y : axiale, z : coronale
export interface Tranche { instance: Instance; couleur: [number, number, number]; boucles: number[][]; ouvertes: number[][] }

/** Coordonnées dans le plan : [horizontale, verticale]. Convention radiologique : la droite du patient est à gauche de l'image. */
export const PLANS: Record<Axe, [number, number, number, number]> = { 0: [2, -1, 1, 1], 1: [0, 1, 2, 1], 2: [0, 1, 1, 1] };

/** Intersection des modèles avec un plan perpendiculaire à un axe : contours fermés et lignes ouvertes. */
export function trancher(modeles: Modele[], axe: Axe, position: number): Tranche[] {
  const [h, sh, v, sv] = PLANS[axe], res: Tranche[] = [];
  const k = position + 1e-7; // évite les sommets posés exactement sur le plan
  for (const m of modeles) for (const s of m.instances) {
    if (s.min[axe] > k || s.max[axe] < k) continue;
    const P = m.positions, I = m.indices, soude = new Map<string, number>(), id = new Int32Array(s.nv);
    // Les sommets dupliqués aux changements de couleur sont ressoudés pour chaîner les contours.
    for (let i = 0; i < s.nv; i++) {
      const b = (s.v0 + i) * 3, c = `${Math.round(P[b] * 1e5)},${Math.round(P[b + 1] * 1e5)},${Math.round(P[b + 2] * 1e5)}`;
      const j = soude.get(c); if (j === undefined) { soude.set(c, i); id[i] = i; } else id[i] = j;
    }
    const voisins = new Map<number, number[]>(), pts = new Map<number, [number, number]>();
    let premier = -1;
    const point = (a: number, b: number) => {
      const i = Math.min(id[a], id[b]), j = Math.max(id[a], id[b]), cle = i * s.nv + j;
      if (!pts.has(cle)) {
        const A = (s.v0 + i) * 3, B = (s.v0 + j) * 3, t = (k - P[A + axe]) / (P[B + axe] - P[A + axe]);
        pts.set(cle, [sh * (P[A + h] + t * (P[B + h] - P[A + h])), sv * (P[A + v] + t * (P[B + v] - P[A + v]))]);
      }
      return cle;
    };
    for (let t = s.i0; t < s.i0 + s.ni; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2];
      const da = P[(s.v0 + a) * 3 + axe] > k, db = P[(s.v0 + b) * 3 + axe] > k, dc = P[(s.v0 + c) * 3 + axe] > k;
      if (da === db && db === dc) continue;
      if (premier < 0) premier = a;
      const seul = da === db ? c : da === dc ? b : a, [x, y] = seul === a ? [b, c] : seul === b ? [a, c] : [a, b];
      const p = point(seul, x), q = point(seul, y);
      if (p === q) continue;
      voisins.get(p)?.push(q) ?? voisins.set(p, [q]); voisins.get(q)?.push(p) ?? voisins.set(q, [p]);
    }
    if (!voisins.size) continue;
    const boucles: number[][] = [], ouvertes: number[][] = [];
    const suivre = (depart: number) => {
      const l: number[] = []; let c = depart, ferme = false;
      for (;;) {
        l.push(...pts.get(c)!);
        const n = voisins.get(c)!, suivant = n.pop();
        if (suivant === undefined) break;
        const r = voisins.get(suivant)!; r.splice(r.indexOf(c), 1);
        c = suivant;
        if (c === depart) { ferme = true; break; }
      }
      if (l.length < 4) return;
      // Un organe creux maillé avec un petit trou donne un contour presque fermé : on le referme.
      let long = 0; for (let i = 2; i < l.length; i += 2) long += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]);
      (ferme || (l.length > 16 && Math.hypot(l[0] - l[l.length - 2], l[1] - l[l.length - 1]) < long * 0.12) ? boucles : ouvertes).push(l);
    };
    for (const [p, n] of voisins) if (n.length === 1) suivre(p);
    for (const [p, n] of voisins) while (n.length) suivre(p);
    const c = (s.v0 + premier) * 4;
    res.push({ instance: s, couleur: [m.couleurs[c], m.couleurs[c + 1], m.couleurs[c + 2]], boucles, ouvertes });
  }
  return res;
}
export function dansBoucles(boucles: number[][], x: number, y: number) {
  let dedans = false;
  for (const b of boucles) for (let i = 0, j = b.length - 2; i < b.length; j = i, i += 2) {
    if (b[i + 1] > y !== b[j + 1] > y && x < ((b[j] - b[i]) * (y - b[i + 1])) / (b[j + 1] - b[i + 1]) + b[i]) dedans = !dedans;
  }
  return dedans;
}
export const aire = (boucles: number[][]) => boucles.reduce((t, b) => { let a = 0; for (let i = 0, j = b.length - 2; i < b.length; j = i, i += 2) a += b[j] * b[i + 1] - b[i] * b[j + 1]; return t + Math.abs(a) / 2; }, 0);
