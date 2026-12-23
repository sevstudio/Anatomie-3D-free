import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Eraser, Undo2, X } from 'lucide-react';
import { BoutonIcone } from './commun';

const COULEURS = [['#c8392f', 'Rouge'], ['#1d5fa8', 'Bleu'], ['#0b7a6c', 'Vert'], ['#17211f', 'Noir'], ['#ffffff', 'Blanc']] as const;
interface Trait { couleur: string; points: number[] }

/** Calque de dessin à main levée posé sur la scène. */
export function Crayon({ calque, onFermer }: { calque: Ref<HTMLCanvasElement | null>; onFermer: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), [couleur, setCouleur] = useState<string>(COULEURS[0][0]), [traits, setTraits] = useState<Trait[]>([]);
  useImperativeHandle(calque, () => ref.current!);
  const encours = useRef<Trait | null>(null);
  const dessiner = () => {
    const c = ref.current!, r = Math.min(devicePixelRatio, 2);
    if (c.width !== c.clientWidth * r || c.height !== c.clientHeight * r) { c.width = c.clientWidth * r; c.height = c.clientHeight * r; }
    const x = c.getContext('2d')!; x.clearRect(0, 0, c.width, c.height); x.lineWidth = 3.5 * r; x.lineCap = x.lineJoin = 'round';
    for (const t of encours.current ? [...traits, encours.current] : traits) {
      x.strokeStyle = t.couleur; x.beginPath();
      for (let i = 0; i < t.points.length; i += 2) x.lineTo(t.points[i] * c.width, t.points[i + 1] * c.height);
      if (t.points.length === 2) x.lineTo(t.points[0] * c.width + 0.1, t.points[1] * c.height);
      x.stroke();
    }
  };
  useEffect(dessiner);
  useEffect(() => { const o = new ResizeObserver(dessiner); o.observe(ref.current!); return () => o.disconnect(); });
  const point = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const finir = () => { if (encours.current) { const t = encours.current; encours.current = null; setTraits((l) => [...l, t]); } };
  return (
    <>
      <canvas ref={ref} className="crayon" aria-label="Calque de dessin"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); encours.current = { couleur, points: point(e) }; dessiner(); }}
        onPointerMove={(e) => { if (encours.current) { encours.current.points.push(...point(e)); dessiner(); } }}
        onPointerUp={finir} onPointerCancel={finir} />
      <div className="barre-crayon" role="toolbar" aria-label="Crayon">
        {COULEURS.map(([c, nom]) => <button key={c} type="button" className="encre" aria-label={nom} title={nom} aria-pressed={c === couleur} style={{ background: c }} onClick={() => setCouleur(c)} />)}
        <BoutonIcone nom="Annuler le dernier trait" desactive={!traits.length} onClick={() => setTraits((l) => l.slice(0, -1))}><Undo2 size={18} /></BoutonIcone>
        <BoutonIcone nom="Tout effacer" desactive={!traits.length} onClick={() => setTraits([])}><Eraser size={18} /></BoutonIcone>
        <BoutonIcone nom="Terminer le dessin" onClick={onFermer}><X size={18} /></BoutonIcone>
      </div>
    </>
  );
}
