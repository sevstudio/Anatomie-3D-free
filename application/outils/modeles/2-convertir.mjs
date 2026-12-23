// Allège, nomme et compresse les modèles pour l'application.
// node outils/modeles/2-convertir.mjs <brut z.bin/z.json> <dossier HRA .glb> <TA2.csv> <dossier IE-Map .vtk> <dossier OpenEar ALPHA/07_3D_Models .ply>
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { NOMS, HRA, OREILLE, OSSELETS } from './noms.mjs';
import { vaisseauxDuRein, bassinetDuRein } from './rein-vaisseaux.mjs';
import { couleur, hex } from './couleurs.mjs';

const [BRUT, DHRA, TA2, DOREILLE, DOPENEAR] = process.argv.slice(2);
const SORTIE = path.resolve(import.meta.dirname, '../../public/modeles');
const DONNEES = path.resolve(import.meta.dirname, '../../src/donnees');
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);

// --- Noms -----------------------------------------------------------------
const cle = (s) => s.toLowerCase().replace(/[()]/g, '').replace(/\*|'+$/g, '').replace(/\s+/g, ' ').trim();
const sansParentheses = (s) => s.replace(/\s*\([^)]*\)\s*$/, '');
const ta2 = new Map();
for (const l of fs.readFileSync(TA2, 'utf8').split(/\r?\n/)) {
  const [, en, la, fr] = l.replace(/^"|"$/g, '').split(';').map((x) => x?.replace(/^[.\s]+/, '').trim());
  if (!en || !fr) continue;
  for (const v of [en, sansParentheses(en), ...en.split(/\s*[|/]\s*/)]) if (!ta2.has(cle(v))) ta2.set(cle(v), [fr, la ?? '']);
}
for (const [k, v] of Object.entries(NOMS)) ta2.set(cle(k), v);
// Coquilles relevées dans la table source.
const COQUILLES = [[/métacrapien/g, 'métacarpien'], [/roisème/g, 'roisième'], [/scaphoîde/g, 'scaphoïde'], [/trapèzoïde/g, 'trapézoïde'], [/occulaire/g, 'oculaire'], [/Cristalin/g, 'Cristallin'], [/([Mm])oëlle/g, '$1oelle'], [/^Etrier/g, 'Étrier'], [/^E(?=pi|m)/g, 'É'], [/cunéïforme/g, 'cunéiforme'], [/os métatarsien/g, 'métatarsien'], [/inféfieure/g, 'inférieure'], [/cinquème/g, 'cinquième'], [/tendineurse/g, 'tendineuse'], [/\bFacia\b/g, 'Fascia'], [/Artculation/g, 'Articulation'], [/moëlle/g, 'moelle'], [/actéabulaire/g, 'acétabulaire'], [/hrochlée/g, 'rochlée'], [/\bartere/g, 'artère'], [/plaxus/g, 'plexus'], [/porotidien/g, 'parotidien'], [/teticule/g, 'testicule'], [/\btigone/g, 'trigone'], [/segement/g, 'segment'], [/rocesssus/g, 'rocessus'], [/intecond/g, 'intercond'], [/cérébrelleuse/g, 'cérébelleuse'], [/ombillic/g, 'ombilic'], [/oritofront/g, 'orbitofront'], [/\becaille/g, 'écaille'], [/Ecaille/g, 'Écaille'], [/\boesophag/g, 'œsophag'], [/Oesophag/g, 'Œsophag'], [/\bcoeliaque/g, 'cœliaque'], [/diaphragmique/g, 'diaphragmatique'], [/trapeziotrapezoïdal/g, 'trapéziotrapézoïdal'], [/trapezoïdo/g, 'trapézoïdo'], [/Trapezoïdo/g, 'Trapézoïdo'], [/scaphotriquetral/g, 'scaphotriquétral'], [/Musclé/g, 'Muscle'], [/\bilique/g, 'iliaque'], [/cléïdo/g, 'cléido'], [/intertransv\. lat\./g, 'intertransversaires latéraux'], [/métacarpophalang\./g, 'métacarpophalangiennes'], [/\bfléch\./g, 'fléchisseur'], [/poumon gau\./g, 'poumon gauche'], [/\bant\. du poumon/g, 'antérieure du poumon'], [/\((B|S)([IVX]+)\)/g, '($1 $2)'], [/premier doigt de pied/g, 'gros orteil'], [/doigt(s?) de pied/g, 'orteil$1'], [/ymphonoeud/g, 'ymphonœud'], [/fibullaire/g, 'fibulaire'], [/calcaneofib/g, 'calcanéofib'], [/^ARt/, 'Art'], [/multifides lombaire$/, 'multifides lombaires'], [/l'oeil/g, "l'œil"],
  [/\bCoeur/g, 'Cœur'], [/\bcoeur/g, 'cœur'], [/apicopost\.-poumon/g, 'apico-postérieure du poumon'], [/compartiment ant\. de l'avant bras/g, "compartiment antérieur de l'avant-bras"], [/^Artère digitales/g, 'Artères digitales'], [/'/g, '’'], [/\/ pelvis/g, ' / pelvis'], [/^\((.*)\)$/, '$1'], [/\s+/g, ' ']];
const maj = (s) => { s = COQUILLES.reduce((t, [a, b]) => t.replace(a, b), s).trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
const PROPRES = { atlas: 'Atlas (C1)', [cle('Posterior talofibular ligament')]: 'Ligament talofibulaire postérieur', axis: 'Axis (C2)', [cle('Flexor digiti minimi of foot')]: 'Court fléchisseur du petit orteil' };
const sansTrad = new Set();
const chercher = (base) => {
  for (const b of [base, sansParentheses(base)]) {
    const k = cle(b);
    const v = ta2.get(k) ?? ta2.get(k.replace(/s$/, '')) ?? ta2.get(k + 's');
    if (v) return v;
  }
};
function nommer(brut) {
  const base = brut.replace(/\.[a-z]\d*[a-z]?$/i, '').trim();
  let v = chercher(base);
  if (!v) { sansTrad.add(base); v = [base.replace(/[()]/g, ''), '']; }
  const premier = (s) => maj(s.split(/\s*\|\s*/)[0]);
  return { fr: PROPRES[cle(base)] ?? premier(v[0]), la: premier(v[1]), en: base.replace(/^\((.*)\)$/, '$1') };
}
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// --- Systèmes et régions ------------------------------------------------------
function systemeDe(s) {
  const c = new Set(s.collections), m = s.materiaux.join('|'), a = (...l) => l.some((x) => c.has(x));
  switch (s.systeme) {
    case 'muscles': return a('Fascia', 'Bursae', 'Tendon sheaths') || /^(Bursa|Fascia|Articular capsule)$/.test(m) ? 'fascias' : 'muscles';
    case 'vaisseaux': return a('Heart') && !a('Systemic arteries', 'Systemic veins') ? 'coeur' : a('Systemic veins') || /vein/i.test(s.nom) ? 'veines' : 'arteres';
    case 'nerfs': return /^(Eye|Iris|Cornea)/.test(m) || /Bulb of eye|Eyeball|\bear\b/i.test(s.parents.join('|')) ? 'sens' : /spinal cord/i.test(s.parents.join('|')) ? 'cerveau' : a('Central nervous system', 'Meninges', 'Brain') ? 'cerveau' : a('Sense organs', 'Eye*', 'Lacrimal apparatus', 'Auditory ossicles', 'Tympanic membrane') ? 'sens' : 'nerfs';
    case 'visceres': return a('Endocrine glands') || /pituitary|thyroid gland|suprarenal|pineal/i.test(s.nom) ? 'endocrine' : a('Respiratory system', 'Lungs', 'Bronchi') || s.nom === 'Epiglottis' ? 'respiratoire' : a('Urinary system') ? 'urinaire' : a("Genital systems'") ? 'genital' : 'digestif';
    case 'regions': return 'peau';
    default: return s.systeme;
  }
}
function regionDe(s, c) {
  const t = s.collections.join('|');
  if (/penis|Anal region|perineum|Genital/i.test(s.nom + t)) return 'bassin';
  if (/upper limb|hand|forearm|antebrachial|brachial region|cubital/i.test(t)) return 'membre-superieur';
  if (/lower limb|foot|thigh|\bleg\b|knee|gluteal/i.test(t)) return 'membre-inferieur';
  if (/\bHead\b|Cranium|Brain|Cerebrum|Teeth/.test(t)) return 'tete';
  if (/\bNeck\b|Cervical vert/.test(t)) return 'cou';
  const x = Math.abs(c[0]), y = c[1];
  if (/Thoracic vert|Lumbar vert/.test(t)) return 'dos';
  if (x < 0.07 && y > 0.7 && y < 0.9) return 'bassin';
  if (y > 1.5) return 'tete';
  if (y > 1.41 && x < 0.09) return 'cou';
  if (x > 0.17 && y > 0.7) return 'membre-superieur';
  if (y < 0.8 || (x > 0.13 && y < 0.95)) return 'membre-inferieur';
  if (/\bBack\b|Vertebral column|Thoracic vert|Lumbar vert/.test(t)) return 'dos';
  if (y > 1.17) return 'thorax';
  return y > 0.99 ? 'abdomen' : 'bassin';
}
// Écart maximal toléré à la simplification, en mètres.
const ECART = { muscles: 0.0005, insertions: 0.0009, coeur: 0.0003, sens: 0.00015, fascias: 0.0007, peau: 0.0008, os: 0.00035 };

// --- Lecture ------------------------------------------------------------------
const z = JSON.parse(fs.readFileSync(path.join(BRUT, 'z.json'), 'utf8'));
const zb = fs.readFileSync(path.join(BRUT, 'z.bin'));
const vue = (T, o, n) => new T(zb.buffer.slice(zb.byteOffset + o, zb.byteOffset + o + n * 4));
const DECHET = /^\?|\.[gt]$|\.j$/;
const cote = (nom) => (/\.[a-z]?\d*l$/i.test(nom) ? 'g' : /\.[a-z]?\d*r$/i.test(nom) ? 'd' : '');
const sources = [];
const gardees = z.structures.filter((s) => !DECHET.test(s.nom) && !s.materiaux.includes('Text'));
// Z-Anatomy ne range pas toujours les deux côtés d'une structure dans les mêmes collections : le côté gauche, mieux classé, fait foi.
const paire = (s) => s.systeme + '|' + s.nom.replace(/\.[a-z]?\d*[lr]$/i, '');
const classe = new Map(gardees.filter((s) => s.systeme !== 'insertions' && cote(s.nom) === 'g').map((s) => [paire(s), systemeDe(s)]));
for (const s of z.structures) {
  // Le jéjunum de Z-Anatomy occupe la place de tout l'intestin grêle : le HRA fournit jéjunum et iléum d'un même corps.
  if (DECHET.test(s.nom) || s.materiaux.includes('Text') || s.nom === 'Jejunum') continue;
  const sys = classe.get(paire(s)) ?? systemeDe(s);
  sources.push({
    nom: s.nom, sys, cote: cote(s.nom), noms: nommer(s.nom), s, parents: s.parents,
    lire() {
      const f = s.debut + s.sommets * 12;
      const m = vue(Uint32Array, f + s.triangles * 12, s.triangles);
      return { p: vue(Float32Array, s.debut, s.sommets * 3), t: vue(Uint32Array, f, s.triangles * 3), c: Array.from(m, (i) => couleur(sys, s.materiaux[i] ?? '', s.nom)) };
    },
  });
}

function lireGlb(f) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const acc = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
    const nb = a.count * { SCALAR: 1, VEC3: 3 }[a.type], o = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    if (v.byteStride && v.byteStride !== T.BYTES_PER_ELEMENT * 3) throw new Error('attributs entrelacés non gérés : ' + f);
    return new T(bin.buffer.slice(o, o + nb * T.BYTES_PER_ELEMENT));
  };
  return j.nodes.filter((x) => x.mesh != null).map((x) => ({ nom: x.name, ...fusionner(j.meshes[x.mesh].primitives.map((q) => ({ p: acc(q.attributes.POSITION), t: acc(q.indices) }))) }));
}
function fusionner(l) {
  const p = [], t = [];
  for (const n of l) { const d = p.length / 3; for (const v of n.p) p.push(v); for (const i of n.t) t.push(i + d); }
  return { p: Float32Array.from(p), t: Uint32Array.from(t) };
}
function bornes(...ps) {
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (const p of ps) for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < a[k]) a[k] = p[i]; if (p[i] > b[k]) b[k] = p[i]; }
  return [a, b];
}
{
  // Le HRA a un repère par sexe : l'homme est calé sur la position des reins de Z-Anatomy, la femme sur le bassin.
  const milieu = (b, i) => (b[0][i] + b[1][i]) / 2;
  const bz = bornes(...sources.filter((s) => /^(Hip bone\.[lr]|Sacrum)$/.test(s.nom)).map((s) => s.lire().p));
  const bf = bornes(...lireGlb(path.join(DHRA, 'pelvis-female.glb')).map((x) => x.p));
  const ech = (bz[1][0] - bz[0][0]) / (bf[1][0] - bf[0][0]);
  const femme = (p) => p.map((v, i) => (v - milieu(bf, i % 3)) * ech + milieu(bz, i % 3));
  const homme = (p) => p.map((v, i) => v + [0, 0.809, 0.009][i % 3]);
  // L'intestin grêle du HRA est étiré et aplati pour tenir entre la paroi et le côlon de Z-Anatomy.
  const grele = (p) => p.map((v, i) => [[-0.0617, -0.083, 1], [0.0998, 0.885, 0.81], [0.002, 0.014, 0.5]].map(([a, b, e]) => (v - a) * e + b)[i % 3]);
  console.log('échelle du bassin féminin', ech.toFixed(3));
  const GROUPE = { 'small-intestine-male': 'Intestin grêle', 'kidney-male': 'Rein', 'uterus-female': 'Utérus', 'fallopian-tube-female': 'Trompe utérine', 'mammary-gland-female': 'Sein', 'pelvis-female': 'Bassin féminin', 'urinary-bladder-female': 'Vessie', 'ovary-female': 'Ovaire' };
  for (const f of fs.readdirSync(DHRA).filter((f) => f.endsWith('.glb'))) {
    const k = Object.keys(HRA).find((k) => f.startsWith(k)); if (!k) continue;
    const sys = k === 'kidney-male' ? 'urinaire' : k === 'small-intestine-male' ? 'digestif' : 'femme', groupes = new Map();
    for (const n of lireGlb(path.join(DHRA, f))) {
      const r = HRA[k].find(([re]) => re.test(n.nom)); if (!r) continue;
      const c = k === 'urinary-bladder-female' ? '' : /_L(_|$)|left/i.test(n.nom) || /-left/.test(f) ? 'g' : /_R(_|$)|right/i.test(n.nom) || /-right/.test(f) ? 'd' : '';
      const g = r[1] + c; if (!groupes.has(g)) groupes.set(g, { r, c, l: [] }); groupes.get(g).l.push(n);
    }
    for (const { r, c, l } of groupes.values()) sources.push({
      nom: r[3], sys, cote: c, noms: { fr: r[1], la: r[2], en: r[3] }, groupe: GROUPE[k],
      lire() {
        const { p, t } = fusionner(l); return { p: (sys === 'femme' ? femme : sys === 'digestif' ? grele : homme)(p), t, c: Array(t.length / 3).fill(couleur(sys, k, r[3])) };
      },
    });
  }
  for (const c of ['left', 'right']) sources.push({
    nom: 'Renal pelvis', sys: 'urinaire', cote: c === 'left' ? 'g' : 'd', noms: { fr: 'Bassinet / pelvis rénal', la: 'Pelvis renalis', en: 'Renal pelvis' }, groupe: 'Rein', schema: true,
    lire() {
      const { p, t } = bassinetDuRein({ papilles: lireGlb(path.join(DHRA, `kidney-male-${c}.glb`)).filter((x) => /papilla/.test(x.nom)).map((x) => homme(x.p)), uretere: sources.find((s) => s.nom === `Ureter.${c[0]}`).lire().p });
      return { p, t, c: Array(t.length / 3).fill(couleur('urinaire', 'kidney-male', 'Renal pelvis')) };
    },
  });
  for (const cote of ['left', 'right']) for (const veine of [false, true]) {
    const nom = `Intrarenal ${veine ? 'veins' : 'arteries'} of ${cote} kidney`, Cote = cote === 'left' ? 'Left' : 'Right', sys = veine ? 'veines' : 'arteres';
    sources.push({
      nom, sys, cote: '', noms: nommer(nom), region: 'abdomen', schema: true, parents: [`${Cote} renal ${veine ? 'vein' : 'artery'}`],
      lire() {
        const rein = lireGlb(path.join(DHRA, `kidney-male-${cote}.glb`)).map((x) => ({ nom: x.nom, p: homme(x.p) }));
        const pyramides = rein.filter((x) => /pyramid/.test(x.nom)).map((x) => ({ pyramide: x.p, papille: rein.find((y) => new RegExp(`papilla.*_${x.nom.at(-1)}$`).test(y.nom)).p }));
        const re = veine ? new RegExp(`^${Cote} renal vein$`) : new RegExp(`^(Anterior|Posterior) branch of renal artery\\.${cote[0]}$`);
        // Le bout latéral du vaisseau de Z-Anatomy, là où il entre dans le rein.
        const departs = sources.filter((s) => s.s && re.test(s.nom)).flatMap((s) => { const p = s.lire().p, q = []; let m = 0; for (let i = 0; i < p.length; i += 3) m = Math.max(m, Math.abs(p[i])); for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) > m - (veine ? 0.002 : 0.02)) q.push([p[i], p[i + 1], p[i + 2]]); return q; });
        const { p, t } = vaisseauxDuRein({ pyramides, capsule: rein.find((x) => /capsule/.test(x.nom)).p, departs, veine });
        return { p, t, c: Array(t.length / 3).fill(couleur(sys, veine ? 'Vein' : 'Artery', nom)) };
      },
    });
  }
}

