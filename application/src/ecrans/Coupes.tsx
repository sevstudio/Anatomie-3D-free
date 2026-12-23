import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Tags } from 'lucide-react';
import { COTES, NOM_SYSTEME, PAR_ID, SYSTEMES } from '../noyau/donnees';
import { aire, type Axe, dansBoucles, trancher, type Tranche } from '../noyau/coupe';
import type { IdSysteme } from '../noyau/types';
import { charger, type Modele } from '../scene/modeles';
import { BoutonIcone, Choix } from '../ui/commun';

const INCLUS: IdSysteme[] = ['peau', 'muscles', 'os', 'articulations', 'digestif', 'respiratoire', 'urinaire', 'genital', 'endocrine', 'lymphe', 'cerveau', 'sens', 'coeur', 'veines', 'arteres', 'nerfs'];
const PLANS: { id: string; axe: Axe; nom: string; debut: number; min: number; max: number; bords: [string, string, string, string] }[] = [
  { id: 'axial', axe: 1, nom: 'Axiale', debut: 1.2, min: 0.02, max: 1.7, bords: ['Avant', 'Gauche', 'Arrière', 'Droite'] },
  { id: 'coronal', axe: 2, nom: 'Coronale', debut: 0, min: -0.12, max: 0.13, bords: ['Haut', 'Gauche', 'Bas', 'Droite'] },
  { id: 'sagittal', axe: 0, nom: 'Sagittale', debut: 0.004, min: -0.3, max: 0.3, bords: ['Haut', 'Arrière', 'Bas', 'Avant'] },
];
/** Niveaux de gris inspirés d'un scanner : os clair, air noir. */
const GRIS: Partial<Record<IdSysteme, number>> = { os: 236, articulations: 150, muscles: 122, digestif: 134, respiratoire: 26, urinaire: 142, genital: 126, endocrine: 158, lymphe: 132, cerveau: 128, sens: 110, coeur: 146, veines: 160, arteres: 176, nerfs: 112, peau: 100 };
const NIVEAUX: [string, number][] = [['Encéphale', 1.6], ['Larynx', 1.44], ['Crosse de l’aorte', 1.34], ['Cœur', 1.25], ['Foie', 1.15], ['Reins', 1.1], ['Bassin', 0.9], ['Cuisse', 0.65], ['Genou', 0.44], ['Jambe', 0.25]];

