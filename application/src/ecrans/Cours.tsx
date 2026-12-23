import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { marquerLu, noterJour, noterSection, useEtat } from '../etat/magasin';
import type { Route } from '../etat/route';
import { aLire } from '../etat/suite';
import { CARTES, COURS, FICHES, MENTIONS, PAR_ID, SECTIONS } from '../noyau/donnees';
import { normaliser } from '../noyau/texte';
import { Favori, Jauge, Lignes, Retour } from '../ui/commun';

export function Cours({ route }: { route: Route }) {
  const demande = route.chemin[1] ?? '', section = SECTIONS.get(demande), chapitre = section?.chapitre ?? COURS.find((c) => c.id === demande);
  const [filtre, setFiltre] = useState(''), etat = useEtat(), { lus } = etat, f = normaliser(filtre), suite = aLire(etat);
  const trouves = useMemo(() => (f ? COURS.flatMap((c) => c.sections.filter((s) => normaliser(`${s.titre} ${s.texte}`).includes(f)).map((s) => ({ ...s, chapitre: c }))) : []), [f]);
  useEffect(() => { document.querySelector('.lecture-cours')?.scrollTo(0, 0); }, [demande]);
  return (
    <div className={`cours${chapitre ? ' ouvert' : ''}`}>
      <nav className="sommaire" aria-label="Chapitres">
        <h1>Cours</h1>
        {!chapitre && suite && <a className="bouton principal" href={`#/cours/${suite.id}`}>{lus.length || etat.dernier.startsWith('cours/') ? 'Continuer' : 'Commencer'} : {suite.titre}</a>}
        <input className="champ" type="search" placeholder="Chercher dans le cours" aria-label="Chercher dans le cours" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
        {f ? <ul>{trouves.map((s) => <li key={s.id}><a href={`#/cours/${s.id}`} aria-current={s.id === demande}>{s.titre}<small>{s.chapitre.titre}</small></a></li>)}{!trouves.length && <li className="vide">Aucune section ne contient « {filtre} ».</li>}</ul>
          : COURS.map((c) => (
            <details key={c.id} open={chapitre?.id === c.id}>
              <summary>{c.titre}<small>{c.sections.filter((s) => lus.includes(s.id)).length}/{c.sections.length}</small></summary>
              <ul><li><a href={`#/cours/${c.id}`} aria-current={c.id === demande}>Présentation</a></li>{c.sections.map((s) => <li key={s.id}><a href={`#/cours/${s.id}`} aria-current={s.id === demande}>{s.titre}{lus.includes(s.id) && <Check size={15} aria-label="lu" />}</a></li>)}</ul>
            </details>
          ))}
      </nav>
      <div className="lecture-cours">
        {section ? <Section key={section.id} s={section} /> : chapitre ? (
          <article className="texte-cours"><Retour href="#/cours">Chapitres</Retour><h1>{chapitre.titre}</h1><p className="intro">{chapitre.intro}</p>
            <Jauge nom="Sections lues" valeur={chapitre.sections.filter((s) => lus.includes(s.id)).length} total={chapitre.sections.length} />
            <Lignes liste={chapitre.sections.map((s) => ({ id: s.id, titre: s.titre, lien: `#/cours/${s.id}`, Icone: lus.includes(s.id) ? Check : undefined }))} />
            <a className="bouton principal" href={`#/quiz/qcm?chapitre=${encodeURIComponent(chapitre.titre)}`}>Faire le quiz du chapitre</a></article>
        ) : (
          <article className="texte-cours"><h1>Onze chapitres pour réviser</h1><p className="intro">Choisissez un chapitre. Chaque section renvoie aux structures du modèle 3D et aux questions correspondantes.</p>
            <aside className="encart warning"><strong>Contenu à valider</strong><p>Ce cours a été rédigé par une IA et n’a pas été relu par un enseignant. Vérifiez-le avec vos cours et vos livres avant de vous y fier pour un examen.</p></aside></article>
        )}
      </div>
    </div>
  );
}
function Section({ s }: { s: NonNullable<ReturnType<typeof SECTIONS.get>> }) {
  useEffect(() => noterSection(s.id), [s.id]);
  const finir = () => { marquerLu(s.id); noterJour(); };
  const { lus } = useEtat(), l = s.chapitre.sections, i = l.findIndex((x) => x.id === s.id);
  const structures = useMemo(() => {
    const ids = new Set(Object.entries(FICHES).filter(([, f]) => f!.some((x) => x.section === s.id)).map(([id]) => id));
    for (const [id, m] of Object.entries(MENTIONS)) if (ids.size < 40 && m!.includes(s.id)) ids.add(id);
    return [...ids].map((id) => PAR_ID.get(id)!).filter(Boolean);
  }, [s.id]);
  return (
    <article className="texte-cours">
      <Retour href={`#/cours/${s.chapitre.id}`}>{s.chapitre.titre}</Retour>
      <header className="tete-section"><h1>{s.titre}</h1><Favori id={`cours:${s.id}`} nom={s.titre} /></header>
      {/* Texte produit par npm run contenu depuis le coffre, balises échappées. */}
      <div dangerouslySetInnerHTML={{ __html: s.html }} />
      {structures.length > 0 && <section><h2>Voir en 3D</h2><ul className="puces">{structures.map((x) => <li key={x.id}><a href={`#/atlas/${x.id}`}>{x.fr}</a></li>)}</ul></section>}
      <footer className="suite-cours">
        <button type="button" className="bouton" disabled={lus.includes(s.id)} onClick={finir}><Check size={18} aria-hidden />{lus.includes(s.id) ? 'Section lue' : 'Marquer comme lue'}</button>
        {CARTES.some((c) => c.section === s.id) && <a className="bouton" href={`#/quiz/cartes?section=${s.id}`}>Réviser en cartes</a>}
        {l[i + 1] ? <a className="bouton principal" href={`#/cours/${l[i + 1].id}`} onClick={finir}>Suite : {l[i + 1].titre}</a>
          : <a className="bouton principal" href={`#/quiz/qcm?chapitre=${encodeURIComponent(s.chapitre.titre)}`} onClick={finir}>Faire le quiz du chapitre</a>}
      </footer>
      <p className="aide">Texte rédigé par une IA, à faire valider par un enseignant.</p>
    </article>
  );
}
