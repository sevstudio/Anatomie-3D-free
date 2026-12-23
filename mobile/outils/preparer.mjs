// Copie les modèles, vignettes et animations de l'application web : ils ne sont gardés qu'une fois dans le projet.
import { cpSync, rmSync } from 'node:fs';
const de = new URL('../../application/public/', import.meta.url), vers = new URL('../public/', import.meta.url);
rmSync(vers, { recursive: true, force: true });
for (const n of ['modeles', 'vignettes', 'animations.json', 'schemas.json', 'licences.txt']) cpSync(new URL(n, de), new URL(n, vers), { recursive: true });
