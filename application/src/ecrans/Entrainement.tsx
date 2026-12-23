import { useMemo, useState } from 'react';
import { BookOpenCheck, Crosshair, GraduationCap, ListOrdered, MapPin, MousePointerClick, Repeat, SquareStack, Tag, Zap } from 'lucide-react';
import { useEtat } from '../etat/magasin';
import type { Route } from '../etat/route';
import { commencer, EN_3D, NOM_GENRE, QUIZ_RAPIDE } from '../etat/seance';
import { aFaire, cartesDues } from '../etat/suite';
import { CARTES, COURS, NOM_SYSTEME, REGIONS, STRUCTURES, SYSTEMES } from '../noyau/donnees';
import { aReprendre, compter, type Genre, type Portee, PORTEE_LIBRE, SYSTEMES_QUIZ } from '../noyau/exercices';
import type { IdRegion, IdSysteme } from '../noyau/types';
import { AFaire, Choix, Jauge, Lignes, Retour } from '../ui/commun';
import { Cartes } from './Cartes';
import { Session } from './Session';

const TEXTES: Record<Genre, string> = {
  localiser: 'Un nom s’affiche : touchez la structure sur le modèle, en trois essais.',
  identifier: 'Une structure est colorée : trouvez son nom.',
  pointer: 'Un nom s’affiche : touchez le bon point sur l’os ou l’organe.',
  reperes: 'Un point est posé sur un os ou un organe : trouvez son nom.',
  qcm: 'Questions de cours par chapitre, et cas cliniques.',
  muscles: 'Origine, terminaison, nerf et action.',
  ordre: 'Trajets, couches et suites à remettre dans l’ordre.',
};
const ligne = (id: Genre, Icone: typeof Tag) => ({ id, titre: NOM_GENRE[id], texte: TEXTES[id], lien: `#/quiz/${id}`, Icone });
const SUR_MODELE = [ligne('identifier', Tag), ligne('localiser', Crosshair), ligne('reperes', MapPin), ligne('pointer', MousePointerClick)];
const SUR_COURS = [ligne('qcm', BookOpenCheck), ligne('muscles', Zap), ligne('ordre', ListOrdered), { id: 'examen', titre: 'Examen blanc', texte: 'QCM et muscles mélangés, en temps limité. Correction à la fin.', lien: '#/quiz/examen', Icone: GraduationCap }];

