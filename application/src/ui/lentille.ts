import { useEffect } from 'react';

/** Épaisseur du bord qui dévie l'image, en pixels, et force de la déviation. */
const BORD = 14, FORCE = 34;
/** Carte de déviation d'un rectangle arrondi : le rouge porte l'écart horizontal, le vert l'écart vertical, 128 est neutre. */
function carte(l: number, h: number, rayon: number) {
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  const x = c.getContext('2d')!, im = x.createImageData(l, h), r = Math.min(rayon, l / 2, h / 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
    const px = i + 0.5 - l / 2, py = j + 0.5 - h / 2, qx = Math.abs(px) - (l / 2 - r), qy = Math.abs(py) - (h / 2 - r);
    const dehors = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), dist = r - dehors - Math.min(Math.max(qx, qy), 0);
    const f = Math.max(0, 1 - dist / BORD) ** 2;
    const [nx, ny] = dehors > 0 ? [Math.max(qx, 0) / dehors, Math.max(qy, 0) / dehors] : qx > qy ? [1, 0] : [0, 1];
    const k = (j * l + i) * 4;
    im.data[k] = 128 - Math.sign(px) * nx * f * 127; im.data[k + 1] = 128 - Math.sign(py) * ny * f * 127; im.data[k + 2] = 128; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c.toDataURL();
}
const NS = 'http://www.w3.org/2000/svg';
let compteur = 0;
/**
 * Réfraction du bord des éléments [data-lentille], comme un verre épais.
 * shortcut: seuls les navigateurs Chromium savent appliquer un filtre SVG à l'arrière-plan ; les autres gardent le flou, à revoir quand Safari le permettra.
 */
export function useLentilles(actif: boolean) {
  useEffect(() => {
    if (!actif || !('userAgentData' in navigator)) return;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
    document.body.append(svg);
    const suivis = new Map<HTMLElement, SVGFilterElement>();
    const taille = new ResizeObserver((l) => l.forEach(({ target }) => dessiner(target as HTMLElement)));
    const dessiner = (e: HTMLElement) => {
      const f = suivis.get(e), l = e.offsetWidth, h = e.offsetHeight; if (!f || !l || !h) return;
      f.innerHTML = `<feImage href="${carte(l, h, parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0)}" x="0" y="0" width="${l}" height="${h}" result="c"/><feDisplacementMap in="SourceGraphic" in2="c" scale="${FORCE}" xChannelSelector="R" yChannelSelector="G"/>`;
      f.setAttribute('width', `${l}`); f.setAttribute('height', `${h}`);
    };
    const chercher = () => {
      for (const [e, f] of suivis) if (!e.isConnected) { taille.unobserve(e); f.remove(); suivis.delete(e); }
      for (const e of document.querySelectorAll<HTMLElement>('[data-lentille]')) if (!suivis.has(e)) {
        const f = document.createElementNS(NS, 'filter'); f.id = `lentille-${++compteur}`;
        for (const [k, v] of Object.entries({ x: 0, y: 0, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, `${v}`);
        svg.append(f); suivis.set(e, f); e.style.setProperty('--lentille', `url(#${f.id})`); taille.observe(e);
      }
    };
    const dom = new MutationObserver(chercher); dom.observe(document.getElementById('racine') ?? document.body, { childList: true, subtree: true }); chercher();
    return () => { dom.disconnect(); taille.disconnect(); for (const e of suivis.keys()) e.style.removeProperty('--lentille'); svg.remove(); };
  }, [actif]);
}
