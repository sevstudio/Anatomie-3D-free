/** Forme comparable : sans accents, minuscules, ligatures développées. */
export const normaliser = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, ' ').trim();

export function distance(a: string, b: string) {
  let prec = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const l = [i];
    for (let j = 1; j <= b.length; j++) l[j] = Math.min(l[j - 1] + 1, prec[j] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prec = l;
  }
  return prec[b.length];
}
const VIDES = new Set(['muscle', 'muscles', 'os', 'nerf', 'artere', 'veine', 'ligament', 'de', 'du', 'des', 'la', 'le', 'l', 'd', 'les', 'glande']);
const essentiel = (s: string) => normaliser(s.replace(/\([^)]*\)/g, ' ')).split(' ').filter((m) => !VIDES.has(m)).join('');

/** Réponse écrite au clavier : tolère les mots vides, les accents et environ une faute pour six lettres. L'autre nom donné entre parenthèses compte aussi. */
export function reponseJuste(saisie: string, attendus: string[]) {
  const s = essentiel(saisie);
  return s.length > 1 && attendus.flatMap((a) => [a, /\((?!bassin|motrice|sensitive)([^)]*)\)/.exec(a)?.[1] ?? '']).some((a) => { const c = essentiel(a); return c !== '' && distance(s, c) <= Math.floor(c.length / 6); });
}
