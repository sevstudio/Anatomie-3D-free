---
type: technique
tags:
  - technique
  - design
---

# Design

Simple et lisible : le modèle 3D prend la place, les outils restent autour.

| Rôle | Clair | Sombre |
| --- | --- | --- |
| Fond | `#f1f3f5` | `#0d1012` |
| Surface | `#ffffff` | `#1b1f22` |
| Fond de la 3D | `#e3e9ec` | `#12171a` |
| Accent | `#08695c` | `#63d2be` |

- Commandes et menu en [[Liquid Glass]], contenu sur fond plein.
- Police : celle d’Apple sur ses appareils, sinon Atkinson Hyperlegible Next, dessinée pour la lisibilité.
- Une seule couleur d’accent. Le vert marque aussi la structure choisie dans la 3D.
- Juste et faux se lisent par le mot et l’icône, pas seulement par la couleur.
- Noms des repères reliés par un trait, comme sur une planche d’anatomie. Si la place manque, seul le nom du point choisi est écrit.
- Menu flottant : à gauche sur ordinateur et tablette, en bas sur téléphone. Il disparaît pendant un quiz. Sur téléphone, Coupes et Animations s’ouvrent depuis l’accueil.
- Toutes les couleurs sont des variables en tête de `src/styles.css`.

## Pour un étudiant fatigué, sur son téléphone

- Une action principale par écran, en haut, dans un encadré de la couleur d’accent.
- Le reste en listes groupées : une ligne par destination, avec une phrase qui dit ce qu’on y trouve.
- Les réglages d’un quiz tiennent sur un écran, avec « Commencer » visible sans défiler.
- Les outils rares sont rangés dans « Plus », avec leur nom complet.
- Aucun écran vide sans suite : chaque page sans contenu propose quoi faire.
- Après une réponse : le résultat, la bonne réponse, puis pourquoi.
- Au doigt, 44 pixels de haut au moins pour les commandes.
- Tout se fait au clavier : flèches dans les choix, et retour sur la question suivante après une réponse.

Composants dans `src/ui/commun.tsx` : `AFaire`, `Lignes`, `Choix`, `Retour`.

## Partis pris

Listes courtes au lieu de pages sans fin, recherche partout, rien de verrouillé, noms toujours lisibles.

## Liens

- [[Application mobile]] · [[Accueil de l’application]] · [[Réglages]]
- Retour : [[Technique]]