/** Maillage VTK binaire de 3D Slicer : sommets flottants gros-boutistes et triangles. */
function lireVtk(f) {
  const b = fs.readFileSync(f), ligne = (mot) => { const o = b.indexOf(mot); const fin = b.indexOf(10, o); return [+b.toString('latin1', o, fin).split(' ')[1], fin + 1]; };
  const [np, op] = ligne('POINTS '), [nt, ot] = ligne('POLYGONS '), p = new Float32Array(np * 3), t = new Uint32Array(nt * 3);
  for (let i = 0; i < p.length; i++) p[i] = b.readFloatBE(op + i * 4);
  for (let i = 0; i < nt; i++) { if (b.readInt32BE(ot + i * 16) !== 3) throw new Error('face non triangulaire : ' + f); for (let a = 0; a < 3; a++) t[i * 3 + a] = b.readInt32BE(ot + i * 16 + 4 + a * 4); }
  return { p, t };
}
// IE-Map décrit une oreille droite (axes droite, avant, haut, en mm). Elle est posée contre la base de l'étrier, puis reflétée à gauche.
for (const [fichiers, fr, la, en, groupe] of OREILLE) for (const c of ['d', 'g']) sources.push({
  nom: en, sys: 'sens', cote: c, noms: { fr, la, en }, groupe,
  lire() {
    const { p, t } = fusionner(fichiers.map((f) => lireVtk(path.join(DOREILLE, f + '.vtk')))), q = new Float32Array(p.length), s = c === 'd' ? 1 : -1;
    for (let i = 0; i < p.length; i += 3) { q[i] = s * (-0.0354 - p[i] / 1000); q[i + 1] = 1.5813 + p[i + 2] / 1000; q[i + 2] = -0.0077 + p[i + 1] / 1000; }
    if (c === 'g') for (let i = 0; i < t.length; i += 3) [t[i], t[i + 1]] = [t[i + 1], t[i]];
    return { p: q, t, c: Array(t.length / 3).fill(couleur('sens', 'oreille', en)) };
  },
});

