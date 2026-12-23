---
type: technique
tags:
  - technique
  - animation
---

# Animations Blender

Les 44 mouvements viennent de `blender/squelette-anime.blend` : un squelette articulé et une action par mouvement. Les 6 schémas d’articulation viennent de `blender/articulations-schemas.blend`.

## Modifier un mouvement

1. Changer son angle, son axe ou son texte dans `application/outils/animations/mouvements.py`.
2. Lancer `animer.py` avec Blender, sans fenêtre. La commande est en tête du fichier. Compter 5 minutes.
3. Le script réécrit `public/animations.json` et le fichier `.blend`.

Les schémas se refont avec `schemas.py`.

> [!info] Fichiers `.blend`
> Ils ne sont pas dans le dépôt GitHub : Blender y enregistre des chemins de l’ordinateur. Les scripts les refont, à partir du fichier `Startup.blend` de Z-Anatomy.

## Limites

- Os et disques seulement : les muscles ne se déforment pas.
- Côté droit seulement pour les membres.
- Amplitudes moyennes d’un adulte, à faire valider par un enseignant.

## Liens

- [[Animations]] · [[Modèles 3D et licences]]
- Retour : [[Technique]]
