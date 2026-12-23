import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Vector2 } from 'three';
import type { IdSysteme } from '../noyau/types';
import type { Instance } from './modeles';
import type { Impact } from './rayon';
import { type Apparence, Scene3D } from './Scene3D';

export interface Etiquette { id: string; p: readonly [number, number, number]; texte: string; active?: boolean }
interface Props {
  systemes: readonly IdSysteme[];
  habiller: (i: Instance) => Apparence;
  onPret?: (s: Scene3D) => void;
  /** Rappelée après chaque chargement de systèmes. */
  onCharge?: (s: Scene3D) => void;
  onToucher?: (i: Impact | null) => void;
  infobulle?: (i: Impact) => string | null;
  etiquettes?: Etiquette[];
  onEtiquette?: (id: string) => void;
  marges?: Parameters<Scene3D['definirMarges']>[0];
  /** Remplace la visée habituelle, par exemple pendant une animation. */
  viser?: (s: Scene3D, x: number, y: number) => Impact | null;
  nom: string;
  children?: ReactNode;
}

export function Visionneuse({ systemes, habiller, onPret, onCharge, onToucher, infobulle, etiquettes, onEtiquette, marges, viser, nom, children }: Props) {
  const conteneur = useRef<HTMLDivElement>(null), calque = useRef<HTMLDivElement>(null), bulle = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Scene3D | null>(null);
  const [etat, setEtat] = useState<'charge' | 'pret' | 'erreur' | 'sans-webgl'>('charge');
  const [essai, setEssai] = useState(0), [faits, setFaits] = useState(0);
  const props = useRef({ onPret, onCharge, onToucher, infobulle, onEtiquette, viser });
  props.current = { onPret, onCharge, onToucher, infobulle, onEtiquette, viser };

  useEffect(() => {
    let s: Scene3D;
    try { s = new Scene3D(conteneur.current!); } catch { setEtat('sans-webgl'); return; }
    if (location.search.includes('essai')) (window as unknown as { scene: Scene3D }).scene = s;
    setScene(s); props.current.onPret?.(s);
    return () => { s.detruire(); setScene(null); };
  }, []);

  useEffect(() => { scene?.habiller(habiller); }, [scene, habiller]);
  const cle = systemes.join();
  useEffect(() => {
    if (!scene) return;
    let actif = true; setEtat('charge'); setFaits(0);
    scene.afficher(cle ? (cle.split(',') as IdSysteme[]) : [], (n) => actif && setFaits(n)).then(() => { if (actif) { setEtat('pret'); props.current.onCharge?.(scene); } }, () => actif && setEtat('erreur'));
    return () => { actif = false; };
  }, [scene, cle, essai]);
  const cleMarges = JSON.stringify(marges ?? {});
  useEffect(() => { scene?.definirMarges(JSON.parse(cleMarges)); }, [scene, cleMarges]);

  // Toucher = appui bref sans glissement ; le glissement appartient à la caméra.
  useEffect(() => {
    const el = conteneur.current; if (!scene || !el) return;
    const trouver = (x: number, y: number) => props.current.viser ? props.current.viser(scene, x, y) : scene.viser(x, y);
    let x0 = 0, y0 = 0, t0 = 0, doigts = 0, image = 0;
    const cacher = () => { bulle.current!.hidden = true; };
    const bas = (e: PointerEvent) => { doigts++; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; cacher(); };
    const haut = (e: PointerEvent) => {
      const seul = doigts === 1; doigts = Math.max(0, doigts - 1);
      if (seul && e.button === 0 && Math.hypot(e.clientX - x0, e.clientY - y0) < 7 && e.timeStamp - t0 < 450) props.current.onToucher?.(trouver(e.clientX, e.clientY));
    };
    const annuler = () => { doigts = 0; };
    const bouger = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons || !props.current.infobulle || image) return;
      image = requestAnimationFrame(() => {
        image = 0;
        const i = trouver(e.clientX, e.clientY), t = i && props.current.infobulle?.(i), b = bulle.current; if (!b) return;
        b.hidden = !t; el.style.cursor = i ? 'pointer' : '';
        if (t) { const r = el.getBoundingClientRect(); b.textContent = t; b.style.translate = `${Math.min(e.clientX - r.left + 14, r.width - b.offsetWidth - 8)}px ${e.clientY - r.top + 16}px`; }
      });
    };
    const c = scene.rendu.domElement;
    c.addEventListener('pointerdown', bas); c.addEventListener('pointerup', haut); c.addEventListener('pointercancel', annuler); c.addEventListener('pointermove', bouger); c.addEventListener('pointerleave', cacher);
    return () => { cancelAnimationFrame(image); c.removeEventListener('pointerdown', bas); c.removeEventListener('pointerup', haut); c.removeEventListener('pointercancel', annuler); c.removeEventListener('pointermove', bouger); c.removeEventListener('pointerleave', cacher); };
  }, [scene]);

  useEffect(() => {
    if (!scene || !calque.current) return;
    const nettoyer = dessinerEtiquettes(scene, calque.current, etiquettes ?? [], (id) => props.current.onEtiquette?.(id));
    return nettoyer;
  }, [scene, etiquettes]);

  return (
    <div className="visionneuse">
      <div ref={conteneur} className="toile" role="application" aria-label={`${nom}. Glisser pour tourner, pincer ou molette pour zoomer, toucher une structure pour la sélectionner.`} />
      <div ref={calque} className="etiquettes" />
      <div ref={bulle} className="infobulle" hidden />
      {etat === 'charge' && <p className="etat-scene" role="status"><span className="tournis" />Chargement du modèle{systemes.length > 1 && `, ${faits} sur ${systemes.length}`}…</p>}
      {etat === 'erreur' && <div className="etat-scene bloquant" role="alert"><p>Le modèle n’a pas pu être chargé.</p><button className="bouton" onClick={() => setEssai((n) => n + 1)}>Réessayer</button></div>}
      {etat === 'sans-webgl' && <div className="etat-scene bloquant" role="alert"><p>Ce navigateur n’affiche pas la 3D. Activez l’accélération matérielle ou essayez une version récente de Chrome, Edge, Firefox ou Safari.</p></div>}
      {children}
    </div>
  );
}

