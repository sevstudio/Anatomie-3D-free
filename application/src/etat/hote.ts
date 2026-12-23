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
