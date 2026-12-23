// Convertit le cours du coffre (03 Anatomie) en JSON pour l'application.
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { COFFRE, lireNotes, tableaux } from './coffre.mjs';
import { ALIAS } from './alias.mjs';

const DONNEES = path.resolve(import.meta.dirname, '../src/donnees');
const structures = JSON.parse(fs.readFileSync(path.join(DONNEES, 'structures.json'), 'utf8'));
const notes = lireNotes(path.join(COFFRE, '03 Anatomie'));
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sections = notes.filter((n) => n.props.type === 'section'), chapitres = notes.filter((n) => n.props.type === 'chapitre');
const route = new Map([...sections.map((n) => [n.nom, `#/cours/${slug(n.nom)}`]), ...chapitres.map((n) => [n.nom, `#/cours/${slug(n.nom)}`])]);
const sansLiens = (t) => t.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\*\*|\*/g, '');
const echap = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function html(texte) {
  const md = echap(texte).replace(/\\\|/g, '&#124;')
    .replace(/\[\[([^\]|&]+)(?:(?:\||&#124;)([^\]]*))?\]\]/g, (_, c, a) => (route.has(c.trim()) ? `[${a ?? c}](${route.get(c.trim())})` : a ?? c))
    .replace(/^> \[!(\w+)\] ?(.*)\n((?:>.*\n?)*)/gm, (_, type, titre, corps) => `<aside class="encart ${type}"><strong>${titre || type}</strong><p>${marked.parseInline(corps.replace(/^> ?/gm, '').trim())}</p></aside>\n\n`);
  return marked.parse(md).replace(/<table>/g, '<div class="defile"><table>').replace(/<\/table>/g, '</table></div>');
}
const corps = (n) => n.texte.replace(/^\s*# .*\n/, '').replace(/\n---\n[\s\S]*$/, '').trim();

const cours = chapitres.sort((a, b) => a.props.chapitre - b.props.chapitre).map((c) => ({
  id: slug(c.nom), titre: c.nom, intro: sansLiens(corps(c).split('\n## ')[0].trim()),
  sections: sections.filter((s) => s.props.chapitre === c.props.chapitre).sort((a, b) => a.props.ordre - b.props.ordre)
    .map((s) => ({ id: slug(s.nom), titre: s.props.titre, html: html(corps(s)), texte: sansLiens(corps(s)).replace(/[|#>-]+/g, ' ').replace(/\s+/g, ' ') })),
}));

const quiz = [], ordres = [];
for (const n of notes.filter((n) => n.props.type === 'quiz')) for (const [id, question, props, reponse, explication] of tableaux(n.texte)[0].lignes) {
  const choix = sansLiens(props).split(/\s*·\s*(?=[A-F]\. )/).map((p) => p.replace(/^[A-F]\. /, ''));
  const bonne = 'ABCDEF'.indexOf(reponse);
  if (choix.length < 2 || !choix[bonne]) throw new Error(`Question ${id} mal formée dans « ${n.nom} »`);
  quiz.push({ id, chapitre: n.nom.replace('Quiz - ', ''), question: sansLiens(question).replace(/ (?=[:;?!])/g, '\u00a0'), choix, bonne, explication: sansLiens(explication) });
}
for (const n of notes.filter((n) => n.props.type === 'quiz-ordre')) for (const [id, consigne, ordre, explication] of tableaux(n.texte)[0].lignes) ordres.push({ id, consigne, etapes: ordre.split(/\s*>\s*/), explication });

// --- Rapprochement des lignes de tableaux et des structures 3D ------------------------
const cle = (s) => slug(sansLiens(s).replace(/\([^)]*\)/g, ' ')).replace(/^(muscles?|os|nerfs?|arteres?|ligaments?|veines?|glandes?)-(?:(?:du|de-la|de-l|des|de|d|la|le|l)-)?/, '')
  .replace(/fessier/g, 'gluteal').replace(/lombaires?/g, 'lombal').replace(/^(moyen|petit|grand)-gluteal/, '$1-gluteal').replace(/-/g, '');
const GENRES = [[/artere|branche/, 'arteres'], [/veine/, 'veines'], [/muscle/, 'muscles'], [/nerf/, 'nerfs'], [/(^|-)os(-|$)/, 'os'], [/ligament/, 'articulations']];
const parCle = new Map();
for (const s of structures) if (!['insertions', 'peau'].includes(s.sys)) for (const k of new Set(s.fr.includes('(bassin féminin)') ? [slug(s.fr)] : [cle(s.fr), slug(s.fr)])) parCle.set(k, [...(parCle.get(k) ?? []), s]);
const parId = new Map(structures.map((s) => [s.id, s]));
/** Colonnes qui ne nomment jamais une structure : le plan frontal ou le lobe frontal ne sont pas l'os frontal. */
const PAS_UNE_STRUCTURE = /^(plan|terme|lobe|hernie|articulation)/;
function trouver(nom, colonne) {
  if (PAS_UNE_STRUCTURE.test(slug(colonne))) return [];
  const k = cle(nom), genre = [slug(nom), slug(colonne)].map((t) => GENRES.find(([re]) => re.test(t))?.[1]).find(Boolean);
  const alias = /^(muscle|os|glande|element|vertebre|artere|veine|ligament|organe|region)/.test(slug(colonne)) && ALIAS[k];
  if (alias) return alias.map((id) => { if (!parId.has(id)) throw new Error(`Alias inconnu : ${id}`); return id; });
  // Sans genre connu (muscle, nerf…), seul le nom complet fait foi : « frontal » est aussi un plan.
  const l = genre ? (parCle.get(k) ?? []).filter((s) => s.sys === genre) : parCle.get(slug(sansLiens(nom).replace(/\([^)]*\)/g, ' '))) ?? [];
  return l.map((s) => s.id);
}
const fiches = {}, cartes = [], orphelines = [];
for (const c of cours) for (const s of c.sections) {
  const n = sections.find((x) => slug(x.nom) === s.id);
  for (const t of tableaux(n.texte)) {
    const recto = slug(t.colonnes[0]) === 'n' ? 1 : 0;
    for (const l of t.lignes) {
      const infos = t.colonnes.map((x, i) => [x, sansLiens(l[i] ?? '')]).filter(([, v], i) => i !== recto && v);
      const nom = sansLiens(l[recto]), ids = trouver(l[recto], t.colonnes[recto]);
      let id = `${s.id}/${slug(nom)}`;
      while (cartes.some((c) => c.id === id)) id += '-bis';
      cartes.push({ id, section: s.id, chapitre: c.id, type: t.colonnes[recto], recto: nom, verso: infos, structure: ids[0] });
      for (const id of ids) (fiches[id] ??= []).push({ section: s.id, nom, infos });
      if (!ids.length) orphelines.push(`${t.colonnes[recto]} : ${nom}`);
    }
  }
}
// Sections qui citent une structure : nom complet, au moins huit lettres, en limite de mot.
const mentions = {};
const textes = cours.flatMap((c) => c.sections.map((s) => [s.id, '-' + slug(s.texte) + '-']));
for (const s of structures) {
  if (s.sys === 'insertions') continue;
  const nom = slug(s.fr.replace(/\((?!bassin)[^)]*\)/g, ' ')), k = new Set([nom, nom.replace(/^(muscle|os|glande)-/, '')].filter((x) => x.length >= 6));
  const l = textes.filter(([, t]) => [...k].some((x) => t.includes('-' + x + '-'))).map(([id]) => id);
  if (l.length) mentions[s.id] = l.slice(0, 6);
}
fs.writeFileSync(path.join(DONNEES, 'cours.json'), JSON.stringify(cours));
fs.writeFileSync(path.join(DONNEES, 'exercices.json'), JSON.stringify({ quiz, ordres, cartes }));
fs.writeFileSync(path.join(DONNEES, 'fiches.json'), JSON.stringify({ fiches, mentions }));
console.log(`${cours.length} chapitres, ${textes.length} sections, ${quiz.length} questions, ${ordres.length} mises en ordre, ${cartes.length} cartes, ${Object.keys(fiches).length} structures avec fiche, ${Object.keys(mentions).length} citées`);
if (process.argv.includes('--orphelines')) console.log(orphelines.join('\n'));
