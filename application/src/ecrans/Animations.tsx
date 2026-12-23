import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Box3, Matrix4, Vector3 } from 'three';
import { noterJour } from '../etat/magasin';
import { adresse, type Route } from '../etat/route';
import { CARTES, PAR_ID } from '../noyau/donnees';
import { chercher } from '../noyau/recherche';
import { angle, type Animations as Donnees, chargerAnimations, chargerSchemas, interpoler, type Mouvement, type Schemas } from '../scene/animation';
import type { Instance } from '../scene/modeles';
import { Schema } from '../scene/Schema';
import type { Scene3D, Vue } from '../scene/Scene3D';
import { Visionneuse } from '../scene/Visionneuse';
import { Choix, Retour } from '../ui/commun';
import { useEtroit } from '../ui/ecran';
import { ACCENT_3D } from './Atlas';
import { grouper } from '../noyau/grouper';

const TYPES = ['plane', 'ginglyme', 'trochoide', 'ellipsoide', 'selle', 'spheroide'];
const cartesTypes = CARTES.filter((c) => c.type === 'Synoviale');
const VUES: Record<Mouvement['vue'], Vue> = { face: 'face', profil: 'droite', 'trois-quarts': 'trois-quarts', dos: 'dos', dessus: 'dessus' };
const HAUT = ['Épaule', 'Coude et avant-bras', 'Poignet et main'], BAS = ['Hanche', 'Genou', 'Cheville et pied'];
const lienMuscle = (m: string) => chercher(m.replace(/\(.*\)/, '').replace(/^(Longs?|Grand|Moyen|Petit) et .*? /, '$1 '), 8).find((r) => r.type === 'structure' && PAR_ID.get(r.id)?.sys === 'muscles')?.lien;

/** Lecture en va-et-vient, ou en boucle pour les mouvements circulaires. */
function useLecture(cle: string, boucle: boolean) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [temps, setTemps] = useState(0), [joue, setJoue] = useState(!calme), [vitesse, setVitesse] = useState('1');
  const phase = useRef(0);
  useEffect(() => { phase.current = 0; setTemps(0); setJoue(!calme); }, [cle, calme]);
  useEffect(() => {
    if (!joue) return;
    let id = 0, avant = performance.now();
    const pas = (t: number) => {
      if (!adresse().startsWith('#/animations')) { avant = t; id = requestAnimationFrame(pas); return; } // écran gardé mais caché
      phase.current = (phase.current + ((t - avant) / 1000) * (+vitesse / 2.6)) % (boucle ? 1 : 2.3); avant = t;
      const p = phase.current; // court arrêt au bout du mouvement
      setTemps(boucle ? p : p < 1 ? p : p < 1.15 ? 1 : p < 2.15 ? 2.15 - p : 0);
      id = requestAnimationFrame(pas);
    };
    id = requestAnimationFrame(pas); return () => cancelAnimationFrame(id);
  }, [joue, vitesse, boucle]);
  return { temps, joue, vitesse, setVitesse, basculer: () => setJoue((j) => !j), regler: (t: number) => { setJoue(false); phase.current = t; setTemps(t); } };
}

export function Animations({ route }: { route: Route }) {
  const [donnees, setDonnees] = useState<Donnees | null>(null), [schemas, setSchemas] = useState<Schemas | null>(null), [erreur, setErreur] = useState(false), [essai, setEssai] = useState(0);
  const etroit = useEtroit(), demande = route.chemin[1] ?? '';
  useEffect(() => { setErreur(false); Promise.all([chargerAnimations(), chargerSchemas()]).then(([a, s]) => { setDonnees(a); setSchemas(s); }, () => setErreur(true)); }, [essai]);
  const mvt = donnees?.mouvements.find((m) => m.id === demande), type = TYPES.indexOf(demande.replace('type-', ''));
  useEffect(() => { document.querySelector('.animations .sommaire [aria-current=true]')?.scrollIntoView({ block: 'nearest' }); }, [demande, donnees]);
  const groupes = useMemo(() => [...grouper(donnees?.mouvements ?? [], (m) => m.groupe)], [donnees]);
  const choisi = mvt ?? (type < 0 && !etroit ? donnees?.mouvements[0] : undefined);
  if (erreur) return <div className="page"><h1>Animations</h1><p role="alert">Les animations n’ont pas pu être chargées.</p><button className="bouton" onClick={() => setEssai((n) => n + 1)}>Réessayer</button></div>;
  if (!donnees || !schemas) return <p className="etat-scene" role="status"><span className="tournis" />Chargement des animations…</p>;
  const enLecture = !!mvt || type >= 0;
  return (
    <div className={`animations${etroit && enLecture ? ' lecture' : ''}`}>
      <nav className="sommaire" aria-label="Mouvements">
        <h1>Animations</h1>
        <section><h2>Types d’articulations synoviales</h2><ul>{TYPES.map((t, i) => <li key={t}><a href={`#/animations/type-${t}`} aria-current={i === type}>{cartesTypes[i]?.recto ?? t}</a></li>)}</ul></section>
        {groupes.map(([g, l]) => <section key={g}><h2>{g}</h2><ul>{l.map((m) => <li key={m.id}><a href={`#/animations/${m.id}`} aria-current={m.id === choisi?.id}>{m.nom}</a></li>)}</ul></section>)}
      </nav>
      {(!etroit || enLecture) && (type >= 0
        ? <LecteurSchema key={type} schema={schemas[TYPES[type]]} carte={cartesTypes[type]} nom={TYPES[type]} />
        : choisi && <Lecteur donnees={donnees} mvt={choisi} />)}
    </div>
  );
}
type Lecture = ReturnType<typeof useLecture>;
function Commandes({ l, valeur }: { l: Lecture; valeur?: string }) {
  return (
    <div className="lecteur">
      <button type="button" className="bouton principal rond" aria-label={l.joue ? 'Mettre en pause' : 'Lire'} onClick={l.basculer}>{l.joue ? <Pause size={20} /> : <Play size={20} />}</button>
      <input type="range" min={0} max={1} step={0.005} value={l.temps} aria-label="Avancement du mouvement" aria-valuetext={valeur} onChange={(e) => l.regler(+e.target.value)} />
      {valeur && <output>{valeur}</output>}
      <Choix nom="Vitesse" valeur={l.vitesse} options={[{ id: '0.4', nom: 'Lente' }, { id: '1', nom: 'Normale' }]} onChange={l.setVitesse} />
    </div>
  );
}

