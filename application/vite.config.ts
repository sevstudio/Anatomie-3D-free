import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Donne à sw.js la liste des fichiers du site, pour qu'il les garde tous hors ligne. */
const horsLigne = (): Plugin => {
  let dist = '';
  return {
    name: 'hors-ligne', apply: 'build',
    configResolved(c) { dist = join(c.root, c.build.outDir); },
    closeBundle(erreur?: Error) {
      if (erreur) return;
      const sw = join(dist, 'sw.js'), code = readFileSync(sw, 'utf8'), vide = 'const FICHIERS = {};';
      if (!code.includes(vide)) throw new Error('sw.js : liste des fichiers introuvable');
      const chemins = (readdirSync(dist, { recursive: true }) as string[]).filter((f) => f !== 'sw.js' && statSync(join(dist, f)).isFile()).sort();
      const liste = Object.fromEntries(chemins.map((f) => [f.replaceAll('\\', '/'), createHash('sha256').update(readFileSync(join(dist, f))).digest('hex').slice(0, 12)]));
      writeFileSync(sw, code.replace(vide, `const FICHIERS = ${JSON.stringify(liste)};`));
    },
  };
};

export default defineConfig({
  base: './',
  plugins: [react(), horsLigne()],
  build: { chunkSizeWarningLimit: 900 },
});