/** Maillage PLY binaire : sommets x, y, z flottants et triangles. */
function lirePly(f) {
  const b = fs.readFileSync(f), fin = b.indexOf('end_header') + 11, h = b.toString('latin1', 0, fin), n = +h.match(/element vertex (\d+)/)[1], m = +h.match(/element face (\d+)/)[1];
  const p = new Float32Array(n * 3), t = new Uint32Array(m * 3), o = fin + n * 12;
  if (!/little_endian/.test(h) || b.length !== o + m * 13) throw new Error('PLY inattendu : ' + f);
  for (let i = 0; i < p.length; i++) p[i] = b.readFloatLE(fin + i * 4);
  for (let i = 0; i < m; i++) for (let a = 0; a < 3; a++) t[i * 3 + a] = b.readUInt32LE(o + i * 13 + 1 + a * 4);
  return { p, t };
}
// OpenEar, sujet ALPHA, oreille droite. Calée sur l'oreille interne d'IE-Map d'après les rampes de la cochlée et les canaux : écart médian de 0,2 mm.
const CALE = { c: [26.0538, 17.179, 33.6144], m: [[-0.0024228, -0.4334258, 0.901186], [0.9771088, -0.192733, -0.0900682], [0.2127262, 0.8803386, 0.4239711]], t: [-38.5121, 1579.8, -4.0481] };
const osselet = {};
for (const [fichier, nom, sys, materiau, groupe] of OSSELETS) for (const c of ['d', 'g']) sources.push({
  nom, sys, cote: c, noms: nommer(nom), groupe, region: 'tete',
  lire() {
    const { p, t } = lirePly(path.join(DOPENEAR, fichier + '.ply')), q = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) for (let a = 0; a < 3; a++) q[i + a] = (CALE.t[a] + CALE.m[a].reduce((s, v, k) => s + v * (p[i + k] - CALE.c[k]), 0)) / 1000;
    if (c === 'd') osselet[nom] = q;
    else { for (let i = 0; i < q.length; i += 3) q[i] = -q[i]; for (let i = 0; i < t.length; i += 3) [t[i], t[i + 1]] = [t[i + 1], t[i]]; }
    return { p: q, t, c: Array(t.length / 3).fill(couleur(sys, materiau, nom)) };
  },
});