export function Coupes() {
  const [plan, setPlan] = useState(PLANS[0]), [pos, setPos] = useState(PLANS[0].debut), [gris, setGris] = useState(false), [noms, setNoms] = useState(true);
  const [masques, setMasques] = useState<ReadonlySet<IdSysteme>>(new Set()), [modeles, setModeles] = useState<Modele[] | null>(null), [erreur, setErreur] = useState(false), [essai, setEssai] = useState(0);
  const [choix, setChoix] = useState<{ id: string; cote: string } | null>(null), [taille, setTaille] = useState([0, 0]), [zoom, setZoom] = useState({ k: 1, x: 0, y: 0 });
  const toile = useRef<HTMLCanvasElement>(null);
  useEffect(() => { let actif = true; setErreur(false); Promise.all(INCLUS.map(charger)).then((m) => actif && setModeles(m), () => actif && setErreur(true)); return () => { actif = false; }; }, [essai]);
  useEffect(() => { const o = new ResizeObserver(([e]) => setTaille([e.contentRect.width, e.contentRect.height])); o.observe(toile.current!.parentElement!); return () => o.disconnect(); }, []);

  const tranches = useMemo(() => {
    if (!modeles) return [];
    const l = trancher(modeles, plan.axe, pos).map((t) => ({ ...t, aire: aire(t.boucles) }));
    return l.sort((a, b) => Number(b.instance.sys === 'peau') - Number(a.instance.sys === 'peau') || b.aire - a.aire);
  }, [modeles, plan, pos]);
  const vues = useMemo(() => tranches.filter((t) => !masques.has(t.instance.sys)), [tranches, masques]);

  // Cadre fixe par plan, pour que l'image ne saute pas quand on défile ; resserré sur le corps présent en coupe axiale.
  const cadre = useMemo(() => {
    if (plan.id === 'coronal') return [-0.34, 0, 0.34, 1.72];
    if (plan.id === 'sagittal') return [-0.2, 0, 0.2, 1.72];
    return pos > 1.42 ? [-0.13, -0.13, 0.13, 0.13] : [-0.33, -0.2, 0.33, 0.2];
  }, [plan, pos]);
  const vue = useMemo(() => {
    const [l, h] = taille, L = cadre[2] - cadre[0], H = cadre[3] - cadre[1], e = Math.min((l - 40) / L, (h - 50) / H) * zoom.k;
    return { e, x: l / 2 + zoom.x - ((cadre[0] + cadre[2]) / 2) * e, y: h / 2 + zoom.y + ((cadre[1] + cadre[3]) / 2) * e };
  }, [taille, cadre, zoom]);

  useEffect(() => {
    const c = toile.current!, r = Math.min(devicePixelRatio, 2), [l, h] = taille; if (!l) return;
    c.width = l * r; c.height = h * r;
    const x = c.getContext('2d')!; x.setTransform(r, 0, 0, r, 0, 0);
    x.clearRect(0, 0, l, h);
    const chemin = (b: number[][], fermer: boolean) => { x.beginPath(); for (const p of b) { for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](vue.x + p[i] * vue.e, vue.y - p[i + 1] * vue.e); if (fermer) x.closePath(); } };
    // Le corps est rempli sans zoom, pour que ses bords soient toujours visibles, puis agrandi.
    const { k } = zoom, corps = new OffscreenCanvas(l * r, h * r), y = corps.getContext('2d')!; y.setTransform(r, 0, 0, r, 0, 0);
    const chemin1 = (b: number[][]) => { y.beginPath(); for (const p of b) for (let i = 0; i < p.length; i += 2) y[i ? 'lineTo' : 'moveTo']((vue.x + p[i] * vue.e - l / 2 - zoom.x) / k + l / 2, (vue.y - p[i + 1] * vue.e - h / 2 - zoom.y) / k + h / 2); };
    peindreCorps(y, vues.filter((t) => t.instance.sys === 'peau'), chemin1, gris ? 'rgb(74 74 74)' : '#ecd9a8', l, h);
    x.drawImage(corps, l / 2 + zoom.x - (l / 2) * k, h / 2 + zoom.y - (h / 2) * k, l * k, h * k);
    for (const t of vues) {
      if (t.instance.sys === 'peau') continue;
      const g = GRIS[t.instance.sys] ?? 120, sel = choix && t.instance.id === choix.id && t.instance.cote === choix.cote;
      const coul = sel ? '#00a08a' : gris ? `rgb(${g} ${g} ${g})` : `rgb(${t.couleur.join(' ')})`;
      if (t.boucles.length) { chemin(t.boucles, true); x.fillStyle = coul; x.fill('evenodd'); if (!gris || sel) { x.strokeStyle = sel ? '#00705f' : 'rgb(40 24 18 / .5)'; x.lineWidth = sel ? 2 : 0.7; x.stroke(); } }
      if (t.ouvertes.length) { chemin(t.ouvertes, false); x.strokeStyle = coul; x.lineWidth = 1.6; x.stroke(); }
    }
  }, [vues, vue, gris, choix, taille, zoom]);

  const trouver = useCallback((e: React.PointerEvent): Tranche | undefined => {
    const r = toile.current!.getBoundingClientRect(), x = (e.clientX - r.left - vue.x) / vue.e, y = (vue.y - (e.clientY - r.top)) / vue.e;
    return vues.findLast((t) => t.instance.sys !== 'peau' && dansBoucles(t.boucles, x, y));
  }, [vues, vue]);
  const [survol, setSurvol] = useState<string | null>(null);
  const geste = useRef({ x: 0, y: 0, bouge: false, actif: false }), doigts = useRef(new Map<number, [number, number]>());
  const lacher = (e: React.PointerEvent) => { doigts.current.delete(e.pointerId); geste.current.actif = false; };
  // Les noms des plus grandes structures, une fois chacune.
  const etiquettes = useMemo(() => {
    if (!noms) return [];
    const res: { cle: string; nom: string; x: number; y: number }[] = [];
    for (const t of [...vues].sort((a, b) => aire(b.boucles) - aire(a.boucles))) {
      if (res.length >= (taille[0] < 600 ? 10 : 22)) break;
      if (t.instance.sys === 'peau' || !t.boucles.length) continue;
      const b = t.boucles.reduce((a, c) => (aire([c]) > aire([a]) ? c : a)), p = interieur(b); if (!p) continue;
      const x = vue.x + p[0] * vue.e, y = vue.y - p[1] * vue.e, nom = PAR_ID.get(t.instance.id)!.fr, larg = nom.length * 6.2 + 14;
      if (x < larg / 2 || x > taille[0] - larg / 2 || (Math.abs(y - taille[1] / 2) < 24 && (x < larg / 2 + 64 || x > taille[0] - larg / 2 - 64)) || y < 34 || y > taille[1] - 34 || res.some((o) => Math.abs(o.y - y) < 21 && Math.abs(o.x - x) < (larg + o.nom.length * 6.2 + 14) / 2)) continue;
      res.push({ cle: t.instance.sys + t.instance.n, nom, x, y });
    }
    return res;
  }, [vues, vue, noms, taille]);
  // Où passe la coupe : silhouette de profil pour les plans axial et coronal, de face pour le plan sagittal.
  const silhouette = useMemo(() => {
    const peau = modeles?.filter((m) => m.id === 'peau'); if (!peau) return '';
    return trancher(peau, plan.axe === 0 ? 2 : 0, plan.axe === 0 ? 0 : 0.06).flatMap((t) => [...t.boucles, ...t.ouvertes]).map((b) => { let d = ''; for (let i = 0; i < b.length; i += 2) d += `${i ? 'L' : 'M'}${b[i].toFixed(3)} ${(-b[i + 1]).toFixed(3)}`; return d; }).join('');
  }, [modeles, plan]);
  const choisie = choix && PAR_ID.get(choix.id), pas = plan.axe === 1 ? 0.005 : 0.003;
  const changer = (d: number) => setPos((p) => Math.min(plan.max, Math.max(plan.min, p + d)));
  return (
    <div className="coupes">
      <div className={`negatoscope${gris ? ' gris' : ''}`} tabIndex={0} role="group" aria-label={`Coupe ${plan.nom.toLowerCase()}. Flèches haut et bas pour changer de niveau.`}
        onKeyDown={(e) => { const s = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0; if (s) { e.preventDefault(); changer(s * pas); } }}
        onWheel={(e) => { if (e.ctrlKey) setZoom((z) => ({ ...z, k: Math.min(8, Math.max(1, z.k * (e.deltaY < 0 ? 1.12 : 0.89))) })); else changer(e.deltaY < 0 ? pas : -pas); }}
        onPointerDown={(e) => { if (e.target !== toile.current) return; doigts.current.set(e.pointerId, [e.clientX, e.clientY]); geste.current = { x: e.clientX, y: e.clientY, bouge: doigts.current.size > 1, actif: doigts.current.size < 2 }; toile.current.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => {
          const g = geste.current, d = doigts.current;
          if (d.has(e.pointerId) && d.size === 2) { // Deux doigts : le zoom suit leur écart, autour de leur milieu.
            const ecart = () => { const [a, b] = [...d.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }, avant = ecart(); d.set(e.pointerId, [e.clientX, e.clientY]);
            const [a, b] = [...d.values()], r = toile.current!.getBoundingClientRect(), mx = (a[0] + b[0]) / 2 - r.left - taille[0] / 2, my = (a[1] + b[1]) / 2 - r.top - taille[1] / 2, apres = ecart();
            setZoom((z) => { const k = Math.min(8, Math.max(1, (z.k * apres) / avant)), f = k / z.k; return { k, x: mx - (mx - z.x) * f, y: my - (my - z.y) * f }; }); return;
          }
          if (g.actif) { const dx = e.clientX - g.x, dy = e.clientY - g.y; if (g.bouge || Math.hypot(dx, dy) > 6) { g.bouge = true; g.x = e.clientX; g.y = e.clientY; setZoom((z) => ({ ...z, x: z.x + dx, y: z.y + dy })); } }
          else if (e.pointerType === 'mouse') { const t = trouver(e); setSurvol(t ? PAR_ID.get(t.instance.id)!.fr : null); }
        }}
        onPointerUp={(e) => { if (geste.current.actif && !geste.current.bouge) { const t = trouver(e); setChoix(t ? { id: t.instance.id, cote: t.instance.cote } : null); } lacher(e); }}
        onPointerCancel={lacher}>
        <canvas ref={toile} />
        {etiquettes.map((e) => <span key={e.cle} className="nom-coupe" style={{ translate: `calc(${e.x}px - 50%) calc(${e.y}px - 50%)` }}>{e.nom}</span>)}
        {plan.bords.map((b, i) => <span key={b} className={`bord b${i}`}>{b}</span>)}
        <p className="nom-survol" aria-live="polite">{survol ?? `${plan.nom}, ${plan.axe === 1 ? `${(pos * 100).toFixed(1).replace('.', ',')} cm du sol` : `${(Math.abs(pos) * 100).toFixed(1).replace('.', ',')} cm ${plan.axe === 2 ? (pos < 0 ? 'en arrière' : 'en avant') : pos < 0 ? 'à droite' : 'à gauche'}`}`}</p>
        {!modeles && !erreur && <p className="etat-scene" role="status"><span className="tournis" />Préparation des coupes…</p>}
        {erreur && <div className="etat-scene bloquant" role="alert"><p>Les modèles n’ont pas pu être chargés.</p><button className="bouton" onClick={() => setEssai((n) => n + 1)}>Réessayer</button></div>}
      </div>
      <aside className="reglages-coupe">
        <h1>Coupes</h1>
        <Choix nom="Plan" valeur={plan.id} options={PLANS.map((p) => ({ id: p.id, nom: p.nom }))} onChange={(id) => { const p = PLANS.find((x) => x.id === id)!; setPlan(p); setPos(p.debut); setZoom({ k: 1, x: 0, y: 0 }); setChoix(null); }} />
        <div className="niveau"><BoutonIcone nom="Coupe précédente" onClick={() => changer(-pas)}><ChevronLeft size={20} /></BoutonIcone><input type="range" min={plan.min} max={plan.max} step={0.001} value={pos} aria-label="Niveau de la coupe" onChange={(e) => setPos(+e.target.value)} /><BoutonIcone nom="Coupe suivante" onClick={() => changer(pas)}><ChevronRight size={20} /></BoutonIcone></div>
        {silhouette && <figure className="reperage"><svg viewBox={plan.axe === 0 ? '-0.5 -1.8 1 1.84' : '-0.3 -1.8 0.6 1.84'} role="img" aria-label="Position de la coupe dans le corps"><path d={silhouette} />{plan.axe === 1 ? <line x1={-0.3} x2={0.3} y1={-pos} y2={-pos} /> : <line y1={-1.8} y2={0.04} x1={plan.axe === 0 ? pos : -pos} x2={plan.axe === 0 ? pos : -pos} />}</svg><figcaption>{plan.axe === 0 ? 'Vu de face' : 'Vu de profil, visage à gauche'}</figcaption></figure>}
        {plan.axe === 1 && <ul className="puces">{NIVEAUX.map(([n, y]) => <li key={n}><button type="button" aria-pressed={Math.abs(pos - y) < 0.004} onClick={() => setPos(y)}>{n}</button></li>)}</ul>}
        <div className="ligne"><Choix nom="Rendu" valeur={gris ? 'gris' : 'couleur'} options={[{ id: 'couleur', nom: 'Couleur' }, { id: 'gris', nom: 'Type scanner' }]} onChange={(v) => setGris(v === 'gris')} /><BoutonIcone nom={noms ? 'Cacher les noms' : 'Montrer les noms'} actif={noms} onClick={() => setNoms((v) => !v)}><Tags size={18} /></BoutonIcone></div>
        {choisie && <section className="choisie"><h2>{choisie.fr}{choix.cote && ` (${COTES[choix.cote as 'g']})`}</h2><p>{NOM_SYSTEME[choisie.sys]}{choisie.la && <> · <i lang="la">{choisie.la}</i></>}</p><a className="bouton" href={`#/atlas/${choisie.id}`}>Voir en 3D</a></section>}
        <details><summary>Systèmes affichés</summary><ul className="systemes">{SYSTEMES.filter((s) => INCLUS.includes(s.id)).map((s) => <li key={s.id}><label><input type="checkbox" checked={!masques.has(s.id)} onChange={() => setMasques((m) => { const n = new Set(m); if (!n.delete(s.id)) n.add(s.id); return n; })} /><i style={{ background: s.couleur }} />{s.nom}</label></li>)}</ul></details>
        <p className="aide">Coupes calculées dans le modèle 3D, vues par convention depuis les pieds ou de face : la droite du patient est à gauche. Ce ne sont pas des images de patient.</p>
      </aside>
    </div>
  );
}

/** La peau du modèle est une fine coque : tout ce que l'extérieur n'atteint pas appartient au corps. */
function peindreCorps(x: OffscreenCanvasRenderingContext2D, peau: Tranche[], chemin: (b: number[][]) => void, couleur: string, l: number, h: number) {
  if (!peau.length) return;
  const L = Math.ceil(l), H = Math.ceil(h), c = new OffscreenCanvas(L, H), y = c.getContext('2d', { willReadFrequently: true })!;
  const { a } = x.getTransform(); x.save();
  for (const t of peau) { chemin([...t.boucles, ...t.ouvertes]); x.fillStyle = x.strokeStyle = '#000'; x.lineWidth = 3; x.stroke(); }
  y.drawImage(x.canvas, 0, 0, L, H);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, l * a, h * a); x.restore();
  const im = y.getImageData(0, 0, L, H), d = im.data, pile = [0], dehors = new Uint8Array(L * H); dehors[0] = 1;
  // Les bords de l'image sont toujours atteignables.
  for (let i = 0; i < L; i++) pile.push(i, (H - 1) * L + i);
  for (let j = 0; j < H; j++) pile.push(j * L, j * L + L - 1);
  while (pile.length) {
    const p = pile.pop()!; if (d[p * 4 + 3] > 60) continue; dehors[p] = 1;
    const i = p % L;
    if (i > 0 && !dehors[p - 1]) { dehors[p - 1] = 1; pile.push(p - 1); }
    if (i < L - 1 && !dehors[p + 1]) { dehors[p + 1] = 1; pile.push(p + 1); }
    if (p >= L && !dehors[p - L]) { dehors[p - L] = 1; pile.push(p - L); }
    if (p < L * (H - 1) && !dehors[p + L]) { dehors[p + L] = 1; pile.push(p + L); }
  }
  for (let p = 0; p < L * H; p++) d[p * 4 + 3] = dehors[p] ? 0 : 255;
  y.putImageData(im, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = couleur; y.fillRect(0, 0, L, H);
  x.drawImage(c, 0, 0, l, h);
}
/** Un point à l'intérieur du contour : le milieu du plus long segment sur la ligne médiane. */
function interieur(b: number[]): [number, number] | null {
  let mn = Infinity, mx = -Infinity; for (let i = 1; i < b.length; i += 2) { mn = Math.min(mn, b[i]); mx = Math.max(mx, b[i]); }
  const y = (mn + mx) / 2 + 1e-7, xs: number[] = [];
  for (let i = 0, j = b.length - 2; i < b.length; j = i, i += 2) if (b[i + 1] > y !== b[j + 1] > y) xs.push(((b[j] - b[i]) * (y - b[i + 1])) / (b[j + 1] - b[i + 1]) + b[i]);
  xs.sort((a, c) => a - c); let m = 0, r: [number, number] | null = null;
  for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > m) { m = xs[i + 1] - xs[i]; r = [(xs[i] + xs[i + 1]) / 2, y]; }
  return r;
}
