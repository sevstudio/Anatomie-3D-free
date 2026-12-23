import type { Instance, Modele } from './modeles';

export interface Impact { instance: Instance; distance: number; point: [number, number, number] }

/** Premier triangle touché par un rayon. Les boîtes englobantes écartent presque toutes les structures. */
export function lancerRayon(modeles: Iterable<Modele>, o: number[], d: number[], visible: (i: Instance) => boolean, portee = Infinity, decalage?: ((i: Instance) => number[] | null) | null): Impact | null {
  let meilleur = portee, trouve: Instance | null = null;
  const [dx, dy, dz] = d;
  for (const m of modeles) for (const s of m.instances) {
    let t0 = 0, t1 = meilleur;
    const dec = decalage?.(s), [ox, oy, oz] = dec ? [o[0] - dec[0], o[1] - dec[1], o[2] - dec[2]] : o, l = [ox, oy, oz];
    for (let a = 0; a < 3 && t0 <= t1; a++) {
      const inv = 1 / d[a]; let p = (s.min[a] - l[a]) * inv, q = (s.max[a] - l[a]) * inv;
      if (p > q) [p, q] = [q, p];
      if (p > t0) t0 = p; if (q < t1) t1 = q;
    }
    if (t0 > t1 || !visible(s)) continue;
    const { positions: P, indices: I } = m;
    for (let i = s.i0; i < s.i0 + s.ni; i += 3) {
      const a = (I[i] + s.v0) * 3, b = (I[i + 1] + s.v0) * 3, c = (I[i + 2] + s.v0) * 3;
      const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-14) continue;
      const tx = ox - P[a], ty = oy - P[a + 1], tz = oz - P[a + 2], u = (tx * px + ty * py + tz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (t > 1e-6 && t < meilleur) { meilleur = t; trouve = s; }
    }
  }
  return trouve && { instance: trouve, distance: meilleur, point: [o[0] + dx * meilleur, o[1] + dy * meilleur, o[2] + dz * meilleur] };
}