function LecteurSchema({ schema, carte, nom }: { schema: Schemas[string]; carte?: (typeof CARTES)[number]; nom: string }) {
  const l = useLecture(nom, true);
  return (
    <article className="mouvement">
      <Retour href="#/animations">Tous les mouvements</Retour>
      <div className="scene-mouvement"><Schema schema={schema} temps={l.temps} nom={carte?.recto ?? nom} /></div>
      <Commandes l={l} />
      <div className="texte-mouvement">
        <h2>Articulation {carte?.recto.toLowerCase()}</h2>
        {carte && <dl className="infos">{carte.verso.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        <p className="aide">Pièce claire : os fixe. Pièce verte : os mobile. Traits rouges : axes du mouvement. <a href="#/cours/anatomie-generale-articulations">Lire le cours</a></p>
      </div>
    </article>
  );
}

function Lecteur({ donnees, mvt }: { donnees: Donnees; mvt: Mouvement }) {
  const l = useLecture(mvt.id, mvt.cycle), scene = useRef<Scene3D | null>(null), [pret, setPret] = useState(false), poses = useRef(new Map<string, Matrix4>()), [touche, setTouche] = useState<Instance | null>(null);
  useEffect(noterJour, []);
  const oter = HAUT.includes(mvt.groupe) ? /^(clavicule|scapula|humerus|ulna|radius|carpe|main\d-\d)\.l$/ : BAS.includes(mvt.groupe) ? /^(femur|patella|tibia|talus|pied|orteil\d-\d)\.l$/ : null;
  const osDe = useCallback((i: Instance) => donnees.os[`${i.id}|${i.cote}`], [donnees]);
  const cleOter = oter?.source ?? '';
  const habiller = useCallback((i: Instance) => {
    const o = osDe(i), visible = !!o && !(cleOter && new RegExp(cleOter).test(o)); // le membre opposé gênerait la vue de profil
    return { opacite: visible ? 1 : 0, teinte: touche && i.id === touche.id && i.cote === touche.cote ? ACCENT_3D : undefined };
  }, [osDe, cleOter, touche]);
  const cadrer = useCallback((instantane: boolean) => {
    const [a, b] = mvt.boite; scene.current?.cadrer(new Box3(new Vector3(...a), new Vector3(...b)), VUES[mvt.vue], instantane);
  }, [mvt]);
  useEffect(() => { if (pret) cadrer(false); }, [pret, cadrer]);
  useEffect(() => {
    if (!pret) return;
    const m = new Map(Object.entries(mvt.pistes).map(([os, p]) => [os, interpoler(p, l.temps, new Matrix4())]));
    poses.current = m;
    scene.current?.poser((i) => m.get(osDe(i)) ?? null);
  }, [pret, mvt, l.temps, osDe]);
  const translation = mvt.id === 'mandibule-protrusion', valeur = `${Math.round(angle(mvt.angles, l.temps))}${translation ? ' mm' : '°'}`;
  return (
    <article className="mouvement">
      <Retour href="#/animations">Tous les mouvements</Retour>
      <div className="scene-mouvement"><Visionneuse nom={mvt.nom} systemes={SYSTEMES_ANIMES} habiller={habiller} onPret={(s) => { scene.current = s; setPret(false); }} onCharge={() => { cadrer(true); setPret(true); }}
        viser={(s, x, y) => s.viserPose(x, y, poses.current, osDe)} infobulle={(i) => PAR_ID.get(i.instance.id)!.fr} onToucher={(i) => setTouche(i?.instance ?? null)}>
        {touche && <p className="nom-survol"><a href={`#/atlas/${touche.id}`}>{PAR_ID.get(touche.id)!.fr}</a></p>}
      </Visionneuse></div>
      <Commandes l={l} valeur={valeur} />
      <div className="texte-mouvement">
        <h2>{mvt.nom}</h2>
        <p>{mvt.description}</p>
        <dl className="infos">
          <div><dt>Articulation</dt><dd>{mvt.articulation}</dd></div><div><dt>Plan</dt><dd>{mvt.plan}</dd></div><div><dt>Axe</dt><dd>{mvt.axe}</dd></div>
          <div><dt>Amplitude</dt><dd>{mvt.cycle ? 'variable selon la direction' : `environ ${mvt.amplitude}${translation ? ' mm' : '°'}`}</dd></div>
          <div><dt>Muscles moteurs</dt><dd>{mvt.muscles.map((m, i) => { const u = lienMuscle(m); return <span key={m}>{i > 0 && ', '}{u ? <a href={u}>{m}</a> : m}</span>; })}</dd></div>
        </dl>
      </div>
    </article>
  );
}
const SYSTEMES_ANIMES = ['os', 'articulations'] as const;
