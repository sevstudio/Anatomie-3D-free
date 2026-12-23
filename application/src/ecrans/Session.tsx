import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Hand, LifeBuoy, X } from 'lucide-react';
import { hote } from '../etat/hote';
import { modifier, noterReponse, type Reponse, type Seance, useEtat } from '../etat/magasin';
import { aller } from '../etat/route';
import { commencer, EN_3D, NOM_GENRE, nomPortee } from '../etat/seance';
import { COURS, PAR_ID } from '../noyau/donnees';
import { melanger } from '../noyau/aleatoire';
import { aReprendre, depuisCle, type Question } from '../noyau/exercices';
import { reponseJuste } from '../noyau/texte';
import type { IdSysteme } from '../noyau/types';
import type { Instance } from '../scene/modeles';
import type { Impact } from '../scene/rayon';
import type { Apparence, Scene3D } from '../scene/Scene3D';
import { type Etiquette, Visionneuse } from '../scene/Visionneuse';
import { useEtroit } from '../ui/ecran';
import { ACCENT_3D } from './Atlas';

const FAUX_3D = 0xe08a1e;
const enonce = (q: Question) => (q.genre === 'localiser' ? q.structure.fr : q.genre === 'pointer' ? q.repere.fr : q.genre === 'identifier' ? 'Quelle est cette structure ?' : q.genre === 'reperes' ? 'Quel est ce repère ?' : q.enonce);
const solution = (q: Question) => (q.genre === 'localiser' ? q.structure.fr : q.genre === 'pointer' ? q.repere.fr : q.genre === 'ordre' ? q.etapes.join(', puis ') : q.choix[q.bonne]);
const lien = (q: Question) => (q.genre === 'localiser' || q.genre === 'identifier' ? `#/atlas/${q.structure.id}` : q.genre === 'reperes' || q.genre === 'pointer' ? `#/atlas/${q.repere.hote}?repere=${q.repere.id}` : 'structure' in q && q.structure ? `#/atlas/${q.structure}` : null);
const duree = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Le quiz en cours. Chaque réponse est enregistrée : on peut ouvrir une fiche, revenir ou fermer l'application sans rien perdre. */
export function Session({ seance }: { seance: Seance }) {
  const { genre, portee, clavier, cles, n, reponses, aides } = seance, fini = n >= cles.length, examen = genre === 'examen', limite = cles.length * 60;
  const [questions] = useState(() => cles.map((c) => depuisCle(c))), q = questions[n], rep = reponses[n];
  const debut = useRef(Date.now() - seance.secondes * 1000), [ecoule, setEcoule] = useState(seance.secondes);
  useEffect(() => { if (fini) return; const t = setInterval(() => setEcoule(Math.round((Date.now() - debut.current) / 1000)), 500); return () => clearInterval(t); }, [fini]);
  const enregistrer = useCallback((x: Partial<Seance>) => modifier((e) => ({ seance: e.seance && { ...e.seance, ...x, secondes: Math.round((Date.now() - debut.current) / 1000) } })), []);
  const terminer = useCallback((l: (Reponse | null)[]) => {
    if (examen) cles.forEach((c, i) => noterReponse(c, !!l[i]?.juste));
    enregistrer({ n: cles.length, reponses: l });
    modifier((e) => ({ scores: [...e.scores, { date: Date.now(), genre, portee: nomPortee(seance), bons: l.filter((r) => r?.juste).length, total: cles.length, secondes: e.seance?.secondes ?? 0 }].slice(-500) }));
  }, [examen, cles, genre, seance, enregistrer]);
  useEffect(() => { if (examen && !fini && ecoule >= limite) terminer(reponses); }, [examen, ecoule, limite, fini, reponses, terminer]);
  const avancer = (l = reponses) => { if (n + 1 < cles.length) enregistrer({ n: n + 1, reponses: l }); else terminer(l); };
  const repondre = (r: Reponse) => {
    if (rep) return;
    const l = [...reponses]; l[n] = r;
    if (examen) avancer(l); else { noterReponse(cles[n], r.juste); enregistrer({ reponses: l }); }
  };
  // De retour sur une question déjà corrigée, ou retirée du cours depuis : passer à la suivante.
  useEffect(() => { if (!fini && (rep || !q)) avancer(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [q]);
  useEffect(() => { hote.plein?.(!fini); return () => hote.plein?.(false); }, [fini]);
  const suivant = useRef<HTMLButtonElement>(null), cadre = useRef<HTMLDivElement>(null);
  useEffect(() => { if (rep) suivant.current?.focus({ preventScroll: true }); }, [rep]);
  useEffect(() => { if (n) cadre.current?.querySelector('h1')?.focus({ preventScroll: true }); }, [n]);

  if (fini) return <Bilan seance={seance} questions={questions} />;
  if (!q) return null;
  const en3D = EN_3D.includes(q.genre), url = lien(q);
  const props = { rep: rep ?? null, repondre, aides, aider: () => enregistrer({ aides: aides - 1 }) };
  return (
    <div ref={cadre} className={`session${en3D ? ' en3d' : ''}`}>
      <header className="tete-session">
        <button type="button" className="lien" onClick={() => aller('#/quiz')}>Quitter</button>
        <progress className="jauge" value={n + (rep ? 1 : 0)} max={cles.length} aria-label="Avancement" />
        <span>{n + 1} sur {cles.length}</span>
        {examen && <span className="chrono" role="timer">{duree(Math.max(0, limite - ecoule))}</span>}
      </header>
      {q.genre === 'localiser' || q.genre === 'identifier' || q.genre === 'reperes' || q.genre === 'pointer' ? <Question3D key={q.cle} q={q} systemes={portee.systemes} clavier={clavier} {...props} /> : <QuestionTexte key={q.cle} q={q} examen={examen} {...props} />}
      {rep && !examen && (
        <div className={`verdict ${rep.juste ? 'juste' : rep.tardif ? 'tardif' : 'faux'}`} role="status">
          <p>{rep.juste || rep.tardif ? <Check size={20} aria-hidden /> : <X size={20} aria-hidden />}<strong>{rep.juste ? 'Exact.' : rep.tardif ? 'Trouvé, mais pas du premier coup.' : 'Pas cette fois.'}</strong> {!rep.juste && !rep.tardif && <>La réponse : {solution(q)}.</>}</p>
          {q.explication && <p className="pourquoi">{q.explication}</p>}
          <div>{url && <a className="lien" href={url}>Ouvrir la fiche</a>}<button ref={suivant} type="button" className="bouton principal" onClick={() => avancer()}>{n + 1 < cles.length ? 'Question suivante' : 'Voir le bilan'}</button></div>
        </div>
      )}
      {examen && <div className="verdict neutre"><div><button type="button" className="lien" onClick={() => avancer()}>Passer la question</button></div></div>}
    </div>
  );
}
interface PropsQ { rep: Reponse | null; repondre: (r: Reponse) => void; aides: number; aider: () => void }

function Propositions({ choix, bonne, rep, repondre, retires, examen }: { choix: string[]; bonne: number; rep: Reponse | null; repondre: PropsQ['repondre']; retires: number[]; examen?: boolean }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => { const i = +e.key - 1; if (!rep && !e.ctrlKey && !e.metaKey && !e.altKey && choix[i] && !retires.includes(i) && (e.target as HTMLElement).tagName !== 'INPUT') repondre({ juste: i === bonne, donnee: choix[i] }); };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });
  return (
    <ol className="propositions">
      {choix.map((c, i) => { const montre = rep && !examen, classe = montre && i === bonne ? 'juste' : montre && rep.donnee === c ? 'faux' : ''; return <li key={c}><button type="button" className={classe} disabled={!!rep || retires.includes(i)} onClick={() => repondre({ juste: i === bonne, donnee: c })}><span aria-hidden>{classe === 'juste' ? <Check size={16} /> : classe === 'faux' ? <X size={16} /> : 'ABCD'[i]}</span>{c}</button></li>; })}
    </ol>
  );
}
const Aide = ({ aides, onClick, texte, possible }: { aides: number; onClick: () => void; texte: string; possible: boolean }) => <button type="button" className="lien" disabled={!aides || !possible} onClick={onClick}><LifeBuoy size={16} aria-hidden /> {texte} ({aides} aide{aides > 1 ? 's' : ''})</button>;
const deuxFausses = (choix: string[], bonne: number) => melanger(choix.map((_, i) => i).filter((i) => i !== bonne)).slice(0, 2);

