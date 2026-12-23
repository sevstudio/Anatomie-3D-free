import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Camera as Photo, Ellipsis, Expand, EyeOff, Focus, Hand, Layers, List, MessageSquareText, Palette, Pencil, RotateCcw, Scan, ScissorsLineDashed, Undo2, X } from 'lucide-react';
import { hote } from '../etat/hote';
import { Color } from 'three';
import { lireEtat, modifier, useEtat } from '../etat/magasin';
import { aller, type Route } from '../etat/route';
import { COTES, PAR_ID, REGIONS, REPERES_PAR_HOTE, STRUCTURES, SYSTEMES } from '../noyau/donnees';
import type { Cote, IdRegion, IdSysteme } from '../noyau/types';
import { type Insertion, type Instance, listerInsertions } from '../scene/modeles';
import type { Apparence, Scene3D, Vue } from '../scene/Scene3D';
import { type Etiquette, Visionneuse } from '../scene/Visionneuse';
import { Arbre } from '../ui/Arbre';
import { BoutonIcone, Choix, Dialogue, Favori, telecharger } from '../ui/commun';
import { Crayon } from '../ui/Crayon';
import { Fiche } from '../ui/Fiche';
import { useEtroit, useMoyen } from '../ui/ecran';

type Mode = 'normal' | 'fantome' | 'isole';
interface Selection { id: string; cote: Cote }
const VUES: { id: Vue; nom: string }[] = [{ id: 'face', nom: 'Face' }, { id: 'dos', nom: 'Dos' }, { id: 'droite', nom: 'Droite' }, { id: 'gauche', nom: 'Gauche' }, { id: 'dessus', nom: 'Dessus' }, { id: 'dessous', nom: 'Dessous' }];
const PRESETS: { nom: string; systemes: IdSysteme[] }[] = [
  { nom: 'Squelette', systemes: ['os'] },
  { nom: 'Muscles', systemes: ['os', 'muscles', 'sens'] },
  { nom: 'Vaisseaux', systemes: ['os', 'coeur', 'arteres', 'veines'] },
  { nom: 'Organes', systemes: ['os', 'respiratoire', 'coeur', 'digestif', 'urinaire', 'endocrine', 'lymphe'] },
  { nom: 'Nerfs', systemes: ['os', 'cerveau', 'nerfs'] },
];
export const ACCENT_3D = 0x00a08a;
/** Une couleur stable par structure, la même des deux côtés du corps. */
const rangs = new Map(STRUCTURES.map((s, i) => [s.id, i]));
const couleur = new Color(), teinte = (id: string) => { const n = rangs.get(id) ?? 0; return couleur.setHSL((n * 0.618034) % 1, 0.55, 0.45 + (n % 3) * 0.09).getHex(); };
const estSysteme = (s: string): s is IdSysteme => SYSTEMES.some((x) => x.id === s);

