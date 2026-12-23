import { useEffect, useRef } from 'react';
import { BufferAttribute, BufferGeometry, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { interpoler, type Schemas } from './animation';

const COULEURS = { fixe: 0xe6dcc6, mobile: 0x0f8573, axe: 0xc0392b };

/** Schéma mécanique d'une articulation, préparé dans Blender. */
export function Schema({ schema, temps, nom }: { schema: Schemas[string]; temps: number; nom: string }) {
  const ref = useRef<HTMLDivElement>(null), maj = useRef<(t: number) => void>(() => {}), t0 = useRef(temps); t0.current = temps;
  useEffect(() => {
    const el = ref.current!; let rendu: WebGLRenderer;
    try { rendu = new WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    rendu.setPixelRatio(Math.min(devicePixelRatio, 2)); el.append(rendu.domElement);
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 50), cle = new DirectionalLight(0xffffff, 2.4);
    cle.position.set(-2, 3, 4); camera.add(cle); scene.add(camera, new HemisphereLight(0xffffff, 0xaaa59a, 1.3));
    camera.position.set(-3.2, 3.2, 8.2);
    const mobiles: Mesh[] = [], jeter: { dispose(): void }[] = [];
    for (const p of schema.pieces) {
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p.p), 3)); g.setIndex(p.t);
      const n = toCreasedNormals(g, 0.6), m = new MeshStandardMaterial({ color: COULEURS[p.piece], roughness: 0.55 }), mesh = new Mesh(n, m);
      g.dispose(); jeter.push(n, m); mesh.matrixAutoUpdate = false; scene.add(mesh); if (p.piece === 'mobile') mobiles.push(mesh);
    }
    const c = new OrbitControls(camera, rendu.domElement); c.target.set(0, 0.2, 0); c.enablePan = false; c.minDistance = 4; c.maxDistance = 14; c.update();
    const dessiner = () => rendu.render(scene, camera);
    maj.current = (t) => { for (const m of mobiles) { interpoler(schema.piste, t, m.matrix); m.matrixWorldNeedsUpdate = true; } dessiner(); };
    c.addEventListener('change', dessiner);
    const o = new ResizeObserver(() => { const { clientWidth: l, clientHeight: h } = el; if (!l || !h) return; rendu.setSize(l, h, false); camera.aspect = l / h; camera.updateProjectionMatrix(); dessiner(); });
    o.observe(el); maj.current(t0.current);
    return () => { o.disconnect(); c.dispose(); jeter.forEach((x) => x.dispose()); rendu.dispose(); rendu.domElement.remove(); maj.current = () => {}; };
  }, [schema]);
  useEffect(() => maj.current(temps), [temps]);
  return <div ref={ref} className="toile" role="img" aria-label={`Schéma animé : articulation ${nom}`} />;
}