// --- Traitement -----------------------------------------------------------------
const palette = [], pk = new Map();
const indiceCouleur = (c) => { const k = c.join(); if (!pk.has(k)) { pk.set(k, palette.length); palette.push(c); } return pk.get(k); };

function traiter(src) {
  const { p, t, c } = src.lire();
  // Normales lissées calculées sur la surface d'origine soudée, puis conservées après simplification.
  const id = new Map(), re = new Uint32Array(p.length / 3), P = [];
  for (let i = 0; i < re.length; i++) {
    const k = `${Math.round(p[i * 3] * 2e5)},${Math.round(p[i * 3 + 1] * 2e5)},${Math.round(p[i * 3 + 2] * 2e5)}`;
    let j = id.get(k);
    if (j === undefined) { id.set(k, (j = P.length / 3)); P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); }
    re[i] = j;
  }
  const N = new Float64Array(P.length), I = [], V = [], vk = new Map();
  for (let f = 0; f < t.length; f += 3) {
    const a = re[t[f]], b = re[t[f + 1]], d = re[t[f + 2]];
    if (a === b || b === d || a === d) continue;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const wx = P[d * 3] - P[a * 3], wy = P[d * 3 + 1] - P[a * 3 + 1], wz = P[d * 3 + 2] - P[a * 3 + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, ic = indiceCouleur(c[f / 3]);
    for (const v of [a, b, d]) {
      N[v * 3] += nx; N[v * 3 + 1] += ny; N[v * 3 + 2] += nz;
      const k = v * 256 + ic; let j = vk.get(k);
      if (j === undefined) { vk.set(k, (j = V.length)); V.push([v, ic]); }
      I.push(j);
    }
  }
  if (!I.length) return null;
  const pos = new Float32Array(V.length * 3);
  V.forEach(([v], i) => { for (let a = 0; a < 3; a++) pos[i * 3 + a] = P[v * 3 + a]; });
  const [mn, mx] = bornes(pos), taille = Math.max(...mx.map((v, i) => v - mn[i])) || 1e-4;
  let idx = Uint32Array.from(I);
  const [s] = MeshoptSimplifier.simplify(idx, pos, 3, 36, src.schema ? 0.00006 : Math.min(ECART[src.sys] ?? 0.0004, taille * 0.008), ['ErrorAbsolute']);
  if (s.length) idx = Uint32Array.from(s);
  const [ordre, nb] = MeshoptEncoder.reorderMesh(idx, true, true); // réindexe idx sur place
  const S = new ArrayBuffer(nb * 12), u16 = new Uint16Array(S), i8 = new Int8Array(S);
  ordre.forEach((n, o) => {
    if (n === 0xffffffff) return;
    const [v, ic] = V[o], l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1;
    for (let a = 0; a < 3; a++) {
      u16[n * 6 + a] = Math.round(((pos[o * 3 + a] - mn[a]) / taille) * 65535);
      i8[n * 12 + 8 + a] = Math.round((N[v * 3 + a] / l) * 127);
    }
    i8[n * 12 + 6] = ic;
  });
  return { sommets: new Uint8Array(S), nb, idx, mn, mx, taille, avant: t.length / 3 };
}

