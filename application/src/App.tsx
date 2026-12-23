import { Component, memo, type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Box, CircleHelp, House, Layers2, Play, Search, UserRound } from 'lucide-react';
import { hote } from './etat/hote';
import { useEtat } from './etat/magasin';
import { adresse, analyser, useRoute } from './etat/route';
import { Accueil } from './ecrans/Accueil';
import { Atlas, Entrainement, Coupes, Animations, Cours, Espace } from './ecrans/tous';
import { useLentilles } from './ui/lentille';
import { Recherche } from './ui/Recherche';

const MENU = [
  { id: '', nom: 'Accueil', Icone: House }, { id: 'atlas', nom: 'Atlas', Icone: Box }, { id: 'coupes', nom: 'Coupes', Icone: Layers2 }, { id: 'animations', nom: 'Animations', Icone: Play },
  { id: 'cours', nom: 'Cours', Icone: BookOpen }, { id: 'quiz', nom: 'Quiz', Icone: CircleHelp }, { id: 'espace', nom: 'Espace', Icone: UserRound },
];
/** Un écran en panne ne doit pas emporter le menu. */
class Garde extends Component<{ children: ReactNode }, { panne: boolean }> {
  state = { panne: false };
  static getDerivedStateFromError() { return { panne: true }; }
  render() { return this.state.panne ? <div className="page"><h1>Cet écran a rencontré un problème</h1><p>Vos données sont conservées.</p><button className="bouton principal" onClick={() => location.reload()}>Recharger</button></div> : this.props.children; }
}

const Ecran = memo(function Ecran({ page, hash, onRecherche }: { page: string; hash: string; onRecherche: () => void }) {
  const route = useMemo(() => analyser(hash), [hash]);
  return (
    <Garde>
      <Suspense fallback={<p className="etat-scene"><span className="tournis" />Chargement…</p>}>
        {page === '' && <Accueil onRecherche={onRecherche} />}
        {page === 'atlas' && <Atlas route={route} />}
        {page === 'coupes' && <Coupes />}
        {page === 'animations' && <Animations route={route} />}
        {page === 'cours' && <Cours route={route} />}
        {page === 'quiz' && <Entrainement route={route} />}
        {page === 'espace' && <Espace route={route} />}
        {!MENU.some((m) => m.id === page) && <div className="page"><h1>Page introuvable</h1><p><a href="#/">Revenir à l’accueil</a></p></div>}
      </Suspense>
    </Garde>
  );
});

/**
 * Écrans montés, avec l'adresse de chacun. Sur téléphone, un écran quitté reste monté, caché : le reconstruire laissait un fond vide à chaque onglet.
 * Un exercice en cours n'est pas gardé : il a un chronomètre et se reprend depuis la sauvegarde.
 */
function useEcrans(page: string, hash: string) {
  const vus = useRef(new Map<string, string>()), [prets, setPrets] = useState(0), telephone = hote.base !== undefined;
  // Les onglets de la barre se préparent un par un juste après l'ouverture.
  useEffect(() => { if (!telephone || prets >= ONGLETS.length) return; const t = setTimeout(() => setPrets(prets + 1), 500); return () => clearTimeout(t); }, [telephone, prets]);
  if (!telephone) return [[page, hash]];
  for (const id of ONGLETS.slice(0, prets)) if (!vus.current.has(id)) vus.current.set(id, `#/${id}`);
  if (page !== 'quiz' && (vus.current.get('quiz') ?? '#/quiz') !== '#/quiz') vus.current.set('quiz', '#/quiz');
  if (MENU.some((m) => m.id === page)) vus.current.set(page, hash);
  return vus.current.has(page) ? [...vus.current] : [...vus.current, [page, hash]];
}
const ONGLETS = ['atlas', 'cours', 'quiz', 'espace'];

export function App() {
  const route = useRoute(), { theme, verre } = useEtat(), [recherche, setRecherche] = useState(false);
  const page = route.chemin[0] ?? '', actuel = MENU.find((m) => m.id === page), ecrans = useEcrans(page, adresse());
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.classList.toggle('sans-verre', !verre); }, [theme, verre]);
  useEffect(() => { hote.theme?.(theme); }, [theme]);
  useLentilles(verre);
  useEffect(() => { document.title = actuel && actuel.id ? `${actuel.nom} · Anatomie 3D` : 'Anatomie 3D'; }, [actuel]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (((e.ctrlKey || e.metaKey) && e.key === 'k') || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))) { e.preventDefault(); setRecherche(true); } };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);
  const ouvrir = useCallback(() => setRecherche(true), []);
  return (
    <div className="application">
      <nav className="menu" aria-label="Navigation principale">
        <div className="onglets-menu verre" data-lentille>{MENU.map(({ id, nom, Icone }) => <a key={id} className={id === 'coupes' || id === 'animations' ? 'secondaire' : undefined} href={`#/${id}`} aria-current={page === id ? 'page' : undefined}><Icone size={21} aria-hidden /><span>{nom}</span></a>)}</div>
        <button type="button" className="verre" data-lentille onClick={ouvrir} title="Rechercher (Ctrl K)"><Search size={21} aria-hidden /><span>Chercher</span></button>
      </nav>
      {ecrans.map(([id, hash]) => <main key={id} inert={id !== page}><Ecran page={id} hash={hash} onRecherche={ouvrir} /></main>)}
      {recherche && <Recherche onFermer={() => setRecherche(false)} />}
    </div>
  );
}
