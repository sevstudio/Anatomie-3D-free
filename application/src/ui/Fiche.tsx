import { useEffect } from 'react';
import { PAR_ID, COTES, FICHES, MENTIONS, NOM_REGION, NOM_SYSTEME, REPERES_PAR_HOTE, SECTIONS, STRUCTURES, SYSTEMES } from '../noyau/donnees';
import type { Cote } from '../noyau/types';
import { marquerVu, modifier, useEtat } from '../etat/magasin';
import type { Insertion } from '../scene/modeles';

const liste = (l: Iterable<string>) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));

export function Fiche({ id, cote, repere, insertions, onRepere, onStructure }: { id: string; cote: Cote; repere: string | null; insertions: Insertion[]; onRepere: (id: string) => void; onStructure: (id: string) => void }) {
  const s = PAR_ID.get(id)!, etat = useEtat();
  useEffect(() => marquerVu(id), [id]);
  const fiches = FICHES[id] ?? [], reperes = (REPERES_PAR_HOTE.get(id) ?? []).filter((r, i, l) => (r.cote === cote || !r.cote || !l.some((x) => x.id === r.id && x.cote === cote)) && l.findIndex((x) => x.id === r.id && (x.cote === cote || !l.some((y) => y.id === r.id && y.cote === cote))) === i);
  const sections = liste([...fiches.map((f) => f.section), ...(MENTIONS[id] ?? [])]).filter((x) => SECTIONS.has(x)).slice(0, 6);
  const voisins = s.groupe ? STRUCTURES.filter((x) => x.sys === s.sys && x.groupe === s.groupe && x.id !== id).slice(0, 12) : [];
  const os = (role: 'o' | 't') => liste(insertions.filter((i) => i.id === `ins-${id}` && i.role === role && PAR_ID.has(i.hote)).map((i) => PAR_ID.get(i.hote)!.fr));
  const muscles = s.sys === 'os' ? liste(insertions.filter((i) => i.hote === id).map((i) => i.id.slice(4)).filter((x) => PAR_ID.has(x))) : [];
  const origines = os('o'), terminaisons = os('t');
  return (
    <div className="fiche">
      <p className="legende"><i style={{ background: SYSTEMES.find((x) => x.id === s.sys)!.couleur }} />{NOM_SYSTEME[s.sys]} · {NOM_REGION[s.region]}{cote && ` · côté ${COTES[cote] === 'droite' ? 'droit' : 'gauche'}`}</p>
      {(etat.latin && s.la || etat.anglais) && <dl className="noms">{etat.latin && s.la && <div><dt>Latin</dt><dd lang="la">{s.la}</dd></div>}{etat.anglais && <div><dt>Anglais</dt><dd lang="en">{s.en}</dd></div>}</dl>}
      {s.schema && <p>Forme schématique, modélisée pour cette application.</p>}
      {s.groupe && <p className="appartient">Fait partie de : {s.groupe}</p>}
      {fiches.map((f, i) => (
        <section key={i}>
          {fiches.length > 1 || !s.fr.toLowerCase().includes(f.nom.toLowerCase()) ? <h3>{f.nom}</h3> : null}
          <dl className="infos">{f.infos.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
      ))}
      {(origines.length > 0 || terminaisons.length > 0) && <section><h3>Insertions sur le modèle</h3><dl className="infos">{origines.length > 0 && <div><dt><i className="pastille origine" />Origine</dt><dd>{origines.join(', ')}</dd></div>}{terminaisons.length > 0 && <div><dt><i className="pastille terminaison" />Terminaison</dt><dd>{terminaisons.join(', ')}</dd></div>}</dl></section>}
      {reperes.length > 0 && <section><h3>{reperes.length > 1 ? `${reperes.length} repères` : 'Un repère'}</h3><ul className="puces">{reperes.map((r) => <li key={r.id}><button type="button" aria-pressed={r.id === repere} onClick={() => onRepere(r.id)}>{r.fr}</button></li>)}</ul></section>}
      {muscles.length > 0 && <section><h3>Muscles insérés</h3><ul className="puces">{muscles.map((m) => <li key={m}><button type="button" onClick={() => onStructure(m)}>{PAR_ID.get(m)!.fr}</button></li>)}</ul></section>}
      {sections.length > 0 && <section><h3>Dans le cours</h3><ul className="liens">{sections.map((x) => { const c = SECTIONS.get(x)!; return <li key={x}><a href={`#/cours/${x}`}>{c.titre}</a> <small>{c.chapitre.titre}</small></li>; })}</ul></section>}
      {voisins.length > 0 && <section><h3>Même groupe</h3><ul className="puces">{voisins.map((v) => <li key={v.id}><button type="button" onClick={() => onStructure(v.id)}>{v.fr}</button></li>)}</ul></section>}
      <section><label className="note"><h3>Ma note</h3><textarea rows={3} value={etat.notes[id] ?? ''} placeholder="Moyen mnémotechnique, remarque du professeur…" onChange={(e) => modifier((x) => { const notes = { ...x.notes }; if (e.target.value) notes[id] = e.target.value; else delete notes[id]; return { notes }; })} /></label></section>
    </div>
  );
}
