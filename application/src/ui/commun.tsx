import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Star, X } from 'lucide-react';
import { hote } from '../etat/hote';
import { basculerFavori, useEtat } from '../etat/magasin';

export function BoutonIcone({ nom, actif, onClick, children, desactive, texte }: { nom: string; actif?: boolean; onClick: () => void; children: ReactNode; desactive?: boolean; texte?: string }) {
  return <button type="button" className="bouton-icone" title={nom} aria-label={texte ?? nom} aria-pressed={actif} disabled={desactive} onClick={onClick}>{children}{texte && <span>{texte}</span>}</button>;
}
export function Favori({ id, nom }: { id: string; nom: string }) {
  const actif = useEtat().favoris.includes(id);
  return <BoutonIcone nom={actif ? `Retirer ${nom} des favoris` : `Ajouter ${nom} aux favoris`} actif={actif} onClick={() => basculerFavori(id)}><Star size={18} fill={actif ? 'currentColor' : 'none'} /></BoutonIcone>;
}
export const Retour = ({ href, children }: { href: string; children: ReactNode }) => <a className="retour" href={href}><ChevronLeft size={20} aria-hidden />{children}</a>;
export interface Ligne { id: string; titre: string; texte?: string; lien: string; Icone?: typeof Star }
/** Liste de destinations, une par ligne. */
export const Lignes = ({ liste }: { liste: Ligne[] }) => (
  <ul className="groupe lignes">{liste.map(({ id, titre, texte, lien, Icone }) => <li key={id}><a href={lien}>{Icone && <Icone size={22} aria-hidden />}<span><strong>{titre}</strong>{texte && <small>{texte}</small>}</span><ChevronRight size={18} aria-hidden /></a></li>)}</ul>
);
/** L'action à faire maintenant : une seule par écran. */
export function AFaire({ titre, texte, bouton, lien, onClick }: { titre: string; texte: string; bouton: string; lien?: string; onClick?: () => void }) {
  return <section className="a-faire"><h2>{titre}</h2><p>{texte}</p>{lien ? <a className="bouton principal" href={lien}>{bouton}</a> : <button type="button" className="bouton principal" onClick={onClick}>{bouton}</button>}</section>;
}
/** Choix exclusif présenté en ligne. Au clavier : une seule étape de tabulation, puis les flèches. */
export function Choix<T extends string>({ nom, valeur, options, onChange }: { nom: string; valeur: T; options: { id: T; nom: string }[]; onChange: (v: T) => void }) {
  const fleche = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
    e.preventDefault(); const i = (options.findIndex((o) => o.id === valeur) + d + options.length) % options.length;
    onChange(options[i].id); (e.currentTarget.children[i] as HTMLElement).focus();
  };
  return (
    <div className="choix" role="radiogroup" aria-label={nom} onKeyDown={fleche}>
      {options.map((o) => <button key={o.id} type="button" role="radio" aria-checked={o.id === valeur} tabIndex={o.id === valeur ? 0 : -1} onClick={() => onChange(o.id)}>{o.nom}</button>)}
    </div>
  );
}
export function Dialogue({ titre, onFermer, children, classe = '' }: { titre: string; onFermer: () => void; children: ReactNode; classe?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.querySelector<HTMLElement>('input, textarea')?.focus(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className={`dialogue ${classe}`} aria-label={titre} onCancel={(e) => { e.preventDefault(); onFermer(); }} onClick={(e) => e.target === ref.current && onFermer()}>
      <div className="dialogue-corps"><header><h2>{titre}</h2><BoutonIcone nom="Fermer" onClick={onFermer}><X size={20} /></BoutonIcone></header>{children}</div>
    </dialog>
  );
}
export const Jauge = ({ valeur, total, nom }: { valeur: number; total: number; nom: string }) => <progress className="jauge" value={Math.min(valeur, total)} max={total || 1} aria-label={nom} />;
export function telecharger(nom: string, contenu: Blob) {
  if (hote.partager) { const l = new FileReader(); l.onload = () => hote.partager!(nom, contenu.type, (l.result as string).split(',')[1]); l.readAsDataURL(contenu); return; }
  // Sur l'écran d'accueil d'un téléphone, un téléchargement peut rester sans suite : on passe par la feuille de partage.
  const f = new File([contenu], nom, { type: contenu.type });
  if (matchMedia('(display-mode: standalone) and (pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { navigator.share({ files: [f] }).catch((e: Error) => { if (e.name !== 'AbortError') enregistrerFichier(nom, contenu); }); return; }
  enregistrerFichier(nom, contenu);
}
function enregistrerFichier(nom: string, contenu: Blob) {
  const a = document.createElement('a'), u = URL.createObjectURL(contenu);
  a.href = u; a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
