# Anatomie 3D

Application web et mobile d'anatomie en 3D pour les étudiants en médecine. Réponds en français.

- `application/` : le code (Vite, React, TypeScript, Three.js).
- `mobile/` : l'application téléphone et tablette (Expo). Elle réutilise les écrans de `application/src` : ne recopie jamais un écran ici.
- `coffre/` : le coffre Obsidian. Il contient les idées, les fonctionnalités, le cours d'anatomie et les décisions.

## Le coffre : à lire avant, à mettre à jour après

**Avant de coder**, lis `coffre/Accueil.md`, puis les notes liées à ta tâche (fonctionnalité, décision, chapitre).

**Après chaque ajout, changement ou nouveauté dans l'application**, dans le même travail :

1. Mets à jour la note de la fonctionnalité dans `coffre/02 Fonctionnalités/` (son `statut` et ce qu'elle fait). Crée-la si elle n'existe pas.
2. Ajoute une ligne datée dans `coffre/05 Suivi/Journal.md`.
3. Si tu as fait un choix qui engage la suite, note-le dans `coffre/05 Suivi/Décisions.md`.
4. Coche ou ajoute les tâches dans `coffre/05 Suivi/À faire.md`.
5. Relie chaque note nouvelle à au moins une autre avec `[[lien]]`. Une note sans lien est perdue.
6. Lance `npm run verifier-coffre` dans `application/` : il signale les liens cassés et les notes isolées.

Une tâche n'est pas finie tant que le coffre ne la reflète pas.

## Le cours vient du coffre

Le texte des fiches, de la bibliothèque et des quiz est écrit dans `coffre/03 Anatomie/`. `npm run contenu` le convertit en JSON dans `application/src/donnees/`. Corrige toujours la note, jamais le JSON.

Le contenu a été rédigé par une IA et doit être validé par un enseignant. N'invente aucun fait médical.

## Skills conseillés

Ils ne sont pas dans le dépôt. S’ils sont installés dans `.claude/skills/`, sers-t’en :

| Quand | Skill |
| --- | --- |
| Écrire une note, une base, un canvas du coffre | `obsidian-markdown`, `obsidian-bases`, `json-canvas` de [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) |
| Créer, modifier ou évaluer un écran | `no-ai-design-slop`, `audit-ai-design-slop` de [MengTo/Skills](https://github.com/MengTo/Skills) |
| Toucher à la 3D | `threejs`, `build-mobile-threejs-games` de MengTo/Skills |
| Corriger une lenteur | `optimize-web-animations` de MengTo/Skills |
| Écrire ou relire du code | `design-patterns`, s’il est présent sur l’ordinateur |

Avant de toucher au verre, au menu ou aux couleurs, lis `coffre/04 Technique/Liquid Glass.md`.

## Commandes (dans `application/`)

`npm run dev` · `npm test` · `npm run build` · `npm run contenu` · `npm run verifier-coffre`

Dans `mobile/` : `npm start` · `npm run verifier`. Marche à suivre : `coffre/04 Technique/Application mobile.md`.

Les modèles 3D ont leur propre marche à suivre : `coffre/04 Technique/Modèles 3D et licences.md`.
