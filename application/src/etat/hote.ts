/** Ce que l'application mobile fournit à l'application web qu'elle contient. Vide dans un navigateur. */
export interface Hote {
  /** Dossier des modèles, vignettes et animations. */
  base?: string;
  /** Sauvegarde gardée par le téléphone à la place de localStorage. */
  sauvegarde?: string | null; enregistrer?: (json: string) => void;
  partager?: (nom: string, type: string, base64: string) => void;
  theme?: (theme: string) => void;
  /** Un exercice prend tout l'écran : la navigation s'efface. */
  plein?: (oui: boolean) => void;
}
export const hote: Hote = (globalThis as { anatomie3d?: Hote }).anatomie3d ?? {};
export const BASE = hote.base ?? './';

/** Lit un fichier livré avec l'application. Une fois installée sur un téléphone, la page est en file:// : fetch y est refusé, pas XMLHttpRequest. */
export async function telecharger(chemin: string): Promise<Response> {
  if (location.protocol !== 'file:') {
    const r = await fetch(`${BASE}${chemin}`);
    if (!r.ok) throw new Error(`Fichier introuvable : ${chemin} (${r.status})`);
    return r;
  }
  return new Promise((ok, non) => {
    const x = new XMLHttpRequest(), echec = () => non(new Error(`Fichier introuvable : ${chemin}`));
    x.open('GET', `${BASE}${chemin}`); x.responseType = 'arraybuffer'; x.onerror = echec;
    x.onload = () => { if ((x.response as ArrayBuffer | null)?.byteLength) ok(new Response(x.response)); else echec(); }; // le statut vaut 0 en file://
    x.send();
  });
}