function QuestionTexte({ q, rep, repondre, aides, aider, examen }: PropsQ & { q: Extract<Question, { genre: 'qcm' | 'muscles' | 'ordre' }>; examen: boolean }) {
  const [retires, setRetires] = useState<number[]>([]);
  return (
    <section className="question">
      {q.genre !== 'ordre' && !examen && <p className="legende">{q.theme}</p>}
      <h1 tabIndex={-1}>{q.enonce}</h1>
      {q.genre === 'ordre' ? <Ordonner etapes={q.etapes} rep={rep} repondre={repondre} /> : <>
        <Propositions choix={q.choix} bonne={q.bonne} rep={rep} repondre={repondre} retires={retires} examen={examen} />
        {!examen && !rep && q.choix.length > 3 && <Aide aides={aides} texte="Retirer deux réponses" possible={!retires.length} onClick={() => { setRetires(deuxFausses(q.choix, q.bonne)); aider(); }} />}
      </>}
    </section>
  );
}
function Ordonner({ etapes, rep, repondre }: { etapes: string[]; rep: Reponse | null; repondre: PropsQ['repondre'] }) {
  const [pioche] = useState(() => { let m = melanger(etapes); if (m.join() === etapes.join()) m = m.reverse(); return m; }), [pose, setPose] = useState<string[]>([]);
  return (
    <div className="ordonner">
      <ol aria-label="Votre ordre">{pose.map((e, i) => <li key={e}><button type="button" disabled={!!rep} className={rep ? (etapes[i] === e ? 'juste' : 'faux') : ''} title="Retirer" onClick={() => setPose((l) => l.filter((x) => x !== e))}><span aria-hidden>{i + 1}</span>{e}{rep && (etapes[i] === e ? <Check size={16} aria-label="bien placé" /> : <X size={16} aria-label="mal placé" />)}</button></li>)}{!pose.length && <li className="vide">Touchez les étapes dans l’ordre. Touchez une étape placée pour la retirer.</li>}</ol>
      {!rep && <ul className="puces grandes" aria-label="Étapes à placer">{pioche.filter((e) => !pose.includes(e)).map((e) => <li key={e}><button type="button" onClick={() => setPose((l) => [...l, e])}>{e}</button></li>)}</ul>}
      {!rep && <button type="button" className="bouton principal" disabled={pose.length !== etapes.length} onClick={() => repondre({ juste: pose.every((e, i) => e === etapes[i]), donnee: pose.join(', puis ') })}>Vérifier</button>}
    </div>
  );
}

