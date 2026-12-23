---
type: technique
tags:
  - technique
---

# Architecture

Application sans serveur ni compte. Le web est ici, le téléphone et la tablette dans [[Application mobile]]. Vite, React, TypeScript et Three.js. Les données de l’étudiant restent sur son appareil.

| Dossier de `application/` | Rôle |
| --- | --- |
| `src/ecrans/` | Un fichier par écran |
| `src/scene/` | Moteur 3D : chargement, affichage, clic, animation |
| `src/noyau/` | Logique sans écran : quiz, révision, coupes, recherche |
| `src/etat/` | Sauvegarde locale, adresses, et lien avec le téléphone (`hote.ts`) |
| `src/donnees/` | JSON produits par les outils, à ne pas modifier à la main |
| `outils/` | Conversion des modèles, animations, contenu, captures d’écran |
| `public/` | Modèles, animations, images des systèmes |
| `tests/` | Tests automatiques |

## Lancer

- Double-clic sur `Lancer Anatomie 3D.cmd`, à la racine du projet
- Ou `npm run dev` dans `application/`
- `npm run build` produit `dist/`, à déposer sur n’importe quel hébergement de fichiers

## Vérifier

- `npm test` : logique des quiz, de la révision, des coupes et liens du contenu
- `node outils/captures/parcours.mjs <adresse> <dossier>` joue chaque quiz dans Edge. Ajouter `mobile` pour la taille téléphone
- `node outils/captures/atlas.mjs <adresse> <dossier>` essaie les outils de l’atlas

## Points à connaître

- Chaque système est un seul fichier compressé, chargé à la demande. Environ 8 Mo en tout.
- Tous les systèmes affichés ensemble : environ 30 images par seconde sur le circuit graphique intégré de l’ordinateur de développement.
- Le cours vient des notes de [[Anatomie]] par `npm run contenu`.

## Liens

- [[Visionneuse 3D]] · [[Modèles 3D et licences]] · [[Décisions]]
- Retour : [[Technique]]
