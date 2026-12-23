export function melanger<T>(liste: readonly T[], alea = Math.random): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
