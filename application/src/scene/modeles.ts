import { MeshoptDecoder } from 'meshoptimizer';
import { BASE } from '../etat/hote';
import type { Cote, IdSysteme } from '../noyau/types';

export interface Instance {
  sys: IdSysteme; n: number; id: string; cote: Cote;
  v0: number; nv: number; i0: number; ni: number;
  min: [number, number, number]; max: [number, number, number];
  /** Insertions musculaires seulement : origine ou terminaison, et os d'accueil. */
  role?: 'o' | 't'; hote?: string;
}
export interface Modele { id: IdSysteme; instances: Instance[]; positions: Float32Array; normales: Int8Array; couleurs: Uint8Array; indices: Uint32Array }

type Brut = [string, Cote, number, number, number, number, number, number, number, number, number, number, number, ('o' | 't')?, string?];
interface Index { palette: [number, number, number][]; systemes: Record<IdSysteme, { sommets: number; indices: number; octetsSommets: number; instances: Brut[] }> }

const telecharger = async (chemin: string) => {
  const r = await fetch(`${BASE}${chemin}`);
  if (!r.ok) throw new Error(`Modèle introuvable : ${chemin} (${r.status})`);
  return r;
};
let index: Promise<Index> | undefined;
const cache = new Map<IdSysteme, Promise<Modele>>();

export function charger(id: IdSysteme): Promise<Modele> {
  let p = cache.get(id);
  if (!p) {
    p = lire(id);
    p.catch(() => { cache.delete(id); index = undefined; }); // une panne de réseau ne doit pas être mémorisée
    cache.set(id, p);
  }
  return p;
}

const lireIndex = (): Promise<Index> => (index ??= telecharger('modeles/index.json').then((r) => r.json()));
/** Insertions musculaires sans leur géométrie : muscle, rôle et os d'accueil. */
export const listerInsertions = async () => (await lireIndex()).systemes.insertions.instances.map((b) => ({ id: b[0], cote: b[1], role: b[13]!, hote: b[14]! }));
export type Insertion = Awaited<ReturnType<typeof listerInsertions>>[number];

async function lire(id: IdSysteme): Promise<Modele> {
  const [{ palette, systemes }, tampon] = await Promise.all([lireIndex(), telecharger(`modeles/${id}.bin`).then((r) => r.arrayBuffer()), MeshoptDecoder.ready]);
  const { sommets, indices: ni, octetsSommets, instances: bruts } = systemes[id];
  const octets = new Uint8Array(sommets * 12), indices = new Uint32Array(ni);
  MeshoptDecoder.decodeVertexBuffer(octets, sommets, 12, new Uint8Array(tampon, 0, octetsSommets));
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer), ni, 4, new Uint8Array(tampon, octetsSommets));
  const u16 = new Uint16Array(octets.buffer), i8 = new Int8Array(octets.buffer);
  const positions = new Float32Array(sommets * 3), normales = new Int8Array(sommets * 4), couleurs = new Uint8Array(sommets * 4);
  const instances = bruts.map(([sid, cote, v0, nv, i0, nbi, taille, x, y, z, X, Y, Z, role, hote], n): Instance => {
    const o = [x, y, z];
    for (let v = v0; v < v0 + nv; v++) {
      for (let a = 0; a < 3; a++) { positions[v * 3 + a] = o[a] + (u16[v * 6 + a] / 65535) * taille; normales[v * 4 + a] = i8[v * 12 + 8 + a]; }
      couleurs.set(palette[i8[v * 12 + 6]], v * 4); couleurs[v * 4 + 3] = 255;
    }
    return { sys: id, n, id: sid, cote, v0, nv, i0, ni: nbi, min: [x, y, z], max: [X, Y, Z], role, hote };
  });
  return { id, instances, positions, normales, couleurs, indices };
}