function Question3D({ q, systemes, clavier, rep, repondre, aides, aider }: PropsQ & { q: Extract<Question, { genre: 'localiser' | 'identifier' | 'reperes' | 'pointer' }>; systemes: IdSysteme[]; clavier: boolean }) {
  const etroit = useEtroit(), scene = useRef<Scene3D | null>(null);
  const surRepere = q.genre === 'reperes' || q.genre === 'pointer', cible = surRepere ? PAR_ID.get(q.repere.hote)! : q.structure;
  const [essais, setEssais] = useState<string[]>([]), [message, setMessage] = useState(''), [zone, setZone] = useState(false), [peler, setPeler] = useState(false), [retires, setRetires] = useState<number[]>([]), [oter, setOter] = useState<ReadonlySet<string>>(new Set()), [texte, setTexte] = useState('');
  const localiser = q.genre === 'localiser', chercher = localiser || q.genre === 'pointer', { latin } = useEtat(), la = localiser ? q.structure.la : q.genre === 'pointer' ? q.repere.la : '';
  const affiches = useMemo<IdSysteme[]>(() => {
    if (cible.sys === 'femme') return ['femme'];
    const l = localiser ? [...new Set([...(systemes.length ? systemes.filter((s) => s !== 'femme' && s !== 'peau') : []), cible.sys])] : [cible.sys];
    return cible.sys === 'peau' ? ['peau'] : l.includes('os') ? l : ['os', ...l];
  }, [cible, systemes, localiser]);
  const habiller = useCallback((i: Instance): Apparence => {
    if (oter.has(i.id) && !rep) return { opacite: 0 };
    if (localiser) {
      if (rep) return i.id === cible.id ? { opacite: 1, teinte: ACCENT_3D } : { opacite: 0.12 };
      return essais.includes(i.id) ? { opacite: 1, teinte: FAUX_3D } : { opacite: 1 };
    }
    if (i.id !== cible.id) return { opacite: 0.1 };
    return surRepere ? { opacite: !q.repere.cote || !i.cote || i.cote === q.repere.cote ? 1 : 0.1 } : { opacite: 1, teinte: ACCENT_3D };
  }, [localiser, rep, cible, essais, oter, q, surRepere]);
  const cadrer = useCallback((instantane: boolean) => {
    const s = scene.current; if (!s) return;
    if (surRepere) { s.montrerPoint(q.repere.p, s.boite((i) => i.id === cible.id && (!q.repere.cote || !i.cote || i.cote === q.repere.cote)), instantane); return; }
    if (localiser && !rep && !zone) { const r = s.boite((i) => PAR_ID.get(i.id)!.region === cible.region && i.sys === cible.sys); s.cadrer(systemes.length > 1 || r.isEmpty() ? s.boite(() => true) : r, 'face', instantane); return; }
    const b = s.boiteUtile((i) => i.id === cible.id);
    const t = b.getSize(s.camera.position.clone());
    s.cadrer(b.expandByScalar(Math.max(t.x, t.y, t.z) * (zone && !rep ? 1.2 : 0.35) + 0.02), undefined, instantane);
  }, [q, cible, localiser, rep, zone, systemes, surRepere]);
  const pret = useRef(false);
  useEffect(() => { if (pret.current) cadrer(false); }, [cadrer]);
  const etiquettes = useMemo<Etiquette[]>(() => (q.genre === 'pointer' ? q.points.map((r) => ({ id: r.id, p: r.p, texte: rep && r === q.repere ? r.fr : essais.includes(r.id) ? r.fr : '', active: !!rep && r === q.repere })) : q.genre === 'reperes' ? [{ id: 'q', p: q.repere.p, texte: rep ? q.repere.fr : 'Ce point', active: true }] : []), [q, rep, essais]);
  const trouver = (nom: string) => { setMessage(''); repondre({ juste: !essais.length, tardif: essais.length > 0, donnee: essais.length ? `Trouvé au ${essais.length + 1}e essai` : nom }); };
  const rater = (id: string, nom: string) => {
    if (essais.includes(id)) return;
    const l = [...essais, id]; setEssais(l);
    if (l.length >= 3) { repondre({ juste: false, donnee: 'Non trouvé en trois essais' }); setMessage(''); } else setMessage(`Ici, c’est : ${nom}. Encore ${3 - l.length} essai${l.length === 2 ? '' : 's'}.`);
  };
  const toucherPoint = (id: string) => {
    if (q.genre !== 'pointer' || rep) return;
    if (id === q.repere.id) trouver(q.repere.fr);
    else rater(id, q.points.find((r) => r.id === id)!.fr);
  };
  const toucher = (i: Impact | null) => {
    if (!localiser || rep || !i) return;
    const { id } = i.instance, s = PAR_ID.get(id)!;
    if (peler) { setOter((o) => new Set(o).add(id)); return; }
    if (id === cible.id || s.fr === cible.fr) { trouver(s.fr); return; }
    rater(id, s.fr);
  };
  return (
    <>
      <Visionneuse nom="Question en 3D" systemes={affiches} habiller={habiller} etiquettes={etiquettes} marges={etroit ? { haut: chercher ? 210 : 70, bas: chercher ? 40 : 290 } : { haut: chercher ? 200 : 70, droite: chercher ? 0 : 390 }}
        onPret={(s) => { scene.current = s; }} onCharge={() => { pret.current = true; cadrer(true); }} onToucher={toucher} onEtiquette={toucherPoint} />
      <section className={`question-3d ${chercher ? 'haut' : 'cote'}`}>
        <p className="legende">{localiser ? 'Touchez cette structure' : q.genre === 'pointer' ? `${cible.fr} : touchez ce point` : q.genre === 'reperes' ? cible.fr : ''}</p>
        <h1 tabIndex={-1}>{enonce(q)}</h1>
        {latin && la && <p className="latin" lang="la">{la}</p>}
        {chercher && message && <p className="message-essai" role="status">{message}</p>}
        {!chercher && 'choix' in q && (clavier ? (
          <form className="saisie" onSubmit={(e) => { e.preventDefault(); if (texte.trim()) repondre({ juste: reponseJuste(texte, q.genre === 'reperes' ? [q.repere.fr, q.repere.la] : [q.structure.fr, q.structure.la]), donnee: texte }); }}>
            <input className="champ" autoFocus value={texte} disabled={!!rep} aria-label="Votre réponse" placeholder="Nom français ou latin" onChange={(e) => setTexte(e.target.value)} /><button className="bouton principal" disabled={!!rep || !texte.trim()}>Valider</button>
            {!rep && <button type="button" className="lien" onClick={() => repondre({ juste: false, donnee: 'Je ne sais pas' })}>Je ne sais pas</button>}
          </form>
        ) : <Propositions choix={q.choix} bonne={q.bonne} rep={rep} repondre={repondre} retires={retires} />)}
        {!rep && <div className="aides">
          {localiser ? <>
            <Aide aides={aides} texte="Montrer la zone" possible={!zone} onClick={() => { setZone(true); aider(); }} />
            <button type="button" className="lien" aria-pressed={peler} onClick={() => setPeler((p) => !p)}><Hand size={16} aria-hidden /> {peler ? 'Revenir à la réponse' : 'Retirer des structures'}</button>
          </> : 'choix' in q && !clavier && q.choix.length > 3 && <Aide aides={aides} texte="Retirer deux réponses" possible={!retires.length} onClick={() => { setRetires(deuxFausses(q.choix, q.bonne)); aider(); }} />}
          {!clavier && <button type="button" className="lien" onClick={() => repondre({ juste: false, donnee: 'Je ne sais pas' })}>Je ne sais pas</button>}
        </div>}
      </section>
    </>
  );
}

