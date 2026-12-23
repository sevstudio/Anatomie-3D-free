import { useState } from 'react';
import { Layers2, Play, Search, SquareStack } from 'lucide-react';
import { BASE } from '../etat/hote';
import { serie, useEtat } from '../etat/magasin';
import { aFaire } from '../etat/suite';
import { CARTES, QCM, REGIONS, REPERES, STRUCTURES, SYSTEMES } from '../noyau/donnees';
import { AFaire, Lignes } from '../ui/commun';

/** Les systèmes du début de première année. Les autres s'ouvrent à la demande. */
const PREMIERS = ['os', 'muscles', 'arteres', 'nerfs', 'coeur', 'digestif'], TOUS = SYSTEMES.filter((s) => s.id !== 'insertions');

export function Accueil({ onRecherche }: { onRecherche: () => void }) {
  const e = useEtat(), [tous, setTous] = useState(false), jours = serie(e.jours), [premiere, ...ensuite] = aFaire(e, Date.now());
  const nouveau = !e.jours.length && !e.vus.length && !e.dernier && !e.seance;
  return (
    <div className="page accueil">
      <header>
        <h1>{nouveau ? 'Bienvenue' : 'Aujourd’hui'}</h1>
        {nouveau ? <p className="intro">L’anatomie en 3D, structure par structure. Voici par où commencer.</p> : jours > 1 && <p className="intro">{jours} jours d’affilée. <a href="#/espace/progression">Ma progression</a></p>}
      </header>
      <AFaire {...premiere} />
      <section aria-labelledby="t-suite"><h2 id="t-suite">Ensuite</h2><Lignes liste={ensuite.slice(0, 3)} /></section>
      <section aria-labelledby="t-systemes">
        <h2 id="t-systemes">Explorer le corps</h2>
        <button type="button" className="barre-recherche" onClick={onRecherche}><Search size={20} aria-hidden />Chercher un os, un muscle, un nerf…</button>
        <ul className="grille-systemes">
          {(tous ? TOUS : TOUS.filter((s) => PREMIERS.includes(s.id))).map((s) => (
            <li key={s.id}><a href={`#/atlas?sys=${s.id}`}><img src={`${BASE}vignettes/${s.id}.webp`} alt="" width={320} height={320} /><span>{s.nom}</span></a></li>
          ))}
        </ul>
        <button type="button" className="bouton" aria-expanded={tous} onClick={() => setTous((t) => !t)}>{tous ? 'Voir moins de systèmes' : `Voir les ${TOUS.length} systèmes`}</button>
      </section>
      <section aria-labelledby="t-regions">
        <h2 id="t-regions">Par région</h2>
        <ul className="puces grandes">{REGIONS.map((r) => <li key={r.id}><a href={`#/atlas?sys=os,muscles,arteres,nerfs&region=${r.id}`}>{r.nom}</a></li>)}</ul>
      </section>
      <section aria-labelledby="t-outils">
        <h2 id="t-outils">Autres façons d’apprendre</h2>
        <Lignes liste={[
          { id: 'cartes', titre: 'Cartes de révision', texte: `${CARTES.length} cartes, présentées au moment où vous allez les oublier.`, lien: '#/quiz/cartes', Icone: SquareStack },
          { id: 'animations', titre: 'Animations', texte: 'Les mouvements des articulations, image par image.', lien: '#/animations', Icone: Play },
          { id: 'coupes', titre: 'Coupes', texte: 'Le corps en tranches, avec le nom de chaque structure.', lien: '#/coupes', Icone: Layers2 },
        ]} />
      </section>
      <footer className="pied">
        <p>{STRUCTURES.filter((s) => s.sys !== 'insertions').length} structures, {REPERES.length} repères, {QCM.length} questions. Le cours doit encore être relu par un enseignant.</p>
        <p><a href="#/espace/credits">Sources et licences</a></p>
      </footer>
    </div>
  );
}