/** Étiquettes de planche : le texte se range dans les marges, un trait le relie au point. */
function dessinerEtiquettes(scene: Scene3D, calque: HTMLDivElement, liste: Etiquette[], toucher: (id: string) => void) {
  calque.replaceChildren();
  if (!liste.length) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); calque.append(svg);
  const v = new Vector2(), etroit = matchMedia('(max-width: 760px)').matches;
  const elements = liste.map((e) => {
    const ligne = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'), point = document.createElement('button'), texte = document.createElement('button');
    point.className = 'point'; point.title = e.texte; point.setAttribute('aria-label', e.texte || `Point ${liste.indexOf(e) + 1}`);
    texte.className = 'texte'; texte.textContent = e.texte; texte.tabIndex = -1;
    // Points serrés : le doigt choisit le plus proche, pas celui du dessus. Au clavier (detail 0), celui qui a le focus.
    const viser = (ev: MouseEvent) => {
      if (!ev.detail) { toucher(e.id); return; }
      const r = calque.getBoundingClientRect(), d = (o: { x: number; y: number }) => Math.hypot(o.x - ev.clientX + r.left, o.y - ev.clientY + r.top);
      toucher(elements.filter((o) => o.visible).reduce((a, o) => (d(o) < d(a) ? o : a)).e.id);
    };
    point.onclick = viser; texte.onclick = () => toucher(e.id);
    for (const b of [point, texte]) { b.type = 'button'; b.classList.toggle('active', !!e.active); }
    ligne.classList.toggle('active', !!e.active);
    svg.append(ligne); calque.append(point, texte);
    return { e, ligne, point, texte, x: 0, y: 0, visible: true, cache: false };
  });
  let minuterie = 0;
  const placer = () => {
    const m = scene.marges, g = etroit ? 0 : m.gauche, l = calque.clientWidth - (etroit ? 0 : m.droite), h = calque.clientHeight - (etroit ? 0 : m.bas), serre = l - g < 460; // trop étroit pour écrire tous les noms : seulement celui du point choisi
    for (const x of elements) { const p = scene.projeter(x.e.p, v); x.visible = !!p && p.x > g && p.y > 0 && p.x < l && p.y < h; if (p) { x.x = p.x; x.y = p.y; } }
    const vus = elements.filter((x) => x.visible), centre = vus.reduce((a, x) => a + x.x, 0) / (vus.length || 1);
    for (const x of elements) {
      const montre = x.visible && (!x.cache || x.e.active), ecrit = montre && !!x.e.texte && (!serre || !!x.e.active);
      x.point.style.display = x.visible ? '' : 'none'; x.point.style.translate = `${x.x}px ${x.y}px`; x.point.classList.toggle('derriere', x.cache);
      x.texte.style.display = x.ligne.style.display = ecrit ? '' : 'none';
    }
    const minX = Math.min(...vus.map((x) => x.x)), maxX = Math.max(...vus.map((x) => x.x)), milieu = (g + l) / 2, HAUT = 70, PAS = 26;
    if (!etroit) calque.style.setProperty('--large', `${Math.max(90, milieu - g - 16)}px`);
    for (const cote of [-1, 1]) {
      const c = elements.filter((x) => x.texte.style.display !== 'none' && (x.x < centre ? -1 : 1) === cote).sort((a, b) => a.y - b.y);
      // Chaque nom à la hauteur de son point ; on descend pour ne pas se chevaucher, puis on remonte ce qui dépasse en bas.
      const ys: number[] = [];
      c.forEach((x, i) => ys.push(Math.max(x.y - 12, HAUT, (ys[i - 1] ?? -PAS) + PAS)));
      for (let i = c.length - 1, max = h - PAS - 8; i >= 0; i--, max -= PAS) ys[i] = Math.min(ys[i], max);
      c.forEach((x, i) => {
        // Chaque côté reste dans sa moitié : deux noms ne se recouvrent jamais.
        const y = ys[i], larg = x.texte.offsetWidth, bord = cote < 0 ? Math.max(g + 8 + larg, Math.min(minX - 36, x.x - 24, milieu - 8)) : Math.min(l - 8 - larg, Math.max(maxX + 36, x.x + 24, milieu + 8));
        x.texte.style.translate = `${cote < 0 ? bord - larg : bord}px ${y}px`;
        x.ligne.setAttribute('points', `${bord},${y + 12} ${bord - cote * 14},${y + 12} ${x.x},${x.y}`);
      });
    }
  };
  const occulter = () => { for (const x of elements) x.cache = x.visible && scene.masque(x.e.p); placer(); };
  scene.apresRendu = () => { placer(); clearTimeout(minuterie); minuterie = window.setTimeout(occulter, 140); };
  scene.demander();
  return () => { clearTimeout(minuterie); scene.apresRendu = undefined; calque.replaceChildren(); };
}
