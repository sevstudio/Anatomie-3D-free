// Lecture commune du coffre Obsidian.
import fs from 'node:fs';
import path from 'node:path';

export const COFFRE = path.resolve(import.meta.dirname, '../../coffre');

export function lireNotes(dossier = COFFRE) {
  return fs.readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.md') && !f.parentPath.includes('.obsidian'))
    .map((f) => {
      const chemin = path.join(f.parentPath, f.name);
      const brut = fs.readFileSync(chemin, 'utf8').replace(/\r\n/g, '\n');
      const m = brut.match(/^---\n([\s\S]*?)\n---\n?/);
      const props = Object.fromEntries((m?.[1] ?? '').split('\n').map((l) => l.match(/^([\wÀ-ÿ-]+):\s*(.+)$/)).filter(Boolean).map(([, k, v]) => [k, v.replace(/^["']|["']$/g, '')]));
      return { nom: f.name.slice(0, -3), chemin, props, texte: m ? brut.slice(m[0].length) : brut, brut };
    });
}
/** Cibles des liens [[Note#titre|alias]] et ![[image]]. */
export const liens = (texte) => [...texte.replace(/```[\s\S]*?```|`[^`]*`/g, '').matchAll(/\[\[([^\]|#\\]+)?[^\]]*\]\]/g)].map((m) => m[1]?.trim()).filter(Boolean);

/** Tableaux Markdown : [{ colonnes, lignes: [[…]] }]. Respecte « \| » dans les cellules. */
export function tableaux(texte) {
  const res = [];
  for (const bloc of texte.match(/(?:^\|.*\|[ \t]*\n?)+/gm) ?? []) {
    const l = bloc.trim().split('\n').map((x) => x.trim().slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|')));
    res.push({ colonnes: l[0], lignes: l.slice(2) });
  }
  return res;
}