export function Entrainement({ route }: { route: Route }) {
  const page = route.chemin[1] ?? '', etat = useEtat();
  if (page === 'cartes') return <Cartes section={route.params.get('section') ?? ''} />;
  if (page === 'examen') return <Examen />;
  if (page === 'erreurs') return <Erreurs />;
  if (page === 'seance' && etat.seance) return <Session key={etat.seance.id} seance={etat.seance} />;
  if (page in TEXTES) return <Preparation key={page + route.params} genre={page as Genre} params={route.params} />;
  const maintenant = Date.now(), reprise = aFaire(etat, maintenant).find((t) => t.id === 'seance'), erreurs = aReprendre(etat.erreurs).length, dues = cartesDues(etat, maintenant).length;
  return (
    <div className="page">
      <h1>Quiz</h1>
      {reprise ? <AFaire {...reprise} /> : <AFaire titre="Quiz rapide" texte="Cinq questions sur les os, avec quatre réponses au choix." bouton="Commencer" onClick={() => commencer(QUIZ_RAPIDE)} />}
      <section aria-labelledby="t-modele"><h2 id="t-modele">Sur le modèle 3D</h2><Lignes liste={SUR_MODELE} /></section>
      <section aria-labelledby="t-cours"><h2 id="t-cours">Sur le cours</h2><Lignes liste={SUR_COURS} /></section>
      <section aria-labelledby="t-revoir"><h2 id="t-revoir">Revoir</h2><Lignes liste={[
        { id: 'cartes', titre: 'Cartes de révision', texte: dues ? `${dues} à revoir aujourd’hui.` : `${CARTES.length} cartes, présentées au moment où vous allez les oublier.`, lien: '#/quiz/cartes', Icone: SquareStack },
        { id: 'erreurs', titre: 'Erreurs à reprendre', texte: erreurs ? `${erreurs} question${erreurs > 1 ? 's' : ''} manquée${erreurs > 1 ? 's' : ''}.` : 'Aucune pour le moment. Les questions manquées s’ajoutent ici.', lien: '#/quiz/erreurs', Icone: Repeat },
      ]} /></section>
      <Themes />
    </div>
  );
}
/** Avancement par système et région : une structure est acquise quand elle a été localisée ou nommée. */
function Themes() {
  const { reussites } = useEtat();
  const themes = useMemo(() => {
    const sus = new Set(Object.keys(reussites).filter((k) => /^(localiser|identifier):/.test(k)).map((k) => k.slice(k.indexOf(':') + 1)));
    return SYSTEMES.filter((s) => SYSTEMES_QUIZ.includes(s.id)).map((s) => {
      const l = STRUCTURES.filter((x) => x.sys === s.id), part = (r?: IdRegion) => { const m = r ? l.filter((x) => x.region === r) : l; return { total: m.length, fait: m.filter((x) => sus.has(x.id)).length }; };
      return { ...s, ...part(), regions: REGIONS.map((r) => ({ ...r, ...part(r.id) })).filter((r) => r.total >= 4) };
    });
  }, [reussites]);
  return (
    <details className="themes-tous"><summary><h2>Avancement par thème</h2></summary>
      <p className="aide">Structures localisées ou nommées juste au moins une fois. Ouvrez un système pour travailler une région.</p>
      <div className="themes">{themes.map((t) => (
        <details key={t.id}><summary><span>{t.nom}</span><Jauge nom={t.nom} valeur={t.fait} total={t.total} /><small>{t.fait} sur {t.total}</small></summary>
          <ul>{t.regions.map((r) => <li key={r.id}><span>{r.nom}</span><small>{r.fait} sur {r.total}</small><a className="lien" href={`#/quiz/localiser?sys=${t.id}&region=${r.id}`}>Localiser</a><a className="lien" href={`#/quiz/identifier?sys=${t.id}&region=${r.id}`}>Identifier</a></li>)}</ul></details>
      ))}</div>
    </details>
  );
}

