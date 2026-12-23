import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { hote, telecharger as lireFichier } from '../etat/hote';
import { lireEtat, modifier, serie, stockageEnPanne, useEtat, valider, VIDE } from '../etat/magasin';
import type { Route } from '../etat/route';
import { NOM_GENRE } from '../etat/seance';
import { COURS, PAR_ID, SECTIONS } from '../noyau/donnees';
import { grouper } from '../noyau/grouper';
import { trophees } from '../noyau/trophees';
import { BoutonIcone, Choix, Jauge, telecharger } from '../ui/commun';

const ONGLETS = [['progression', 'Progression'], ['favoris', 'Favoris'], ['vues', 'Vues'], ['reglages', 'Réglages'], ['credits', 'Sources']] as const;
const date = (d: number) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

export function Espace({ route }: { route: Route }) {
  const page = route.chemin[1] ?? 'progression';
  useEffect(() => { document.querySelector('.onglets [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [page]);
  return (
    <div className="page espace">
      <h1>Mon espace</h1>
      <nav className="onglets" aria-label="Mon espace">{ONGLETS.map(([id, nom]) => <a key={id} href={`#/espace/${id}`} aria-current={page === id ? 'page' : undefined}>{nom}</a>)}</nav>
      {stockageEnPanne && <p className="encart warning" role="alert">Le navigateur refuse d’enregistrer vos données. Quittez la navigation privée ou libérez de l’espace.</p>}
      {page === 'favoris' && <Favoris />}{page === 'vues' && <Vues />}{page === 'progression' && <Progression />}{page === 'reglages' && <Reglages />}{page === 'credits' && <Credits />}
    </div>
  );
}
function Favoris() {
  const { favoris, notes } = useEtat();
  const structures = favoris.map((id) => PAR_ID.get(id)).filter((s) => !!s), sections = favoris.filter((f) => f.startsWith('cours:')).map((f) => SECTIONS.get(f.slice(6))).filter((s) => !!s), ecrites = Object.entries(notes).filter(([id]) => PAR_ID.has(id));
  return <>
    <section><h2>Structures</h2>{structures.length ? <ul className="liens">{structures.map((s) => <li key={s.id}><a href={`#/atlas/${s.id}`}>{s.fr}</a></li>)}</ul> : <p className="vide">Touchez l’étoile d’une fiche pour la retrouver ici. <a href="#/atlas">Ouvrir l’atlas</a></p>}</section>
    {sections.length > 0 && <section><h2>Sections du cours</h2><ul className="liens">{sections.map((s) => <li key={s.id}><a href={`#/cours/${s.id}`}>{s.titre}</a> <small>{s.chapitre.titre}</small></li>)}</ul></section>}
    <section><h2>Notes</h2>{ecrites.length ? <ul className="corrections">{ecrites.map(([id, t]) => <li key={id}><h3><a href={`#/atlas/${id}`}>{PAR_ID.get(id)!.fr}</a></h3><p className="pre">{t}</p></li>)}</ul> : <p className="vide">Les notes écrites en bas d’une fiche s’affichent ici.</p>}</section>
  </>;
}
function Vues() {
  const { vues } = useEtat();
  if (!vues.length) return <p className="vide">Dans l’atlas, « Plus » puis « Enregistrer cette vue » garde l’angle, les systèmes et les structures masquées. <a href="#/atlas">Ouvrir l’atlas</a></p>;
  return <ul className="liens lignes">{vues.toReversed().map((v) => <li key={v.id}><a href={`#/atlas?vue=${v.id}`}>{v.nom}</a> <small>{date(v.date)}</small><BoutonIcone nom={`Supprimer ${v.nom}`} onClick={() => { if (confirm(`Supprimer la vue « ${v.nom} » ?`)) modifier((e) => ({ vues: e.vues.filter((x) => x.id !== v.id) })); }}><Trash2 size={18} /></BoutonIcone></li>)}</ul>;
}
function Progression() {
  const e = useEtat(), genres = [...grouper(e.scores, (s) => s.genre)].map(([g, l]) => ({ g, n: l.reduce((a, s) => a + s.total, 0), b: l.reduce((a, s) => a + s.bons, 0) })), t = trophees(e);
  const sections = COURS.reduce((a, c) => a + c.sections.length, 0), jours = serie(e.jours);
  return <>
    <dl className="chiffres"><div><dt>Jours d’affilée</dt><dd>{jours}</dd></div><div><dt>Fiches ouvertes</dt><dd>{e.vus.length}</dd></div><div><dt>Sections lues</dt><dd>{e.lus.length}<small> sur {sections}</small></dd></div><div><dt>Cartes commencées</dt><dd>{Object.keys(e.cartes).length}</dd></div></dl>
    <section><h2>Réussite par quiz</h2>{genres.length ? <table className="tableau"><thead><tr><th>Quiz</th><th>Questions</th><th>Réussite</th></tr></thead><tbody>{genres.map((x) => <tr key={x.g}><td>{NOM_GENRE[x.g] ?? x.g}</td><td>{x.n}</td><td><Jauge nom={`Réussite ${NOM_GENRE[x.g]}`} valeur={x.b} total={x.n} /> {Math.round((x.b / x.n) * 100)} %</td></tr>)}</tbody></table> : <p className="vide">Terminez un quiz pour voir vos résultats. <a href="#/quiz">Choisir un quiz</a></p>}</section>
    {e.scores.length > 0 && <section><h2>Derniers quiz</h2><ul className="liens lignes">{e.scores.slice(-8).toReversed().map((s) => <li key={s.date}><span>{NOM_GENRE[s.genre] ?? s.genre}, {s.portee}</span><small>{date(s.date)}</small><strong>{s.bons}/{s.total}</strong></li>)}</ul></section>}
    <section><h2>Trophées</h2><ul className="trophees">{t.map((x) => { const ok = x.fait >= x.total; return <li key={x.id} className={ok ? 'obtenu' : ''}><h3>{x.nom}</h3><p>{x.but}</p>{ok ? <strong>Obtenu</strong> : <><Jauge nom={x.nom} valeur={x.fait} total={x.total} /><small>{x.fait} sur {x.total}</small></>}</li>; })}</ul></section>
  </>;
}
function Reglages() {
  const e = useEtat(), fichier = useRef<HTMLInputElement>(null), [message, setMessage] = useState('');
  const importer = async (f?: File) => { if (!f) return; try { const n = valider(JSON.parse(await f.text())); if (confirm('Remplacer vos données actuelles par cette sauvegarde ?')) { modifier(() => n); setMessage('Sauvegarde restaurée.'); } } catch { setMessage('Ce fichier n’est pas une sauvegarde d’Anatomie 3D.'); } };
  const Bascule = ({ nom, cle }: { nom: string; cle: 'verre' | 'latin' | 'anglais' | 'survol' }) => <label>{nom}<input type="checkbox" role="switch" checked={e[cle]} onChange={() => modifier((x) => ({ [cle]: !x[cle] }))} /></label>;
  return <>
    <section><h2>Affichage</h2><div className="groupe">
      <div>Apparence<Choix nom="Apparence" valeur={e.theme} options={[{ id: 'auto', nom: 'Automatique' }, { id: 'clair', nom: 'Claire' }, { id: 'sombre', nom: 'Sombre' }]} onChange={(theme) => modifier(() => ({ theme }))} /></div>
      {Bascule({ nom: 'Barres et panneaux transparents', cle: 'verre' })}
    </div></section>
    <section><h2>Dans l’atlas</h2><div className="groupe">
      {Bascule({ nom: 'Nom latin', cle: 'latin' })}{Bascule({ nom: 'Nom anglais', cle: 'anglais' })}{Bascule({ nom: 'Nom au survol de la souris', cle: 'survol' })}
    </div></section>
    <section><h2>Mes données</h2><p>Elles restent sur cet appareil : aucun compte, aucun envoi. Exportez-les pour changer d’appareil.</p><HorsLigne />
      <div className="boutons"><button type="button" className="bouton" onClick={() => telecharger('anatomie-3d-sauvegarde.json', new Blob([JSON.stringify(lireEtat())], { type: 'application/json' }))}>Exporter</button><button type="button" className="bouton" onClick={() => fichier.current!.click()}>Importer</button><button type="button" className="bouton danger" onClick={() => { if (confirm('Effacer définitivement vos favoris, notes, vues et résultats ?')) { modifier(() => VIDE); setMessage('Données effacées.'); } }}>Tout effacer</button></div>
      <input ref={fichier} type="file" accept="application/json" hidden onChange={(x) => { void importer(x.target.files?.[0]); x.target.value = ''; }} /><p role="status">{message}</p></section>
  </>;
}
/** Dans un navigateur : dit quand tout le site est copié sur l'appareil. L'application installée, elle, contient déjà tout. */
function HorsLigne() {
  const [pret, setPret] = useState<boolean>();
  useEffect(() => {
    if (hote.base === undefined && 'serviceWorker' in navigator) void navigator.serviceWorker.getRegistration().then((r) => { if (r) { setPret(!!r.active); void navigator.serviceWorker.ready.then(() => setPret(true)); } });
  }, []);
  return pret === undefined ? null : <p role="status">{pret ? 'Prête à marcher sans Internet.' : 'Pas encore prête à marcher sans Internet : gardez l’application ouverte et connectée.'}</p>;
}
const Externe = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;
/** Textes de licence des bibliothèques, lus seulement si on les ouvre. */
function Licences() {
  const [texte, setTexte] = useState('');
  return <details onToggle={(x) => { if (x.currentTarget.open && !texte) lireFichier('licences.txt').then((r) => r.text()).then(setTexte, () => setTexte('Texte introuvable. Fermez puis rouvrez cette partie.')); }}><summary>Licences des bibliothèques</summary><pre className="licences">{texte || 'Chargement…'}</pre></details>;
}
function Credits() {
  return <div className="texte-cours">
    <h2>Modèles 3D</h2>
    <p><Externe href="https://www.z-anatomy.com">Z-Anatomy</Externe>, d’après <Externe href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html">BodyParts3D</Externe> (© The Database Center for Life Science), licence <Externe href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr">CC BY-SA 4.0</Externe>. Modèles allégés, recolorés, renommés en français et animés pour cette application. Les modèles modifiés restent sous CC BY-SA 4.0. Auteurs du modèle humain : Kousaku Okubo et Gauthier Kervyn.</p>
    <p>Modèles de référence cités par Z-Anatomy : « Brainder » et « White matter », University of Washington ; « Cranial Nerves and Foramina », University of Dundee, CAHID, licence <Externe href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</Externe>.</p>
    <p>Reins, jéjunum et iléum, utérus, ovaires, trompes, seins, bassin et vessie féminins : <Externe href="https://humanatlas.io/3d-reference-library">Human Reference Atlas</Externe>, HuBMAP, licence <Externe href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</Externe>. Modèles allégés et mis à l’échelle.</p>
    <p>Oreille interne : <Externe href="https://doi.org/10.1038/s41598-021-82716-0">IE-Map</Externe> (Ahmadi, Raiser, Rühl et al., 2021), avec des surfaces de <Externe href="https://doi.org/10.1038/srep32772">David et al., 2016</Externe>, licence <Externe href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</Externe>. Modèles allégés, placés dans le crâne et reflétés pour le côté gauche.</p>
    <p>Tympan et osselets : <Externe href="https://doi.org/10.1038/sdata.2018.297">OpenEar</Externe> (Sieber et al., 2019), oreille « Alpha », licence <Externe href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</Externe>. Modèles allégés, calés sur l’oreille interne et reflétés pour le côté gauche.</p>
    <p>Bassinet, calices et vaisseaux dans le rein : modélisés pour cette application, licence CC BY-SA 4.0. Leur forme est schématique : ils suivent les papilles et les pyramides du modèle, sans reproduire un rein réel.</p>
    <h2>Noms</h2><p>Noms français et latins : table Terminologia Anatomica (TA2) distribuée avec Z-Anatomy, complétée et corrigée pour cette application.</p>
    <h2>Animations</h2><p>Réalisées dans Blender pour cette application, à partir du squelette de Z-Anatomy.</p>
    <h2>Cours et questions</h2><aside className="encart warning"><strong>Contenu à valider</strong><p>Rédigés par une IA et non relus par un enseignant. Vérifiez chaque point avec vos cours et vos livres. L’application sert à étudier, pas à soigner.</p></aside>
    <h2>Ce que le modèle ne montre pas</h2><p>Le corps entier est masculin ; les organes féminins sont présentés à part, sur un bassin féminin mis à l’échelle. Le bassinet et les vaisseaux dans le rein sont schématiques.</p>
    <h2>Logiciels</h2><p>Anatomie 3D est un logiciel libre, sous licence <Externe href="https://www.gnu.org/licenses/gpl-3.0.html">GNU GPL v3</Externe> ou ultérieure, fourni sans garantie. <Externe href="https://github.com/sevstudio/Anatomie-3D-free">Voir le code et signaler une erreur</Externe>.</p><p>React, Three.js, meshoptimizer, marked et Lucide (licences MIT et ISC), police Atkinson Hyperlegible Next (OFL).</p><Licences />
  </div>;
}
