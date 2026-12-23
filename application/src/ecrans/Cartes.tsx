import { useCallback, useEffect, useMemo, useState } from 'react';
import { modifier, noterJour, useEtat } from '../etat/magasin';
import { melanger } from '../noyau/aleatoire';
import { CARTES, COURS, SECTIONS } from '../noyau/donnees';
import { type Note, reviser } from '../noyau/revision';
import { Retour } from '../ui/commun';

const NOUVELLES = 15;
export function Cartes({ section }: { section: string }) {
  const { cartes } = useEtat(), [chapitre, setChapitre] = useState(''), [file, setFile] = useState<string[] | null>(null), [vu, setVu] = useState(false), [faites, setFaites] = useState(0);
  const paquet = useMemo(() => CARTES.filter((c) => (section ? c.section === section : !chapitre || c.chapitre === chapitre)), [section, chapitre]);
  const dues = paquet.filter((c) => cartes[c.id] && cartes[c.id].echeance <= Date.now()), neuves = paquet.filter((c) => !cartes[c.id]);
  const carte = file?.length ? CARTES.find((c) => c.id === file[0]) : undefined;
  const noter = useCallback((note: Note) => {
    if (!file?.length) return;
    const id = file[0]; noterJour();
    modifier((e) => ({ cartes: { ...e.cartes, [id]: reviser(e.cartes[id], note, Date.now()) } }));
    setFile(note === 'oublie' ? [...file.slice(1), id] : file.slice(1)); setVu(false); setFaites((n) => n + 1);
  }, [file]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (!carte || document.querySelector('dialog[open]') || ((e.target as HTMLElement).closest('a, button') && !'123'.includes(e.key))) return;
      if (!vu && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); setVu(true); } else if (vu && '123'.includes(e.key)) noter((['oublie', 'difficile', 'su'] as const)[+e.key - 1]);
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [carte, vu, noter]);
  if (carte) return (
    <div className="session">
      <header className="tete-session"><button type="button" className="lien" onClick={() => setFile(null)}>Arrêter</button><progress className="jauge" value={faites} max={faites + file!.length} aria-label="Avancement" /><span>{file!.length} restante{file!.length > 1 ? 's' : ''}</span></header>
      <section className="question carte">
        <p className="legende">{SECTIONS.get(carte.section)?.titre} · {carte.type}</p>
        <h1>{carte.recto}</h1>
        {vu ? <><dl className="infos">{carte.verso.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><p><a href={`#/cours/${carte.section}`}>Relire la section</a>{carte.structure && <> · <a href={`#/atlas/${carte.structure}`}>Voir en 3D</a></>}</p></>
          : <p className="intro">Récitez : {carte.verso.map(([k]) => k.toLowerCase()).join(', ')}.</p>}
      </section>
      <div className="verdict neutre"><div className="notes">{vu ? <><button type="button" className="bouton" onClick={() => noter('oublie')}>Oublié</button><button type="button" className="bouton" onClick={() => noter('difficile')}>Difficile</button><button type="button" className="bouton principal" onClick={() => noter('su')}>Su</button></> : <button key="voir" type="button" className="bouton principal" autoFocus onClick={() => setVu(true)}>Voir la réponse</button>}</div></div>
    </div>
  );
  const s = SECTIONS.get(section), n = dues.length + Math.min(neuves.length, NOUVELLES);
  return (
    <div className="page etroite">
      <Retour href="#/quiz">Tous les quiz</Retour>
      <h1>{file ? 'Séance terminée' : 'Cartes de révision'}</h1>
      <p className="intro">{file ? `${faites} réponse${faites > 1 ? 's' : ''} donnée${faites > 1 ? 's' : ''}. Chaque carte reviendra au bon moment, dans un jour ou plus.` : 'Récitez avant de retourner la carte, puis dites si vous saviez. L’application choisit quand vous la remontrer.'}</p>
      <div className="formulaire">
        {s ? <p>Section : <strong>{s.titre}</strong>. <a className="lien" href="#/quiz/cartes">Prendre toutes les cartes</a></p>
          : <label className="pile">Chapitre<select value={chapitre} onChange={(e) => setChapitre(e.target.value)}><option value="">Tous les chapitres</option>{COURS.map((c) => <option key={c.id} value={c.id}>{c.titre}</option>)}</select></label>}
        <p className="aide">{n ? `${dues.length ? `${dues.length} à revoir, ` : ''}${n - dues.length} nouvelle${n - dues.length > 1 ? 's' : ''}. Ce paquet compte ${paquet.length} cartes.` : 'Vous êtes à jour sur ces cartes. Elles reviendront au bon moment.'}</p>
        {!n ? <a className="bouton principal large" href="#/quiz">Choisir un quiz</a> : <button type="button" className="bouton principal large" onClick={() => { setFile([...melanger(dues), ...neuves.slice(0, NOUVELLES)].map((c) => c.id)); setFaites(0); setVu(false); }}>Réviser {n} carte{n > 1 ? 's' : ''}</button>}
      </div>
    </div>
  );
}
