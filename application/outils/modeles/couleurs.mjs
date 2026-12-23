// Palette anatomique de l'application, déduite du système et du matériau d'origine.
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const SYSTEME = {
  os: '#e6dcc6', articulations: '#c9d3d6', muscles: '#b4524a', fascias: '#d9cdbd', arteres: '#c8392f', veines: '#3f6fb0', coeur: '#b5453f',
  cerveau: '#dcae9f', nerfs: '#e0b53c', sens: '#dfe3e2', lymphe: '#5f9e5a', respiratoire: '#d99a94', digestif: '#cf8f6b', urinaire: '#a8574b',
  genital: '#cf8a86', endocrine: '#c98a3c', peau: '#d9ab8e', insertions: '#cf4a40', femme: '#cf8a86',
};
// [système(s) ou null, motif sur le matériau, couleur] — première règle qui convient.
const MATERIAU = [
  [null, /^Tendon/, '#e3d8c4'],
  [['os', 'articulations'], /Cartilage/, '#a9c9d6'],
  [null, /Cartilage/, '#c5d6dc'],
  [null, /^Teeth-roots/, '#dccfae'],
  [null, /^Teeth/, '#f3efe4'],
  [null, /^(Bone|Suture|Dentine|pelvis)/, '#e6dcc6'],
  [null, /^Ligament/, '#cdd6cf'],
  [null, /Articular capsule/, '#d6cdb8'],
  [null, /^Bursa/, '#8fb7c9'],
  [null, /^Fat/, '#e8cf86'],
  [null, /^Pulmonary artery/, '#4f74ad'],
  [null, /^Pulmonary vein/, '#c9483e'],
  [null, /^Artery/, '#c8392f'],
  [null, /^Vein/, '#3f6fb0'],
  [null, /^White matter/, '#efe6da'],
  [null, /^LCR/, '#7fb4d6'],
  [null, /^Nucleus \(efferent/, '#c7695b'],
  [null, /^Nucleus \(afferent/, '#5b8fc7'],
  [null, /^Nucleus/, '#b98a86'],
  [null, /^Brain-Inner/, '#cf9d90'],
  [null, /^Frontal lobe/, '#dba08f'],
  [null, /^Parietal lobe/, '#d9b48c'],
  [null, /^Temporal lobe/, '#c7a3b4'],
  [null, /^Occipital lobe/, '#a9b3cc'],
  [null, /^(Limbic lobe|Insula)/, '#a7bfae'],
  [null, /^Cerebellum/, '#c69a7f'],
  [null, /^Iris/, '#4d7d8f'],
  [null, /^Cornea/, '#cfe0e6'],
  [null, /^Eye/, '#f2f1ec'],
  [null, /^Mucosa/, '#d98b83'],
  [null, /^(Gallbladder|Ductus)/, '#7d9a4b'],
  [null, /^Peritoneum/, '#e2c98d'],
  [null, /^Lung/, '#dba39c'],
  [null, /^Intestine/, '#d8a083'],
  [['digestif', 'sens'], /^Gland/, '#d6ab78'],
  [null, /^Black/, '#4a3a31'],
  [null, /^Nail/, '#efd2c4'],
  [null, /^Bronchi/, '#c7d3d4'],
  [null, /^Fascia/, '#ddd3c4'],
];
const NOM = [
  [/liver|hepat/i, '#94473b'], [/spleen/i, '#7e3b48'], [/pyramid/i, '#b5594d'], [/cortex/i, '#a3493f'], [/papilla/i, '#d58f7d'],
  [/column/i, '#c57a68'], [/ureter|bladder|hilum/i, '#dcb583'], [/fat of breast/i, '#ead596'], [/^ovary/i, '#e3c3a4'], [/areola|nipple/i, '#a8665a'], [/lactiferous/i, '#e7b06a'],
];

export function couleur(sys, materiau, nom) {
  if (sys === 'insertions') return hex(/^End/i.test(materiau) || /\.e\d*[lr]?$/.test(nom) ? '#3f78c4' : SYSTEME.insertions);
  const m = MATERIAU.find(([s, re]) => (!s || s.includes(sys)) && re.test(materiau));
  if (m) return hex(m[2]);
  if (materiau === 'oreille') return hex(/duct$|limb/i.test(nom) && !/cochlear/i.test(nom) ? '#7fa9d1' : /ampulla/i.test(nom) ? '#4f7fb8' : /utricle/i.test(nom) ? '#7fb685' : /saccule/i.test(nom) ? '#d9b94f' : /tympani/i.test(nom) ? '#d9b48c' : /vestibuli/i.test(nom) ? '#b98a86' : /duct/i.test(nom) ? '#4fb0b8' : '#c9a0c0');
  const viscere = ['digestif', 'lymphe', 'urinaire', 'femme'].includes(sys) && NOM.find(([re]) => re.test(nom));
  return hex(viscere ? viscere[1] : SYSTEME[sys]);
}
