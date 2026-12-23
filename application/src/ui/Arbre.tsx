import { useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { NOM_SYSTEME, STRUCTURES } from '../noyau/donnees';
import { normaliser } from '../noyau/texte';
import type { IdRegion, IdSysteme } from '../noyau/types';
import { grouper } from '../noyau/grouper';

interface Props { systemes: readonly IdSysteme[]; region: IdRegion | ''; masques: ReadonlySet<string>; selection: string | null; onChoisir: (id: string) => void; onMasquer: (ids: string[], cacher: boolean) => void }

/** Liste des structures affichées, rangées par système puis par groupe anatomique. */
export function Arbre({ systemes, region, masques, selection, onChoisir, onMasquer }: Props) {
  const [filtre, setFiltre] = useState(''), [ouvert, setOuvert] = useState<string>(systemes[0] ?? '');
  const f = normaliser(filtre);
  const arbre = useMemo(() => systemes.filter((s) => s !== 'insertions').map((sys) => {
    const l = STRUCTURES.filter((s) => s.sys === sys && (!region || s.region === region) && (!f || normaliser(s.fr).includes(f)));
    const g = [...grouper(l, (s) => s.groupe || 'Autres')].sort((a, b) => a[0].localeCompare(b[0], 'fr')).map(([nom, x]) => [nom, x.sort((a, b) => a.fr.localeCompare(b.fr, 'fr', { numeric: true }))] as const);
    return { sys, n: l.length, g };
  }), [systemes, region, f]);
  const estCache = (id: string) => masques.has(id);
  const Oeil = ({ ids, nom }: { ids: string[]; nom: string }) => { const cache = ids.every(estCache); return <button type="button" className="oeil" aria-label={`${cache ? 'Afficher' : 'Masquer'} ${nom}`} aria-pressed={cache} onClick={() => onMasquer(ids, !cache)}>{cache ? <EyeOff size={16} /> : <Eye size={16} />}</button>; };
  return (
    <div className="arbre">
      <input className="champ" type="search" placeholder="Filtrer la liste" aria-label="Filtrer la liste" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
      {arbre.every((a) => !a.n) && <p className="vide">Aucune structure affichée ne correspond.</p>}
      {arbre.filter((a) => a.n).map(({ sys, n, g }) => {
        const deplie = !!f || ouvert === sys;
        return (
          <section key={sys}>
            <h3><button type="button" aria-expanded={deplie} onClick={() => setOuvert(ouvert === sys ? '' : sys)}>{NOM_SYSTEME[sys]} <small>{n}</small></button></h3>
            {deplie && g.map(([nom, l]) => (
              <details key={nom} open={!!f || g.length < 4 || l.some((s) => s.id === selection)}>
                <summary><span>{nom}</span><Oeil ids={l.map((s) => s.id)} nom={nom} /></summary>
                <ul>{l.map((s) => <li key={s.id}><button type="button" aria-current={s.id === selection} onClick={() => onChoisir(s.id)}>{s.fr}</button><Oeil ids={[s.id]} nom={s.fr} /></li>)}</ul>
              </details>
            ))}
          </section>
        );
      })}
    </div>
  );
}