const systemes = {}, structures = new Map(), parSys = Map.groupBy(sources, (s) => s.sys);
fs.rmSync(SORTIE, { recursive: true, force: true });
fs.mkdirSync(SORTIE, { recursive: true }); fs.mkdirSync(DONNEES, { recursive: true });
const arr = (v) => +v.toFixed(5);
for (const [sys, liste] of parSys) {
  const so = [], ix = [], instances = []; let nv = 0, ni = 0, avant = 0;
  for (const s of liste) {
    const g = traiter(s); if (!g) continue;
    const centre = g.mn.map((v, i) => (v + g.mx[i]) / 2);
    const id = `${sys === 'insertions' ? 'ins-' : sys === 'femme' ? 'f-' : ''}${slug(s.noms.en)}`;
    if (!structures.has(id)) {
      const parents = (s.parents ?? []).map((p) => chercher(p)?.[0]).filter(Boolean).map((x) => maj(x.split('|')[0].trim()));
      const region = s.region ? s.region : !s.s ? (s.groupe === 'Sein' ? 'thorax' : s.groupe === 'Rein' || s.sys === 'digestif' ? 'abdomen' : s.sys === 'sens' ? 'tete' : 'bassin') : regionDe(s.s, centre);
      structures.set(id, { id, ...s.noms, sys, region, groupe: s.groupe ?? (/valve atrioventriculaire gauche/.test(s.noms.fr) ? 'Valve atrioventriculaire gauche' : parents.find((p) => p.toLowerCase() !== s.noms.fr.toLowerCase())) ?? '', ...(s.schema && { schema: true }) });
    }
    // Un même nom peut exister dans deux systèmes : l'instance renvoie à la première structure rencontrée.
    const role = sys === 'insertions' ? [/\.e\d*[lr]?$/.test(s.nom) || /^End/.test(s.s.materiaux[0] ?? '') ? 't' : 'o', slug(nommer(s.s.parents[0] ?? '').en)] : [];
    instances.push([id, s.cote, nv, g.nb, ni, g.idx.length, arr(g.taille), ...g.mn.map(arr), ...g.mx.map(arr), ...role]);
    so.push(g.sommets); ix.push(g.idx); nv += g.nb; ni += g.idx.length; avant += g.avant;
  }
  const I = new Uint32Array(ni); { let o = 0; for (const a of ix) { I.set(a, o); o += a.length; } }
  const ev = MeshoptEncoder.encodeVertexBuffer(Buffer.concat(so), nv, 12), ei = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(I.buffer), ni, 4);
  fs.writeFileSync(path.join(SORTIE, sys + '.bin'), Buffer.concat([ev, ei]));
  systemes[sys] = { sommets: nv, indices: ni, octetsSommets: ev.length, instances };
  console.log(sys.padEnd(14), String(liste.length).padStart(4), 'triangles', avant, '→', ni / 3, ((ev.length + ei.length) / 1e6).toFixed(2), 'Mo');
}
if (palette.length > 127) throw new Error('palette trop grande');

