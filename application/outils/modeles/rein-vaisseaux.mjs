// Vaisseaux du rein construits pour l'application : aucun modèle libre trouvé.
// Schéma : ils suivent les pyramides du Human Reference Atlas, dans l'ordre réel (segmentaires, interlobaires, arquées, interlobulaires).
const plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), moins = (a, b) => plus(a, b, -1), pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unite = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, dist = (a, b) => Math.hypot(...moins(a, b));
const points = (p) => Array.from({ length: p.length / 3 }, (_, i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]);
const milieu = (l) => l.reduce((a, v) => plus(a, v, 1 / l.length), [0, 0, 0]);
const proche = (l, q) => l.reduce((a, v) => (dist(v, q) < dist(a, q) ? v : a));

/** Tube fermé qui passe par les points, avec un rayon à chaque bout. */
export function tube(sortie, pts, r0, r1, cotes = 10) {
  const L = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    for (let k = 0; k < 6; k++) { const t = k / 6; L.push(b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  }
  L.push(pts.at(-1));
  const d0 = sortie.p.length / 3; let n;
  L.forEach((c, i) => {
    const dir = unite(moins(L[Math.min(i + 1, L.length - 1)], L[Math.max(i - 1, 0)]));
    n = n ? unite(plus(n, dir, -pt(n, dir))) : unite(croix(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const b = croix(dir, n), r = r0 + ((r1 - r0) * i) / (L.length - 1);
    for (let k = 0; k < cotes; k++) { const a = (k / cotes) * 2 * Math.PI; sortie.p.push(...plus(plus(c, n, r * Math.cos(a)), b, r * Math.sin(a))); }
    if (i) for (let k = 0; k < cotes; k++) { const A = d0 + (i - 1) * cotes + k, B = d0 + (i - 1) * cotes + ((k + 1) % cotes); sortie.t.push(A, B, A + cotes, B, B + cotes, A + cotes); }
  });
  const fin = d0 + (L.length - 1) * cotes;
  for (let k = 1; k < cotes - 1; k++) sortie.t.push(d0, d0 + k + 1, d0 + k, fin, fin + k, fin + k + 1);
}

/** pyramides : [{ pyramide, papille }], sommets à plat ; departs : points du vaisseau déjà présent dans l'atlas. */
export function vaisseauxDuRein({ pyramides, capsule, departs, veine }) {
  const sortie = { p: [], t: [] }, surface = points(capsule), e = veine ? 1.35 : 1, jeu = veine ? 0.0011 : 0.0008;
  const P = pyramides.map(({ pyramide, papille }) => { const v = points(pyramide), a = milieu(points(papille)), c = milieu(v); return { v, a, c, d: unite(moins(c, a)) }; }).sort((x, y) => x.c[1] - y.c[1]);
  // Trois troncs veineux, ou des artères segmentaires qui partent chacune de la branche la plus proche.
  const sinus = milieu(P.map((x) => x.a)), troncs = veine ? [0, 1, 2].map((i) => milieu(P.slice(Math.floor((i * P.length) / 3), Math.floor(((i + 1) * P.length) / 3)).map((x) => x.a)).map((v, j) => v * 0.55 + sinus[j] * 0.45)) : [];
  for (const t of troncs) { const d = proche(departs, sinus); tube(sortie, [d, plus(d, moins(sinus, d), 0.5), t], 0.0024, 0.0016); }
  P.forEach((x, i) => {
    const voisin = P[veine ? i - 1 : i + 1] ?? P[veine ? i + 1 : i - 1], vers = moins(voisin.c, x.c), s = unite(plus(vers, x.d, -pt(vers, x.d))), u = croix(x.d, s);
    const loc = x.v.map((q) => { const r = moins(q, x.a); return [pt(r, x.d), pt(r, s), pt(r, u)]; }), h = Math.max(...loc.map((q) => q[0]));
    const flanc = (f) => Math.max(0.001, ...loc.filter((q) => Math.abs(q[0] - f * h) < 0.14 * h && Math.abs(q[2]) < 0.005).map((q) => q[1])) + jeu;
    const cote = veine ? 0.0013 : -0.0009; // la veine longe l'artère, sans la recouvrir
    const monde = (a, b, c) => plus(plus(plus(x.a, x.d, a), s, b), u, c + cote);
    const toit = (b, c) => Math.max(0.55 * h, ...loc.filter((q) => Math.hypot(q[1] - b, q[2] - c) < 0.0035).map((q) => q[0])) + jeu;
    const bas = monde(-0.0015, flanc(0.1), 0), dep = veine ? proche(troncs, bas) : proche(departs, bas);
    const w = flanc(0.75), coin = monde(0.8 * h, w, 0);
    tube(sortie, [dep, plus(plus(dep, moins(bas, dep), 0.6), x.d, -0.002), bas], 0.0014 * e, 0.0009 * e); // segmentaire
    tube(sortie, [bas, monde(0.4 * h, flanc(0.4), 0), coin], 0.0009 * e, 0.0007 * e); // interlobaire
    const large = Math.max(...loc.map((q) => Math.abs(q[2]))) * 0.7, arc = [0.75, 0.5, 0.25, 0, -0.25, -0.5].map((k) => [k * w, 0]), travers = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((k) => [0.4 * w, k * large]);
    const sur = ([b, c]) => monde(toit(b, c), b, c);
    tube(sortie, [coin, ...arc.map(sur)], 0.0007 * e, 0.0004 * e); tube(sortie, travers.map(sur), 0.0004 * e, 0.0004 * e); // arquées
    for (const q of [...arc, ...travers.filter((_, k) => k !== 3)]) { // interlobulaires, vers la capsule
      const o = sur(q), n = proche(surface, plus(o, x.d, 0.006)), r = moins(n, o); if (Math.hypot(...r) < 0.002) continue;
      tube(sortie, [o, plus(o, r, 0.35), plus(o, r, 0.7)], 0.00035 * e, 0.00022 * e, 6);
    }
  });
  return { p: Float32Array.from(sortie.p), t: Uint32Array.from(sortie.t) };
}

/** Surface lisse autour de cônes arrondis [a, b, ra, rb] fondus entre eux (« surface nets » sur une grille de pas h). */
export function fondre(cones, h = 0.0006, k = 0.0007) {
  const mn = [0, 1, 2].map((a) => Math.min(...cones.flatMap(([p, q, r, s]) => [p[a] - r, q[a] - s])) - 4 * h), n = [0, 1, 2].map((a) => Math.ceil((Math.max(...cones.flatMap(([p, q, r, s]) => [p[a] + r, q[a] + s])) + 4 * h - mn[a]) / h));
  const champ = (q) => { let s = 0; for (const [a, b, ra, rb] of cones) { const d = moins(b, a), u = Math.min(1, Math.max(0, pt(moins(q, a), d) / pt(d, d))); s += Math.exp(-(dist(q, plus(a, d, u)) - ra - (rb - ra) * u) / k); } return -k * Math.log(s + 1e-300); };
  const id = (x, y, z) => x + n[0] * (y + n[1] * z), F = new Float64Array(n[0] * n[1] * n[2]), S = new Map(), p = [], t = [];
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) F[id(x, y, z)] = champ([mn[0] + x * h, mn[1] + y * h, mn[2] + z * h]);
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) { // un sommet par cellule traversée
    const m = [0, 0, 0]; let c = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const A = [x + (a & 1), y + ((a >> 1) & 1), z + (a >> 2)], B = [x + ((a | b) & 1), y + (((a | b) >> 1) & 1), z + ((a | b) >> 2)], u = F[id(...A)], v = F[id(...B)]; if (u < 0 === v < 0) continue; const w = u / (u - v); for (let i = 0; i < 3; i++) m[i] += A[i] + (B[i] - A[i]) * w; c++; }
    if (c) { S.set(id(x, y, z), p.length / 3); p.push(...m.map((v, i) => mn[i] + (v / c) * h)); }
  }
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) for (let a = 0; a < 3; a++) { // deux triangles par arête traversée
    const e = [0, 0, 0]; e[a] = 1; const u = F[id(x, y, z)] < 0, v = F[id(x + e[0], y + e[1], z + e[2])] < 0; if (u === v) continue;
    const b = [0, 0, 0], c = [0, 0, 0]; b[(a + 1) % 3] = 1; c[(a + 2) % 3] = 1;
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => S.get(id(x - i * b[0] - j * c[0], y - i * b[1] - j * c[1], z - i * b[2] - j * c[2]))); if (!u) q.reverse();
    t.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  return { p: Float32Array.from(p), t: Uint32Array.from(t) };
}

