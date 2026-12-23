import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Box, MapPin } from 'lucide-react';
import { lireEtat } from '../etat/magasin';
import { aller } from '../etat/route';
import { chercher, recents } from '../noyau/recherche';
import { Dialogue } from './commun';

const ICONES = { structure: Box, repere: MapPin, cours: BookOpen };

export function Recherche({ onFermer }: { onFermer: () => void }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0);
  const res = useMemo(() => (q.trim() ? chercher(q) : recents(lireEtat().vus)), [q]);
  useEffect(() => setI(0), [q]);
  useEffect(() => { document.getElementById(`res-${i}`)?.scrollIntoView({ block: 'nearest' }); }, [i]);
  const ouvrir = (n: number) => { if (res[n]) { aller(res[n].lien); onFermer(); } };
  return (
    <Dialogue titre="Rechercher" onFermer={onFermer} classe="recherche">
      <input className="champ" type="search" autoFocus value={q} placeholder="Os, muscle, nerf, repère, chapitre…" aria-label="Rechercher"
        role="combobox" aria-expanded={res.length > 0} aria-controls="resultats" aria-activedescendant={res[i] ? `res-${i}` : undefined}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setI((n) => Math.min(n + 1, res.length - 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setI((n) => Math.max(n - 1, 0)); }
          if (e.key === 'Enter') ouvrir(i);
        }} />
      {!q.trim() && <p className="aide">{res.length ? 'Dernières fiches ouvertes' : 'Par exemple : fémur, nerf médian, valve mitrale. Le latin et l’anglais marchent aussi.'}</p>}
      <ul id="resultats" role="listbox" className="resultats">
        {res.map((r, n) => { const I = ICONES[r.type]; return <li key={r.type + r.id} id={`res-${n}`} role="option" aria-selected={n === i} onClick={() => ouvrir(n)}><I size={18} aria-hidden /><span>{r.titre}</span><small>{r.detail}</small></li>; })}
      </ul>
      {q.trim() && !res.length && <p className="vide">Rien ne correspond à « {q} ». Vérifiez l’orthographe ou essayez le nom latin.</p>}
    </Dialogue>
  );
}
