import {
  BatchedMesh, Box3, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, HemisphereLight, Matrix4, MeshStandardMaterial,
  PerspectiveCamera, Plane, Scene, Vector2, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { IdSysteme } from '../noyau/types';
import { charger, type Instance, type Modele } from './modeles';
import { lancerRayon, type Impact } from './rayon';

/** opacite 0 = cachée, 1 = pleine, entre les deux = fantôme. */
export interface Apparence { opacite: number; teinte?: number }
export type Vue = 'face' | 'dos' | 'gauche' | 'droite' | 'dessus' | 'dessous' | 'trois-quarts';
export interface Camera { position: [number, number, number]; cible: [number, number, number] }

const DIRECTIONS: Record<Vue, [number, number, number]> = {
  face: [0, 0.04, 1], dos: [0, 0.04, -1], gauche: [1, 0.04, 0], droite: [-1, 0.04, 0], dessus: [0, 1, 0.02], dessous: [0, -1, 0.02], 'trois-quarts': [-0.6, 0.18, 0.8],
};
interface Lot { modele: Modele; mesh: BatchedMesh; opacites: Float32Array }
const IDENTITE = new Matrix4();

export class Scene3D {
  readonly rendu: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(32, 1, 0.01, 20);
  readonly controles: OrbitControls;
  /** Appelée après chaque image, pour placer les étiquettes. */
  apresRendu?: () => void;
  private lots = new Map<IdSysteme, Lot>();
  private apparence: (i: Instance) => Apparence = () => ({ opacite: 1 });
  private pose: ((i: Instance) => Matrix4 | null) | null = null;
  private image = 0;
  private vol = 0;
  marges = { haut: 0, droite: 0, bas: 0, gauche: 0 };
  private coupe = { value: 0 };
  private observateur: ResizeObserver;
  private detruite = false;

  constructor(private conteneur: HTMLElement) {
    this.rendu = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.rendu.localClippingEnabled = false;
    conteneur.append(this.rendu.domElement);
    // Lumières liées à la caméra : la face regardée est toujours lisible.
    const cle = new DirectionalLight(0xffffff, 2.3), appoint = new DirectionalLight(0xdfe9f2, 0.7);
    cle.position.set(-0.6, 0.9, 1); appoint.position.set(1, -0.2, 0.5);
    this.camera.add(cle, appoint, cle.target, appoint.target);
    cle.target.position.set(0, 0, -1); appoint.target.position.set(0, 0, -1);
    this.scene.add(this.camera, new HemisphereLight(0xffffff, 0xb9b2a6, 1.25));
    this.controles = new OrbitControls(this.camera, this.rendu.domElement);
    Object.assign(this.controles, { enableDamping: true, dampingFactor: 0.12, zoomToCursor: true, minDistance: 0.03, maxDistance: 6, zoomSpeed: 1.3 });
    this.controles.addEventListener('change', this.demander);
    this.controles.addEventListener('start', () => cancelAnimationFrame(this.vol));
    this.camera.position.set(0, 0.95, 3.6); this.controles.target.set(0, 0.87, 0);
    this.observateur = new ResizeObserver(this.redimensionner);
    this.observateur.observe(conteneur);
    this.redimensionner();
  }

  demander = () => { if (!this.image && !this.detruite) this.image = requestAnimationFrame(this.dessiner); };
  private dessiner = () => {
    this.image = 0;
    const d = this.camera.position.distanceTo(this.controles.target);
    this.camera.near = Math.max(0.002, d / 60); this.camera.far = d + 6; this.camera.updateProjectionMatrix();
    this.controles.update();
    this.rendu.render(this.scene, this.camera);
    this.apresRendu?.();
  };
  private redimensionner = () => {
    const { clientWidth: l, clientHeight: h } = this.conteneur;
    if (!l || !h) return;
    this.rendu.setSize(l, h, false);
    this.camera.aspect = l / h;
    this.appliquerMarges();
    this.demander();
  };
  /** Décale le centre optique quand des panneaux recouvrent la scène. */
  definirMarges(m: Partial<Scene3D['marges']>) { this.marges = { haut: 0, droite: 0, bas: 0, gauche: 0, ...m }; this.appliquerMarges(); this.demander(); }
  private appliquerMarges() {
    const { clientWidth: l, clientHeight: h } = this.conteneur, m = this.marges;
    if (l && h) this.camera.setViewOffset(l, h, (m.droite - m.gauche) / 2, (m.bas - m.haut) / 2, l, h);
  }

  get modeles() { return [...this.lots.values()].map((l) => l.modele); }

  /** Charge les systèmes demandés et retire les autres de la scène (les données restent en cache). */
  async afficher(ids: readonly IdSysteme[], avance?: (faits: number) => void) {
    const voulus = new Set(ids);
    for (const [id, lot] of this.lots) if (!voulus.has(id)) { this.scene.remove(lot.mesh); lot.mesh.dispose(); lot.mesh.material.dispose(); this.lots.delete(id); }
    this.demander();
    let faits = 0;
    const modeles = await Promise.all(ids.map((id) => charger(id).then((m) => { avance?.(++faits); return m; })));
    if (this.detruite) return;
    for (const m of modeles) if (!this.lots.has(m.id)) this.ajouter(m);
    this.rafraichir();
  }
  private ajouter(modele: Modele) {
    const { instances, positions, normales, couleurs, indices } = modele;
    const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0, side: DoubleSide });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uCoupe = this.coupe;
      s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `
        vec4 etat = getBatchingColor( getIndirectIndex( gl_DrawID ) );
        vec3 base = pow( color.rgb, vec3( 2.2 ) ); // la palette est en sRGB, l'éclairage en linéaire
        vColor = vec4( etat.r < 0.0 ? base : mix( base, etat.rgb, 0.82 ), etat.a );`);
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', 'uniform float uCoupe;\nvoid main() {')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if ( diffuseColor.a < 0.999 ) diffuseColor.a *= 0.3 + 0.9 * pow( 1.0 - abs( dot( normal, normalize( vViewPosition ) ) ), 1.6 );`)
        // Coupe : l'intérieur visible est peint à plat, ce qui donne l'aspect d'une section pleine.
        .replace('#include <opaque_fragment>', `if ( uCoupe > 0.5 && ! gl_FrontFacing ) outgoingLight = diffuseColor.rgb * 0.92;
        #include <opaque_fragment>`);
    };
    const mesh = new BatchedMesh(instances.length, positions.length / 3, indices.length, mat);
    for (const s of instances) {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(positions.subarray(s.v0 * 3, (s.v0 + s.nv) * 3), 3));
      g.setAttribute('normal', new BufferAttribute(normales.subarray(s.v0 * 4, (s.v0 + s.nv) * 4), 4, true));
      g.setAttribute('color', new BufferAttribute(couleurs.subarray(s.v0 * 4, (s.v0 + s.nv) * 4), 4, true));
      g.setIndex(new BufferAttribute(indices.subarray(s.i0, s.i0 + s.ni), 1));
      const i = mesh.addInstance(mesh.addGeometry(g));
      mesh.setMatrixAt(i, IDENTITE);
      mesh.setColorAt(i, new Vector4(-1, -1, -1, 1));
    }
    const opacites = new Float32Array(instances.length).fill(1);
    // Les structures pleines d'abord, de près à loin, puis les fantômes de loin à près.
    mesh.setCustomSort((liste) => (liste as unknown as { z: number; index: number }[]).sort((a, b) => {
      const fa = opacites[a.index] < 1, fb = opacites[b.index] < 1;
      return fa !== fb ? (fa ? 1 : -1) : fa ? b.z - a.z : a.z - b.z;
    }));
    mesh.frustumCulled = false;
    this.lots.set(modele.id, { modele, mesh, opacites });
    this.scene.add(mesh);
  }

  /** Règle d'affichage appliquée à chaque structure. */
  habiller(regle: (i: Instance) => Apparence) { this.apparence = regle; this.rafraichir(); }
  private rafraichir() {
    const v = new Vector4(), c = new Color();
    for (const { modele, mesh, opacites } of this.lots.values()) {
      let fantomes = false, pleines = false;
      modele.instances.forEach((s, i) => {
        const { opacite, teinte } = this.apparence(s);
        opacites[i] = opacite;
        mesh.setVisibleAt(i, opacite > 0);
        if (!opacite) return;
        if (opacite < 1) fantomes = true; else pleines = true;
        if (teinte === undefined) v.set(-1, -1, -1, opacite); else { c.set(teinte); v.set(c.r, c.g, c.b, opacite); }
        mesh.setColorAt(i, v);
      });
      mesh.renderOrder = pleines ? 0 : 1;
      if (mesh.material.transparent !== fantomes) { mesh.material.transparent = fantomes; mesh.material.needsUpdate = true; }
      if (this.pose) this.poserLot(modele, mesh);
    }
    this.demander();
  }
  /** Déplace les structures (animation, vue éclatée). null rétablit la position anatomique. */
  poser(pose: ((i: Instance) => Matrix4 | null) | null) {
    this.pose = pose;
    for (const { modele, mesh } of this.lots.values()) this.poserLot(modele, mesh);
    this.demander();
  }
  private poserLot(modele: Modele, mesh: BatchedMesh) { modele.instances.forEach((s, i) => mesh.setMatrixAt(i, this.pose?.(s) ?? IDENTITE)); }

  private decalage: ((i: Instance) => number[] | null) | null = null;
  /** Vue éclatée : écarte les structures visibles de leur centre commun. */
  eclater(force: number) {
    const b = this.boite((i) => this.opacite(i) > 0);
    if (!force || b.isEmpty()) { this.decalage = null; this.poser(null); return; }
    const c = b.getCenter(new Vector3()).toArray(), m = new Matrix4();
    const dec = (i: Instance) => c.map((v, a) => ((i.min[a] + i.max[a]) / 2 - v) * force);
    this.decalage = dec;
    this.poser((i) => { const [x, y, z] = dec(i); return m.makeTranslation(x, y, z); });
  }

  opacite(i: Instance) { return this.lots.get(i.sys)?.opacites[i.n] ?? 0; }

  /** Comme viser, pendant une animation : le rayon est ramené dans la position de repos de chaque os. */
  viserPose(x: number, y: number, groupes: ReadonlyMap<string, Matrix4>, groupe: (i: Instance) => string | undefined): Impact | null {
    const { o, d } = this.rayon(x, y), inv = new Matrix4(); let res: Impact | null = null;
    const essayer = (m: Matrix4 | null, dans: (i: Instance) => boolean) => {
      if (m) inv.copy(m).invert(); else inv.identity();
      const r = lancerRayon(this.modeles, o.clone().applyMatrix4(inv).toArray(), d.clone().transformDirection(inv).toArray(), (i) => this.opacite(i) > 0 && dans(i), res?.distance);
      if (r) res = r;
    };
    essayer(null, (i) => !groupes.has(groupe(i) ?? ''));
    for (const [g, m] of groupes) essayer(m, (i) => groupe(i) === g);
    return res;
  }
  private rayon(x: number, y: number) {
    const r = this.conteneur.getBoundingClientRect(), o = this.camera.position;
    return { o, d: new Vector3(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2, 0.5).unproject(this.camera).sub(o).normalize() };
  }
  /** Structure sous le pointeur, en coordonnées de la fenêtre. */
  viser(x: number, y: number): Impact | null {
    const { o, d } = this.rayon(x, y);
    const plan = this.rendu.clippingPlanes[0];
    let depart = o.toArray(), avance = 0;
    if (plan && plan.distanceToPoint(o) < 0) { avance = -plan.distanceToPoint(o) / plan.normal.dot(d); if (!(avance > 0)) return null; depart = o.clone().addScaledVector(d, avance).toArray(); }
    return lancerRayon(this.modeles, depart, d.toArray(), (i) => this.opacite(i) === 1, Infinity, this.decalage) ?? lancerRayon(this.modeles, depart, d.toArray(), (i) => this.opacite(i) > 0, Infinity, this.decalage);
  }
  /** Le point est-il caché par une structure pleine ? */
  masque(p: readonly number[]) {
    const o = this.camera.position, d = new Vector3(p[0] - o.x, p[1] - o.y, p[2] - o.z), l = d.length();
    return !!lancerRayon(this.modeles, o.toArray(), d.divideScalar(l).toArray(), (i) => this.opacite(i) === 1, l - Math.max(0.0025, l * 0.006));
  }
  projeter(p: readonly number[], sortie = new Vector2()) {
    const v = new Vector3(p[0], p[1], p[2]).project(this.camera);
    return v.z > 1 ? null : sortie.set(((v.x + 1) / 2) * this.conteneur.clientWidth, ((1 - v.y) / 2) * this.conteneur.clientHeight);
  }

  boite(filtre: (i: Instance) => boolean) {
    const b = new Box3(), p = new Vector3();
    for (const { modele } of this.lots.values()) for (const s of modele.instances) if (filtre(s)) { b.expandByPoint(p.fromArray(s.min)); b.expandByPoint(p.fromArray(s.max)); }
    return b;
  }
  /** Boîte à montrer : un seul côté pour une petite structure paire, plutôt que le vide entre les deux. */
  boiteUtile(filtre: (i: Instance) => boolean) {
    const b = this.boite(filtre), un = this.boite((i) => i.cote === 'd' && filtre(i)); if (un.isEmpty()) return b;
    const t = un.getSize(new Vector3()); return Math.max(t.x, t.y, t.z) < (b.max.x - b.min.x) * 0.85 && un.min.x === b.min.x ? un : b;
  }
  /** Cadre une boîte ; sans vue demandée, garde l'angle actuel. */
  cadrer(boite: Box3, vue?: Vue, instantane = false) {
    if (boite.isEmpty()) return;
    const c = boite.getCenter(new Vector3()), t = boite.getSize(new Vector3());
    const dir = vue ? new Vector3(...DIRECTIONS[vue]).normalize() : this.camera.position.clone().sub(this.controles.target).normalize();
    const { clientWidth: l, clientHeight: h } = this.conteneur, m = this.marges;
    const utileL = Math.max(0.2, (l - m.gauche - m.droite) / l), utileH = Math.max(0.2, (h - m.haut - m.bas) / h);
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    // Largeur apparente : les dimensions de la boîte projetées sur la droite de la caméra.
    const droite = new Vector3().crossVectors(this.camera.up, dir).normalize(), haut = new Vector3().crossVectors(dir, droite).normalize();
    const proj = (a: Vector3) => Math.abs(a.x) * t.x + Math.abs(a.y) * t.y + Math.abs(a.z) * t.z;
    const dist = Math.max(proj(haut) / utileH, proj(droite) / (utileL * this.camera.aspect), 0.02) / (2 * tan) * 1.18 + proj(dir) / 2;
    this.voler({ position: c.clone().addScaledVector(dir, dist).toArray(), cible: c.toArray() }, instantane);
  }
  /** Tourne autour d'une structure pour regarder un de ses points de face. */
  montrerPoint(p: readonly [number, number, number], boite: Box3, instantane = false) {
    const c = boite.getCenter(new Vector3()), t = boite.getSize(new Vector3());
    // Direction du point rapportée à la forme de l'os : un os long se regarde de côté, pas par le bout.
    const dir = new Vector3((p[0] - c.x) / (t.x + 0.02), ((p[1] - c.y) / (t.y + 0.02)) * 0.45, (p[2] - c.z) / (t.z + 0.02));
    if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1);
    this.voler({ cible: c.toArray(), position: c.clone().addScaledVector(dir.normalize(), 1).toArray() }, true);
    this.cadrer(boite, undefined, instantane);
  }
  lireCamera(): Camera { return { position: this.camera.position.toArray(), cible: this.controles.target.toArray() }; }
  voler(vers: Camera, instantane = false) {
    cancelAnimationFrame(this.vol);
    const p0 = this.camera.position.clone().sub(this.controles.target), c0 = this.controles.target.clone();
    const c1 = new Vector3(...vers.cible), p1 = new Vector3(...vers.position).sub(c1), l0 = p0.length(), l1 = p1.length();
    const placer = (k: number) => {
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      this.controles.target.lerpVectors(c0, c1, e);
      const dir = p0.clone().divideScalar(l0).lerp(p1.clone().divideScalar(l1), e);
      if (dir.lengthSq() < 1e-3) dir.x += 0.1; // demi-tour exact : passer par le côté
      this.camera.position.copy(this.controles.target).addScaledVector(dir.normalize(), l0 + (l1 - l0) * e);
      this.demander();
    };
    if (instantane || matchMedia('(prefers-reduced-motion: reduce)').matches) { placer(1); return; }
    const debut = performance.now();
    const pas = () => { const k = Math.min(1, (performance.now() - debut) / 520); placer(k); if (k < 1) this.vol = requestAnimationFrame(pas); };
    this.vol = requestAnimationFrame(pas);
  }

  /** Ne garde que le côté du plan indiqué par sa normale. */
  couper(normale: [number, number, number] | null, position = 0) {
    this.rendu.clippingPlanes = normale ? [new Plane(new Vector3(...normale), position)] : [];
    this.coupe.value = normale ? 1 : 0;
    this.demander();
  }
  /** Image PNG de la scène sur un fond uni, avec un calque facultatif par-dessus. */
  capturer(fond: string, calque?: HTMLCanvasElement | null) {
    this.rendu.render(this.scene, this.camera);
    const s = this.rendu.domElement, c = document.createElement('canvas'); c.width = s.width; c.height = s.height;
    const x = c.getContext('2d')!; x.fillStyle = fond; x.fillRect(0, 0, c.width, c.height); x.drawImage(s, 0, 0);
    if (calque) x.drawImage(calque, 0, 0, c.width, c.height);
    return c;
  }
  detruire() {
    this.detruite = true;
    cancelAnimationFrame(this.image); cancelAnimationFrame(this.vol);
    this.observateur.disconnect(); this.controles.dispose();
    for (const l of this.lots.values()) { l.mesh.dispose(); l.mesh.material.dispose(); }
    this.rendu.dispose(); this.rendu.domElement.remove();
  }
}