function Preparation({ genre, params }: { genre: Genre; params: URLSearchParams }) {
  const sysParam = (params.get('sys') ?? '').split(',').filter((s): s is IdSysteme => SYSTEMES_QUIZ.includes(s as IdSysteme));
  const [portee, setPortee] = useState<Portee>({ systemes: sysParam.length ? sysParam : ['os'], region: (params.get('region') ?? '') as IdRegion, chapitre: params.get('chapitre') ?? '', tout: false });
  const [nombre, setNombre] = useState('10'), [saisie, setSaisie] = useState<'choix' | 'clavier'>('choix');
  const dispo = useMemo(() => compter(genre, portee), [genre, portee]), en3D = EN_3D.includes(genre), surRepere = genre === 'reperes' || genre === 'pointer';
  const systemes = useMemo(() => SYSTEMES.filter((s) => SYSTEMES_QUIZ.includes(s.id) && (!surRepere || compter(genre, { ...PORTEE_LIBRE, systemes: [s.id] }) > 3)), [genre, surRepere]);
  const basculer = (id: IdSysteme) => setPortee((p) => ({ ...p, systemes: p.systemes.includes(id) ? p.systemes.filter((x) => x !== id) : [...p.systemes, id] }));
  return (
    <div className="page etroite">
      <Retour href="#/quiz">Tous les quiz</Retour>
      <h1>{NOM_GENRE[genre]}</h1><p className="intro">{TEXTES[genre]}</p>
      <form className="formulaire" onSubmit={(e) => { e.preventDefault(); commencer({ genre, nombre: +nombre, portee, clavier: saisie === 'clavier' }); }}>
        <div className="groupe">
          {en3D && <>
            <details><summary>Systèmes<small>{portee.systemes.map((s) => NOM_SYSTEME[s]).join(', ') || 'Aucun'}</small></summary><ul className="puces">{systemes.map((s) => <li key={s.id}><button type="button" aria-pressed={portee.systemes.includes(s.id)} onClick={() => basculer(s.id)}>{s.nom}</button></li>)}</ul></details>
            <label>Région<select value={portee.region} onChange={(e) => setPortee((p) => ({ ...p, region: e.target.value as IdRegion }))}><option value="">Corps entier</option>{REGIONS.map((r) => <option key={r.id} value={r.id}>{r.nom}</option>)}</select></label>
            <div>{surRepere ? 'Repères' : 'Structures'}<Choix nom="Niveau" valeur={portee.tout ? 'tout' : 'cours'} options={[{ id: 'cours', nom: 'Du cours' }, { id: 'tout', nom: surRepere ? 'Tous' : 'Toutes' }]} onChange={(v) => setPortee((p) => ({ ...p, tout: v === 'tout' }))} /></div>
          </>}
          {genre === 'qcm' && <label>Chapitre<select value={portee.chapitre} onChange={(e) => setPortee((p) => ({ ...p, chapitre: e.target.value }))}><option value="">Tout le programme</option>{COURS.map((c) => <option key={c.id}>{c.titre}</option>)}<option>Cas cliniques</option></select></label>}
          {(genre === 'identifier' || genre === 'reperes') && <div>Réponse<Choix nom="Façon de répondre" valeur={saisie} options={[{ id: 'choix', nom: 'Quatre choix' }, { id: 'clavier', nom: 'Au clavier' }]} onChange={setSaisie} /></div>}
          <div>Questions<Choix nom="Nombre de questions" valeur={nombre} options={['5', '10', '20', '40'].map((n) => ({ id: n, nom: n }))} onChange={setNombre} /></div>
        </div>
        <button className="bouton principal large" disabled={!dispo}>Commencer</button>
        <p className="aide" role="status">{!dispo ? 'Aucune question avec ces choix : ajoutez un système ou élargissez la région.' : dispo < +nombre && `${dispo} question${dispo > 1 ? 's' : ''} seulement avec ces choix.`}</p>
      </form>
    </div>
  );
}
function Examen() {
  const [nombre, setNombre] = useState('20');
  return (
    <div className="page etroite"><Retour href="#/quiz">Tous les quiz</Retour><h1>Examen blanc</h1>
      <p className="intro">Une minute par question. Aucune correction avant la fin, et vous pouvez passer une question.</p>
      <form className="formulaire" onSubmit={(e) => { e.preventDefault(); commencer({ genre: 'examen', nombre: +nombre }); }}>
        <div className="groupe"><div>Durée<Choix nom="Durée" valeur={nombre} options={[{ id: '20', nom: '20 min' }, { id: '40', nom: '40 min' }, { id: '60', nom: '60 min' }]} onChange={setNombre} /></div></div>
        <button className="bouton principal large">Commencer l’épreuve</button>
      </form>
    </div>
  );
}
function Erreurs() {
  const n = aReprendre(useEtat().erreurs).length, s = n > 1 ? 's' : '';
  return (
    <div className="page etroite"><Retour href="#/quiz">Tous les quiz</Retour><h1>Erreurs à reprendre</h1>
      {n ? <><p className="intro">{n} question{s} manquée{s}. Une bonne réponse la retire de la liste.</p><button type="button" className="bouton principal large" onClick={() => commencer({ genre: 'erreurs', nombre: 20 })}>{n > 20 ? 'Reprendre les 20 plus anciennes' : 'Commencer'}</button></>
        : <><p className="intro">Rien à reprendre. Les questions manquées pendant un quiz s’ajoutent ici.</p><a className="bouton principal large" href="#/quiz">Choisir un quiz</a></>}
    </div>
  );
}
