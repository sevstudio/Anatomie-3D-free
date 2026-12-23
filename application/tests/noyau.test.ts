import { beforeAll, describe, expect, it } from 'vitest';
import { distance, normaliser, reponseJuste } from '../src/noyau/texte';
import { JOUR, reviser } from '../src/noyau/revision';
import { aReprendre, compter, depuisCle, examen, type Genre, PORTEE_LIBRE, SYSTEMES_QUIZ, tirer } from '../src/noyau/exercices';
import { aire, dansBoucles, trancher } from '../src/noyau/coupe';
import { chercher } from '../src/noyau/recherche';
import { CARTES, COURS, FICHES, PAR_ID, REPERES, SECTIONS, STRUCTURES } from '../src/noyau/donnees';
import { grouper } from '../src/noyau/grouper';
import { analyser } from '../src/etat/route';
import type { Modele } from '../src/scene/modeles';

describe('texte', () => {
  it('ignore accents, casse et ligatures', () => { expect(normaliser('Œsophage – Épiglotte')).toBe('oesophage epiglotte'); expect(distance('tibia', 'tibla')).toBe(1); });
  it('tolère une petite faute, pas un autre nom', () => {
    expect(reponseJuste('deltoide', ['Muscle deltoïde'])).toBe(true);
    expect(reponseJuste('sterno cleido mastoidien', ['Muscle sterno-cléido-mastoïdien'])).toBe(true);
    expect(reponseJuste('ulna', ['Radius'])).toBe(false); expect(reponseJuste('muscle', ['Muscle deltoïde'])).toBe(false); expect(reponseJuste('', ['Ulna'])).toBe(false);
    expect(reponseJuste('grand os', ['Capitatum (grand os)'])).toBe(true); expect(reponseJuste('bassin feminin', ['Ovaire (bassin féminin)'])).toBe(false);
  });
});
describe('révision espacée', () => {
  it('allonge les intervalles quand on sait, recommence quand on oublie', () => {
    let s = reviser(undefined, 'su', 0); const l = [s.intervalle];
    for (let i = 0; i < 12; i++) { s = reviser(s, 'su', 0); l.push(s.intervalle); }
    expect(l).toEqual([...l].sort((a, b) => a - b)); expect(l.at(-1)).toBe(365); expect(s.echeance).toBe(365 * JOUR);
    expect(reviser(s, 'oublie', 0).echeance).toBe(600_000); expect(reviser(undefined, 'difficile', 0).intervalle).toBe(1);
  });
});
describe('quiz', () => {
  const tout = { ...PORTEE_LIBRE, systemes: SYSTEMES_QUIZ }, genres: Genre[] = ['localiser', 'identifier', 'reperes', 'pointer', 'qcm', 'muscles', 'ordre'];
  it.each(genres)('%s : choix distincts, bonne réponse présente, clé retrouvable', (g) => {
    expect(compter(g, tout)).toBeGreaterThan(10);
    for (const q of tirer(g, tout, 150)) {
      if ('choix' in q) { expect(new Set(q.choix).size).toBe(q.choix.length); expect(q.choix[q.bonne]).toBeTruthy(); }
      if (q.genre === 'identifier') expect(q.choix[q.bonne]).toBe(q.structure.fr);
      if (q.genre === 'reperes') expect(q.choix[q.bonne]).toBe(q.repere.fr);
      if (q.genre === 'pointer') { expect(q.points.filter((p) => p.fr === q.repere.fr)).toEqual([q.repere]); expect(q.points.length).toBeGreaterThan(2); }
      const r = depuisCle(q.cle); expect(r?.cle).toBe(q.cle);
      if (r && 'choix' in r && 'choix' in q) expect(r.choix[r.bonne]).toBe(q.choix[q.bonne]);
    }
  });
  it('compose un examen du bon nombre de questions', () => { expect(examen(60)).toHaveLength(60); expect(new Set(examen(60).map((q) => q.cle)).size).toBe(60); });
  it('muscles : aucune proposition ne contient la bonne réponse sous une autre forme', () => {
    const nu = (s: string) => normaliser(s.replace(/\([^)]*\)/g, ' '));
    for (const q of tirer('muscles', tout, 400)) if ('choix' in q) expect(new Set(q.choix.map(nu)).size).toBe(q.choix.length);
  });
  it('commence par les structures du cours', () => {
    const p = { ...PORTEE_LIBRE, tout: false }; expect(compter('identifier', p)).toBeLessThan(compter('identifier', PORTEE_LIBRE)); expect(compter('pointer', p)).toBeGreaterThan(20);
    expect(compter('localiser', { ...p, systemes: ['fascias'] })).toBe(compter('localiser', { ...PORTEE_LIBRE, systemes: ['fascias'] }));
  });
  it('ne garde que les erreurs dont la question existe encore', () => { expect(aReprendre({ 'qcm:absent': 1, 'localiser:clavicle': 3, 'identifier:clavicle': 2 })).toEqual(['identifier:clavicle', 'localiser:clavicle']); });
  it('oublie une clé inconnue', () => { expect(depuisCle('qcm:absent')).toBeUndefined(); expect(depuisCle('n’importe quoi')).toBeUndefined(); });
});
describe('coupe', () => {
  it('tranche un cube en un carré', () => {
    const P = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].flatMap((z) => [x, y, z])));
    const I = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];
    const m = { positions: new Float32Array(P), indices: new Uint16Array(I), couleurs: new Uint8Array(32), instances: [{ v0: 0, nv: 8, i0: 0, ni: 36, min: [0, 0, 0], max: [1, 1, 1] }] } as unknown as Modele;
    for (const axe of [0, 1, 2] as const) {
      const [t] = trancher([m], axe, 0.5); expect(t.boucles).toHaveLength(1); expect(t.ouvertes).toHaveLength(0); expect(aire(t.boucles)).toBeCloseTo(1, 4);
      const x = axe === 0 ? -0.5 : 0.5; expect(dansBoucles(t.boucles, x, 0.5)).toBe(true); expect(dansBoucles(t.boucles, x + 2, 0.5)).toBe(false);
    }
    expect(trancher([m], 1, 2)).toEqual([]);
  });
});
describe('contenu', () => {
  it('trouve une structure sans accent, un repère et une section', () => {
    expect(chercher('femur')[0].titre).toMatch(/fémur/i); expect(chercher('grand trochanter').some((r) => r.type === 'repere')).toBe(true); expect(chercher('')).toEqual([]);
  });
  it('n’a que des liens valides', () => {
    expect(REPERES.filter((r) => r.hote && !PAR_ID.has(r.hote))).toEqual([]);
    expect(CARTES.filter((c) => !SECTIONS.has(c.section) || (c.structure && !PAR_ID.has(c.structure)))).toEqual([]);
    expect(Object.entries(FICHES).filter(([id, f]) => !PAR_ID.has(id) || f!.some((x) => !SECTIONS.has(x.section)))).toEqual([]);
    const liens = COURS.flatMap((c) => c.sections.flatMap((s) => [...s.html.matchAll(/href="#\/(cours|atlas)\/([^"?]+)/g)].map((m) => [m[1], decodeURIComponent(m[2])])));
    expect(liens.filter(([t, id]) => (t === 'cours' ? !SECTIONS.has(id) && !COURS.some((c) => c.id === id) : !PAR_ID.has(id)))).toEqual([]);
    expect(new Set(STRUCTURES.map((s) => s.id)).size).toBe(STRUCTURES.length);
  });
  it('lit les adresses', () => { const r = analyser('#/atlas/f%C3%A9mur?repere=a'); expect(r.chemin).toEqual(['atlas', 'fémur']); expect(r.params.get('repere')).toBe('a'); expect(analyser('#/%E0%A4%A').chemin).toHaveLength(1); });
});
describe('sauvegarde', () => {
  let m: typeof import('../src/etat/magasin'), t: typeof import('../src/noyau/trophees');
  beforeAll(async () => {
    const d = new Map<string, string>();
    Object.assign(globalThis, { addEventListener: () => {}, localStorage: { getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, v: string) => d.set(k, v) } });
    m = await import('../src/etat/magasin'); t = await import('../src/noyau/trophees');
  });
  it('refuse un fichier étranger et ignore les champs abîmés', () => {
    expect(() => m.valider({})).toThrow(); expect(() => m.valider(null)).toThrow();
    const e = m.valider({ version: 1, favoris: 'x', latin: false, notes: null }); expect(e.favoris).toEqual([]); expect(e.notes).toEqual({}); expect(e.latin).toBe(false);
  });
  it('propose toujours une suite, le quiz commencé d’abord', async () => {
    const { aFaire, aLire } = await import('../src/etat/suite'), seance = { id: 1, genre: 'qcm', portee: PORTEE_LIBRE, nombre: 2, clavier: false, cles: ['a', 'b'], n: 1, reponses: [], aides: 3, secondes: 0 };
    expect(aFaire(m.VIDE, 0).map((t) => t.id)).toEqual(['atlas', 'cours', 'quiz']);
    expect(aFaire({ ...m.VIDE, seance, vus: ['clavicle'], dernier: 'atlas/clavicle' }, 0).map((t) => t.id)).toEqual(['seance', 'fiche', 'cours', 'quiz']);
    expect(aFaire({ ...m.VIDE, seance: { ...seance, n: 2 }, lus: [...SECTIONS.keys()], vus: ['x'] }, 0).map((t) => t.id)).toEqual(['quiz']);
    const l = COURS[0].sections; expect(aLire({ ...m.VIDE, lus: [l[0].id], dernier: `cours/${l[0].id}` })?.id).toBe(l[1].id);
    expect(m.valider({ version: 1, seance: { cles: 'x' } }).seance).toBeNull(); expect(m.valider({ version: 1, seance }).seance).toEqual(seance);
  });
  it('compte les jours d’affilée', () => { const j = new Date(2026, 2, 2); expect(m.serie(['2026-02-27', '2026-02-28', '2026-03-01'], j)).toBe(3); expect(m.serie(['2026-02-27'], j)).toBe(0); });
  it('retire une erreur une fois corrigée', () => { m.noterReponse('qcm:x', false); expect(m.lireEtat().erreurs['qcm:x']).toBeGreaterThan(0); m.noterReponse('qcm:x', true); expect(m.lireEtat().erreurs).toEqual({}); });
  it('calcule les trophées sur un état vide', () => { for (const x of t.trophees(m.VIDE)) { expect(x.fait).toBe(0); expect(x.total).toBeGreaterThan(0); } });
});

it('grouper range par clé, dans l’ordre d’arrivée', () => {
  expect([...grouper([3, 1, 4, 6], (n) => n % 2)]).toEqual([[1, [3, 1]], [0, [4, 6]]]);
});
