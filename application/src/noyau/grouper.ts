/** Range une liste par clé. Remplace Map.groupBy, absent des iPhone sous iOS 16 et du début d'iOS 17. */
export function grouper<T, C>(liste: readonly T[], cle: (x: T) => C): Map<C, T[]> {
  const m = new Map<C, T[]>();
  for (const x of liste) { const c = cle(x), l = m.get(c); if (l) l.push(x); else m.set(c, [x]); }
  return m;
}