export function Atlas({ route }: { route: Route }) {
  const etat = useEtat(), etroit = useEtroit(), moyen = useMoyen();
  const [systemes, setSystemes] = useState<IdSysteme[]>(['os']);
  const [region, setRegion] = useState<IdRegion | ''>('');
  const [cote, setCote] = useState<Cote>('');
  const [mode, setMode] = useState<Mode>('normal');
  const [selection, setSelection] = useState<Selection | null>(null);
  const [repere, setRepere] = useState<string | null>(null);
  const [masques, setMasques] = useState<ReadonlySet<string>>(new Set());
  const [historique, setHistorique] = useState<ReadonlySet<string>[]>([]);
  const [panneau, setPanneau] = useState<'systemes' | 'liste' | 'vues' | null>(moyen ? null : 'systemes');
  const [outil, setOutil] = useState<'coupe' | 'eclate' | 'crayon' | null>(null);
  const [peler, setPeler] = useState(false), [plus, setPlus] = useState(false);
  const [etiqueter, setEtiqueter] = useState(true);
  const [avecInsertions, setAvecInsertions] = useState(false), [colorier, setColorier] = useState(false);
  const [axe, setAxe] = useState<'x' | 'y' | 'z'>('x');
  const [position, setPosition] = useState(50), [inverse, setInverse] = useState(false), [eclat, setEclat] = useState(0);
  const [nommer, setNommer] = useState<string | null>(null), [message, setMessage] = useState('');
  const [insertions, setInsertions] = useState<Insertion[]>([]);
  const [fichePliee, setFichePliee] = useState(false);
  const scene = useRef<Scene3D | null>(null), calque = useRef<HTMLCanvasElement | null>(null);
  const aCadrer = useRef<{ filtre?: (i: Instance) => boolean; vue?: Vue; camera?: Parameters<Scene3D['voler']>[0] } | null>({ vue: 'face' });

  useEffect(() => { listerInsertions().then(setInsertions, () => {}); }, []);
  const cadrer = useCallback((d: NonNullable<typeof aCadrer.current>, instantane = false) => {
    const s = scene.current; if (!s) return;
    if (d.camera) s.voler(d.camera, instantane); else s.cadrer(d.filtre ? s.boiteUtile((i) => s.opacite(i) > 0 && d.filtre!(i)) : s.boite((i) => s.opacite(i) > 0), d.vue, instantane);
  }, []);

  // L'adresse décide de l'ouverture : une structure, une liste de systèmes ou une vue enregistrée.
  const adresse = route.chemin[1] ?? '', requete = route.params.toString();
  useEffect(() => {
    const p = new URLSearchParams(requete), s = PAR_ID.get(adresse), vue = lireEtat().vues.find((v) => v.id === p.get('vue'));
    setMasques(new Set()); setHistorique([]);
    if (vue) {
      setSystemes(vue.systemes); setRegion(vue.region); setMasques(new Set(vue.masques)); setMode(vue.mode); setSelection(vue.selection ? { id: vue.selection, cote: '' } : null);
      aCadrer.current = { camera: vue.camera };
    } else if (s) {
      setSystemes((l) => (l.includes(s.sys) ? l : s.sys === 'femme' ? ['femme'] : [...new Set<IdSysteme>(['os', s.sys])]));
      setRegion(''); setCote('');
      const r = p.get('repere'); setRepere(r);
      setSelection({ id: s.id, cote: '' }); setMode(s.sys === 'os' && !r && !s.groupe.startsWith('Osselets') ? 'normal' : 'fantome'); setFichePliee(false);
      aCadrer.current = { filtre: (i) => i.id === s.id };
      if (moyen) setPanneau(null);
    } else {
      const l = (p.get('sys') ?? '').split(',').filter(estSysteme), r = p.get('region') as IdRegion | null;
      if (l.length) setSystemes(l);
      setRegion(r && REGIONS.some((x) => x.id === r) ? r : ''); setSelection(null); setMode('normal');
      aCadrer.current = { vue: 'face' };
    }
    requestAnimationFrame(() => { if (aCadrer.current && scene.current?.modeles.length) { cadrer(aCadrer.current); } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adresse, requete]);

  const structure = selection && PAR_ID.get(selection.id);
  const affiches = useMemo(() => (avecInsertions && structure && !systemes.includes('insertions') ? [...systemes, 'insertions' as const] : systemes), [systemes, avecInsertions, structure]);
  const habiller = useCallback((i: Instance): Apparence => {
    const s = PAR_ID.get(i.id)!;
    if (i.sys === 'insertions') {
      const lie = selection && (i.id === `ins-${selection.id}` || i.hote === selection.id);
      return { opacite: avecInsertions && selection ? (lie ? 1 : 0) : region && s.region !== region ? 0 : 1 };
    }
    const choisi = selection?.id === i.id && (!selection.cote || selection.cote === i.cote);
    if (masques.has(i.id) || (cote && i.cote && i.cote !== cote) || (region && s.region !== region && !choisi)) return { opacite: 0 };
    if (choisi) return { opacite: 1, teinte: avecInsertions && structure?.sys === 'os' ? undefined : ACCENT_3D };
    if (selection && mode === 'isole') return { opacite: 0 };
    if (selection && mode === 'fantome') return { opacite: i.sys === 'peau' ? 0.06 : avecInsertions && i.sys === 'os' ? 0.999 : 0.16 };
    return { opacite: i.sys === 'peau' && systemes.length > 1 ? 0.2 : 1, teinte: colorier ? teinte(i.id) : undefined };
  }, [selection, structure, masques, cote, region, mode, systemes, avecInsertions, colorier]);

  const choisir = useCallback((id: string, c: Cote = '', cadre = false) => {
    const s = PAR_ID.get(id); if (!s) return;
    if (!systemes.includes(s.sys)) { aller(`#/atlas/${id}`); return; }
    setSelection({ id, cote: c }); setRepere(null); setFichePliee(false);
    if (moyen) setPanneau(null);
    if (cadre) requestAnimationFrame(() => cadrer({ filtre: (i) => i.id === id && (!c || i.cote === c) }));
  }, [systemes, moyen, cadrer]);
  const masquer = useCallback((ids: string[], cacher: boolean) => {
    setHistorique((h) => [...h.slice(-30), masques]);
    const m = new Set(masques); for (const id of ids) if (cacher) m.add(id); else m.delete(id);
    setMasques(m); if (selection && cacher && ids.includes(selection.id)) setSelection(null);
  }, [masques, selection]);
  const basculer = (id: IdSysteme) => setSystemes((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  useEffect(() => {
    const s = scene.current; if (!s) return;
    if (outil !== 'coupe') { s.couper(null); return; }
    const b = s.boite((i) => s.opacite(i) > 0); if (b.isEmpty()) return;
    const v = b.min[axe] + ((b.max[axe] - b.min[axe]) * position) / 100, sens = inverse ? 1 : -1;
    s.couper([axe === 'x' ? sens : 0, axe === 'y' ? sens : 0, axe === 'z' ? sens : 0], -sens * v);
  }, [outil, axe, position, inverse, systemes, region]);
  useEffect(() => { scene.current?.eclater(outil === 'eclate' ? eclat / 100 : 0); }, [outil, eclat, systemes, region]);

  const etiquettes = useMemo<Etiquette[]>(() => {
    if (!selection || (outil === 'eclate' && eclat)) return [];
    const l = REPERES_PAR_HOTE.get(selection.id) ?? [], c = selection.cote || (l.some((r) => r.cote === 'd') ? 'd' : '');
    return l.filter((r) => (r.cote === c || !r.cote) && (etiqueter || r.id === repere)).map((r) => ({ id: r.id, p: r.p, texte: r.fr, active: r.id === repere }));
  }, [selection, etiqueter, repere, outil, eclat]);
  const montrerRepere = (id: string) => {
    setRepere(id);
    const l = REPERES_PAR_HOTE.get(selection!.id)!.filter((r) => r.id === id), r = l.find((x) => x.cote === (selection!.cote || 'd')) ?? l[0], s = scene.current;
    if (!r || !s || !s.masque(r.p)) return;
    s.montrerPoint(r.p, s.boite((i) => i.id === selection!.id && (!r.cote || i.cote === r.cote)));
  };
  const photo = () => {
    const fond = getComputedStyle(document.documentElement).getPropertyValue('--fond-scene').trim() || '#ffffff';
    scene.current!.capturer(fond, calque.current).toBlob((b) => b && telecharger(`anatomie-3d-${structure?.id ?? 'atlas'}.png`, b));
    if (!hote.partager) setMessage('Image enregistrée dans vos téléchargements.');
  };
  useEffect(() => { if (message) { const t = setTimeout(() => setMessage(''), 3500); return () => clearTimeout(t); } }, [message]);
  const enregistrer = (nom: string) => {
    const camera = scene.current!.lireCamera();
    modifier((e) => ({ vues: [...e.vues, { id: crypto.randomUUID(), nom: nom.trim() || 'Vue sans nom', date: Date.now(), systemes, region, masques: [...masques], selection: selection?.id ?? null, mode, camera }] }));
    setNommer(null); setMessage('Vue enregistrée dans Mon espace.');
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (scene.current?.rendu.domElement.closest('[inert]') || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') { if (plus) setPlus(false); else setSelection(null); }
      if (e.key === 'h' && selection) masquer([selection.id], true);
      if (e.key === 'i' && selection) setMode((m) => (m === 'isole' ? 'normal' : 'isole'));
      if (e.key === 'f') cadrer(selection ? { filtre: (i) => i.id === selection.id } : {});
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [selection, masquer, cadrer, plus]);

  // Sur téléphone et tablette, un seul panneau à la fois : la liste passe devant la fiche, qui revient quand on la ferme.
  const fiche = structure && !(moyen && panneau) ? structure : null, ficheOuverte = !!fiche && !fichePliee;
  const marges = etroit ? { bas: fiche ? (fichePliee ? 190 : innerHeight * 0.42 + 84) : 160, haut: 70 } : { gauche: panneau ? 408 : 108, droite: fiche ? (innerWidth <= 900 ? 308 : 368) : 0, bas: 76 };
  const agir = (f: () => void) => () => { setPlus(false); f(); };
  return (
    <div className="atlas">
      <Visionneuse nom="Atlas en 3D" systemes={affiches} habiller={habiller} marges={marges} etiquettes={etiquettes} onEtiquette={montrerRepere}
        onPret={(s) => { scene.current = s; }}
        onCharge={() => { if (aCadrer.current) { cadrer(aCadrer.current, true); aCadrer.current = null; } }}
        infobulle={etat.survol ? (i) => PAR_ID.get(i.instance.id)!.fr : undefined}
        onToucher={(i) => {
          setPlus(false);
          if (!i) { setSelection(null); return; }
          const id = i.instance.sys === 'insertions' ? i.instance.id.slice(4) : i.instance.id;
          if (peler) masquer([id], true); else choisir(id, i.instance.cote);
        }}>
        {outil === 'crayon' && <Crayon calque={calque} onFermer={() => setOutil(null)} />}
      </Visionneuse>

      <div className="onglets-atlas" data-lentille>
        <BoutonIcone nom="Systèmes" texte="Systèmes" actif={panneau === 'systemes'} onClick={() => setPanneau((p) => (p === 'systemes' ? null : 'systemes'))}><Layers size={18} /></BoutonIcone>
        <BoutonIcone nom="Liste des structures" texte="Liste" actif={panneau === 'liste'} onClick={() => setPanneau((p) => (p === 'liste' ? null : 'liste'))}><List size={18} /></BoutonIcone>
        <BoutonIcone nom="Vues enregistrées" texte="Vues" actif={panneau === 'vues'} onClick={() => setPanneau((p) => (p === 'vues' ? null : 'vues'))}><Bookmark size={18} /></BoutonIcone>
      </div>
      {panneau && (
        <aside className="panneau gauche" aria-label={panneau === 'systemes' ? 'Systèmes affichés' : panneau === 'vues' ? 'Vues enregistrées' : 'Structures affichées'}>
          {moyen && <BoutonIcone nom="Fermer" onClick={() => setPanneau(null)}><X size={20} /></BoutonIcone>}
          {panneau === 'systemes' ? <>
            <ul className="puces presets">{PRESETS.map((p) => <li key={p.nom}><button type="button" aria-pressed={p.systemes.join() === systemes.join()} onClick={() => setSystemes(p.systemes)}>{p.nom}</button></li>)}</ul>
            <ul className="systemes">{SYSTEMES.map((s) => <li key={s.id}><label><input type="checkbox" checked={systemes.includes(s.id)} onChange={() => basculer(s.id)} /><i style={{ background: s.couleur }} />{s.nom}</label></li>)}</ul>
            <label className="ligne">Région<select value={region} onChange={(e) => { setRegion(e.target.value as IdRegion); aCadrer.current = null; requestAnimationFrame(() => requestAnimationFrame(() => cadrer({}))); }}><option value="">Corps entier</option>{REGIONS.map((r) => <option key={r.id} value={r.id}>{r.nom}</option>)}</select></label>
            <div className="ligne">Côté<Choix nom="Côté affiché" valeur={cote || 'tous'} options={[{ id: 'tous', nom: 'Les deux' }, { id: 'd', nom: 'Droit' }, { id: 'g', nom: 'Gauche' }]} onChange={(v) => setCote(v === 'tous' ? '' : (v as Cote))} /></div>
            <a className="bouton" href={`#/quiz/localiser?sys=${systemes.join()}&region=${region}`}>Quiz sur cette sélection</a>
          </> : panneau === 'vues' ? (etat.vues.length ? <ul className="liens">{etat.vues.toReversed().map((v) => <li key={v.id}><a href={`#/atlas?vue=${v.id}`} aria-current={route.params.get('vue') === v.id ? 'page' : undefined}>{v.nom}</a></li>)}</ul> : <p className="vide">Aucune vue pour le moment. « Plus » puis « Enregistrer cette vue » garde l’angle et les structures affichées, pour les retrouver ici.</p>) : <Arbre systemes={systemes} region={region} masques={masques} selection={selection?.id ?? null} onChoisir={(id) => choisir(id, '', true)} onMasquer={masquer} />}
        </aside>
      )}

      {fiche && (
        <aside className={`panneau droite${ficheOuverte ? '' : ' plie'}`} aria-label={`Fiche : ${fiche.fr}`}>
          <header>
            <h2>{etroit ? <button type="button" className="titre-pliable" aria-expanded={ficheOuverte} onClick={() => setFichePliee((p) => !p)}>{fiche.fr}</button> : fiche.fr}</h2>
            <Favori id={fiche.id} nom={fiche.fr} />
            <BoutonIcone nom="Fermer la fiche" onClick={() => setSelection(null)}><X size={20} /></BoutonIcone>
          </header>
          <div className="actions-fiche">
            <Choix nom="Autres structures" valeur={mode} options={[{ id: 'normal', nom: 'Tout' }, { id: 'fantome', nom: 'Transparent' }, { id: 'isole', nom: 'Seule' }]} onChange={setMode} />
            <BoutonIcone nom="Centrer sur la structure" onClick={() => cadrer({ filtre: (i) => i.id === fiche.id && (!selection!.cote || i.cote === selection!.cote) })}><Focus size={18} /></BoutonIcone>
            <BoutonIcone nom="Masquer la structure" onClick={() => masquer([fiche.id], true)}><EyeOff size={18} /></BoutonIcone>
            {(fiche.sys === 'muscles' || fiche.sys === 'os') && <BoutonIcone nom="Colorer les insertions : rouge pour l’origine, bleu pour la terminaison" texte="Insertions" actif={avecInsertions} onClick={() => setAvecInsertions((v) => !v)}><i className="pastille origine" /><i className="pastille terminaison" /></BoutonIcone>}
          </div>
          {ficheOuverte && <Fiche key={fiche.id} id={fiche.id} cote={selection!.cote} repere={repere} insertions={insertions} onRepere={montrerRepere} onStructure={(id) => choisir(id, selection!.cote, true)} />}
          {ficheOuverte && COTES[selection!.cote] && <button type="button" className="lien discret" onClick={() => setSelection({ id: fiche.id, cote: '' })}>Sélectionner les deux côtés</button>}
        </aside>
      )}

      <div className="outils">
        {outil === 'coupe' && <div className="reglage"><Choix nom="Plan de coupe" valeur={axe} options={[{ id: 'x', nom: 'Sagittal' }, { id: 'z', nom: 'Frontal' }, { id: 'y', nom: 'Transversal' }]} onChange={setAxe} /><input type="range" min={0} max={100} step={0.5} value={position} aria-label="Position du plan" onChange={(e) => setPosition(+e.target.value)} /><button type="button" className="lien" onClick={() => setInverse((v) => !v)}>Inverser</button></div>}
        {outil === 'eclate' && <div className="reglage"><label>Écartement<input type="range" min={0} max={120} value={eclat} onChange={(e) => setEclat(+e.target.value)} /></label></div>}
        {peler && <div className="reglage"><p>Touchez une structure pour la retirer.</p><button type="button" className="lien" onClick={() => setPeler(false)}>Terminer</button></div>}
        {!etat.vus.length && !fiche && !outil && !peler && !plus && <p className="reglage">Touchez une structure pour ouvrir sa fiche.</p>}
        {plus && <ul id="menu-plus" className="menu-plus">
          <li><button type="button" aria-pressed={etiqueter} onClick={agir(() => setEtiqueter((v) => !v))}><MessageSquareText size={18} aria-hidden />Noms des repères</button></li>
          <li><button type="button" aria-pressed={colorier} onClick={agir(() => setColorier((v) => !v))}><Palette size={18} aria-hidden />Une couleur par structure</button></li>
          <li><button type="button" aria-pressed={outil === 'eclate'} onClick={agir(() => { setOutil((o) => (o === 'eclate' ? null : 'eclate')); if (!eclat) setEclat(35); })}><Expand size={18} aria-hidden />Écarter les structures</button></li>
          <li><button type="button" aria-pressed={outil === 'crayon'} onClick={agir(() => setOutil((o) => (o === 'crayon' ? null : 'crayon')))}><Pencil size={18} aria-hidden />Dessiner sur la vue</button></li>
          <li><button type="button" onClick={agir(photo)}><Photo size={18} aria-hidden />Télécharger une image</button></li>
          <li><button type="button" onClick={agir(() => setNommer(structure?.fr ?? ''))}><Bookmark size={18} aria-hidden />Enregistrer cette vue</button></li>
        </ul>}
        <div className="barre-outils" data-lentille role="toolbar" aria-label="Outils de l’atlas">
          <label className="menu-vue" title="Orientation"><Scan size={18} aria-hidden /><span>Orienter</span><select aria-label="Orienter la vue" value="" onChange={(e) => cadrer({ vue: e.target.value as Vue })}><option value="" disabled>Vue</option>{VUES.map((v) => <option key={v.id} value={v.id}>{v.nom}</option>)}</select></label>
          <BoutonIcone nom="Retirer les structures une à une" texte="Disséquer" actif={peler} onClick={() => setPeler((v) => !v)}><Hand size={18} /></BoutonIcone>
          <BoutonIcone nom="Annuler le dernier masquage" texte="Annuler" desactive={!historique.length} onClick={() => { setMasques(historique[historique.length - 1]); setHistorique((h) => h.slice(0, -1)); }}><Undo2 size={18} /></BoutonIcone>
          <BoutonIcone nom="Tout réafficher et recentrer" texte="Rétablir" onClick={() => { setMasques(new Set()); setHistorique([]); setSelection(null); setMode('normal'); setOutil(null); setPeler(false); setEclat(0); requestAnimationFrame(() => requestAnimationFrame(() => cadrer({ vue: 'face' }))); }}><RotateCcw size={18} /></BoutonIcone>
          <BoutonIcone nom="Couper le modèle par un plan" texte="Couper" actif={outil === 'coupe'} onClick={() => setOutil((o) => (o === 'coupe' ? null : 'coupe'))}><ScissorsLineDashed size={18} /></BoutonIcone>
          <button type="button" className="bouton-icone" aria-expanded={plus} aria-controls="menu-plus" onClick={() => setPlus((p) => !p)}><Ellipsis size={18} aria-hidden /><span>Plus</span></button>
        </div>
      </div>
      <p className="annonce" role="status">{message}</p>
      {!systemes.length && <p className="etat-scene">Cochez au moins un système pour afficher le modèle.</p>}
      {nommer !== null && <Dialogue titre="Enregistrer cette vue" onFermer={() => setNommer(null)}><form onSubmit={(e) => { e.preventDefault(); enregistrer(nommer); }}><label className="pile">Nom de la vue<input className="champ" autoFocus value={nommer} onChange={(e) => setNommer(e.target.value)} /></label><button className="bouton principal">Enregistrer</button></form></Dialogue>}
    </div>
  );
}