// Repères osseux posés par Z-Anatomy ; ceux des organes exclus (rein, oreille) sont écartés.
const reperes = [], perdus = new Set();
for (const r of z.reperes) {
  if (r.nom.startsWith('?') || /^(Kidney|Renal pelvis|Cochlea|Vestibule|Tympanic membrane|Malleus|Incus|Stapes)\b/.test(r.hote)) continue;
  const h = nommer(r.hote), hote = slug(h.en);
  if (!structures.has(hote)) { perdus.add(r.hote); continue; }
  const n = nommer(r.nom);
  reperes.push({ id: 'r-' + slug(n.en), ...n, hote, cote: cote(r.hote) || cote(r.nom), p: r.p.map(arr) });
}
// Les repères des osselets sont recalculés sur les os d'OpenEar, d'après leur définition anatomique.
{
  const pts = (n) => Array.from({ length: osselet[n].length / 3 }, (_, i) => [...osselet[n].subarray(i * 3, i * 3 + 3)]), M = pts('Malleus'), I = pts('Incus'), S = pts('Stapes');
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), moy = (l) => [0, 1, 2].map((a) => l.reduce((s, v) => s + v[a], 0) / l.length);
  const max = (l, f) => l.reduce((a, v) => (f(v) > f(a) ? v : a)), pres = (l, q) => max(l, (v) => -d(v, q)), entre = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const contact = (A, B) => pres(A, moy(A.map((v) => [d(v, pres(B, v)), v]).sort((x, y) => x[0] - y[0]).slice(0, 30).map((x) => x[1])));
  const tete = max(M, (v) => v[1]), ombilic = max(M, (v) => d(v, tete)), axe = (v) => { let s = 0, n = 0; for (let a = 0; a < 3; a++) { s += (v[a] - tete[a]) * (ombilic[a] - tete[a]); n += (ombilic[a] - tete[a]) ** 2; } return s / n; }, ecart = (v, a) => v[a] - entre(tete, ombilic, axe(v))[a], col = M.filter((v) => axe(v) > 0.3 && axe(v) < 0.65);
  const im = contact(I, M), is = contact(I, S), si = contact(S, I), platine = pres(S, moy([...S].sort((a, b) => d(b, si) - d(a, si)).slice(0, S.length / 4))), mi = S.filter((v) => Math.abs(d(v, si) / d(platine, si) - 0.5) < 0.15), corps = max(I.filter((v) => d(v, im) < 0.0035 && d(v, im) > 0.0015 && v[1] > im[1]), (v) => -v[0]);
  for (const [nom, hote, p] of [
    ['Head of malleus', 'Malleus', tete], ['Articular facet of head of malleus', 'Malleus', contact(M, I)], ['Neck of malleus', 'Malleus', pres(M, entre(tete, ombilic, 0.4))], ['Handle of malleus', 'Malleus', pres(M, entre(tete, ombilic, 0.8))],
    ['Lateral process of malleus', 'Malleus', max(col, (v) => -ecart(v, 0))], ['Anterior process of malleus', 'Malleus', max(col, (v) => ecart(v, 2))],
    ['Body of incus', 'Incus', corps], ['Articular facet for malleus', 'Incus', im], ['Long limb of incus', 'Incus', pres(I, entre(corps, is, 0.55))], ['Lenticular process of incus', 'Incus', is], ['Articular facet for stapes', 'Incus', max(I.filter((v) => d(v, is) < 0.0007), (v) => v[0])],
    ['Stapes', 'Stapes', pres(S, entre(si, platine, 0.12))], ['Articular facet of head of stapes', 'Stapes', si], ['Base of stapes', 'Stapes', platine], ['Anterior limb of stapes', 'Stapes', max(mi, (v) => v[2])], ['Posterior limb of stapes', 'Stapes', max(mi, (v) => -v[2])],
  ]) { const n = nommer(nom); reperes.push({ id: 'r-' + slug(n.en), ...n, hote: slug(hote), cote: 'd', p: p.map(arr) }); }
}
fs.writeFileSync(path.join(SORTIE, 'index.json'), JSON.stringify({ palette, systemes }));
fs.writeFileSync(path.join(DONNEES, 'structures.json'), JSON.stringify([...structures.values()]));
fs.writeFileSync(path.join(DONNEES, 'reperes.json'), JSON.stringify(reperes));
fs.writeFileSync(path.join(BRUT, 'sans-traduction.txt'), [...sansTrad].sort().join('\n'));
console.log(structures.size, 'structures', reperes.length, 'repères', palette.length, 'couleurs', Object.values(systemes).reduce((a, s) => a + s.indices / 3, 0), 'triangles');
console.log('sans traduction', sansTrad.size, '; repères sans hôte', [...perdus].join(', '));
