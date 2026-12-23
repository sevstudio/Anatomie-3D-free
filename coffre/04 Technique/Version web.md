---
type: technique
maj: 2026-12-23
tags:
  - technique
  - web
---

# Version web

Le site complet tient dans `application/dist`, produit par `npm run build`. Aucun serveur n’est nécessaire : ce sont de simples fichiers, 60 pour 13,6 Mo.

## Sans Internet

`public/sw.js` copie tout le site sur l’appareil à la première visite, soit environ 10 Mo téléchargés. `vite.config.ts` lui donne la liste des fichiers et leur empreinte à chaque compilation.

- **Mise à jour** : seuls les fichiers changés sont repris. La nouvelle version attend que l’application soit fermée, pour ne pas mélanger deux versions.
- **iPhone plus anciens** : `tsconfig.json` s’arrête à ES2023, pour refuser les fonctions absentes d’iOS 16.4 comme `Map.groupBy`.
- **État** : Espace, Réglages dit si la copie est terminée.

## Écran d’accueil

- `manifest.webmanifest` et les icônes `icone-180.png`, `icone-192.png`, `icone-512.png`. L’iPhone n’accepte pas d’icône SVG.
- Safari efface les données d’un site après 7 jours sans visite, **sauf** pour une application ajoutée à l’écran d’accueil : [WebKit](https://webkit.org/tracking-prevention/).
- Exporter passe par la feuille de partage, car un téléchargement peut y rester sans suite.

## Mettre en ligne

> [!warning] Rien n’est en ligne
> Publier est le choix du propriétaire du projet. Le site serait visible de tous.

`.github/workflows/site.yml` publie sur GitHub Pages, seulement si on le lance à la main.

- Avec un compte GitHub gratuit, [le dépôt doit être public](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
- L’adresse contient le nom du compte et celui du dépôt.
- [Limites](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) : 1 Go par site, 100 Go envoyés par mois, soit environ 10 000 premières ouvertures.

## Vérifié, pas vérifié

- Vérifié le 23 décembre 2026 sur ordinateur avec Edge en taille téléphone, dans un sous-dossier comme sur GitHub Pages : une seule visite, puis serveur coupé. L’atlas, les coupes, les animations, les quiz et le cours s’ouvrent, les réglages restent, et une mise à jour ne reprend que les fichiers changés.
- **Pas vérifié** : Safari, un vrai iPhone, la publication elle-même.

## Liens

- [[Application mobile]] · [[Architecture]] · [[À faire]]
- Retour : [[Technique]]