/** Un conseil pour la suite, selon le score. */
const conseil = (pc: number, reste: boolean) => (pc >= 80 ? `C’est solide.${reste ? ' Il reste quelques points à revoir.' : ' Vous pouvez passer à un autre thème.'}` : pc >= 50 ? 'La base est là. Revoyez les réponses ci-dessous, puis reprenez-les.' : 'Ce thème est encore neuf pour vous. Lisez les réponses ci-dessous, puis reprenez-les tranquillement.');
function Bilan({ seance, questions }: { seance: Seance; questions: (Question | undefined)[] }) {
  const { genre, portee, reponses, secondes } = seance, attente = aReprendre(useEtat().erreurs).length;
  const bons = reponses.filter((r) => r?.juste).length, pc = Math.round((bons / questions.length) * 100), chapitre = COURS.find((c) => c.titre === portee.chapitre);
  const faux = questions.flatMap((q, i) => (q && !reponses[i]?.juste ? [{ q, r: reponses[i] }] : []));
  return (
    <div className="page etroite bilan">
      <h1>{bons} sur {questions.length}</h1>
      <progress className="jauge" value={bons} max={questions.length} aria-label="Score" />
      <p className="intro">{conseil(pc, faux.length > 0)}</p>
      <div className="boutons">
        {attente > 0 && <button type="button" className="bouton principal" onClick={() => commencer({ genre: 'erreurs', nombre: 20 })}>Reprendre mes erreurs</button>}
        {genre !== 'erreurs' && <button type="button" className={`bouton${attente ? '' : ' principal'}`} onClick={() => commencer(seance)}>Nouvelles questions</button>}
        <a className="bouton" href="#/quiz">Autre quiz</a>
      </div>
      <p className="aide">{NOM_GENRE[genre]}, {nomPortee(seance)}. Durée : {duree(secondes)}.{chapitre && <> <a href={`#/cours/${chapitre.id}`}>Relire le chapitre</a></>}</p>
      {faux.length > 0 && <section><h2>À revoir</h2><ul className="corrections">{faux.map(({ q, r }) => { const u = lien(q); return (
        <li key={q.cle}><h3>{q.genre === 'localiser' || q.genre === 'pointer' ? NOM_GENRE[q.genre] : enonce(q)}</h3><p><Check size={16} aria-label="Réponse" /> {solution(q)}</p>{r ? <p className="donnee"><X size={16} aria-label="Votre réponse" /> {r.donnee}</p> : <p className="donnee">Sans réponse</p>}{q.explication && <p>{q.explication}</p>}{u && <a className="lien" href={u}>Voir en 3D</a>}</li>); })}</ul></section>}
    </div>
  );
}