/** Bassinet : petits calices sur les papilles, trois grands calices, puis un entonnoir jusqu'à l'uretère. Schématique. */
export function bassinetDuRein({ papilles, uretere }) {
  const U = points(uretere), A = papilles.map((p) => milieu(points(p))).sort((x, y) => x[1] - y[1]);
  // L'embouchure de l'uretère regarde en haut et en dehors : on en prend le bord, son centre et son rayon.
  const e = unite([Math.sign(A[0][0]), 1, 0]), haut = Math.max(...U.map((q) => pt(q, e))), bord = U.filter((q) => pt(q, e) > haut - 0.0058), u = milieu(bord), r = 0.88 * milieu(bord.map((q) => [dist(q, u), 0, 0]))[0];
  const mix = (a, b, k) => plus(a, moins(b, a), k), c = mix(milieu(A), u, 0.5), cones = [[mix(milieu(A), u, 0.35), c, 0.0045, 0.0055], [c, u, 0.0055, r], [u, plus(u, e, -0.006), r, 0.0035]];
  for (const i of [0, 1, 2]) {
    const l = A.slice(Math.floor((i * A.length) / 3), Math.floor(((i + 1) * A.length) / 3)), g = mix(milieu(l), c, 0.62); cones.push([c, g, 0.0038, 0.002]);
    for (const a of l) cones.push([g, mix(g, a, 0.65), 0.0015, 0.0011], [mix(g, a, 0.65), a, 0.0011, 0.003]);
  }
  return fondre(cones);
}
