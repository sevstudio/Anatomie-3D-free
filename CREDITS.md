# Crédits et licences

Le code, le cours et les questions sont sous [GNU GPL v3](LICENSE) ou ultérieure. Les éléments ci-dessous gardent la licence de leurs auteurs.

## Modèles 3D

Ils se trouvent dans `application/public/modeles/`. En sont aussi tirés : les images de `application/public/vignettes/` et de `docs/images/`, `application/public/animations.json`, et les noms et repères de `application/src/donnees/structures.json` et `reperes.json`.

| Source | Ce qui en vient | Licence | Modifications |
| --- | --- | --- | --- |
| [Z-Anatomy](https://www.z-anatomy.com), d’après BodyParts3D | Presque tout le corps, les noms et les repères. Auteurs du modèle humain : Kousaku Okubo et Gauthier Kervyn | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr) | Allégés, recolorés, renommés en français, animés |
| [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html), © The Database Center for Life Science | Base des modèles de Z-Anatomy | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) | Voir Z-Anatomy |
| « Brainder » et « White matter », University of Washington | Modèles de référence cités par Z-Anatomy | Repris par Z-Anatomy sous CC BY-SA 4.0 | Voir Z-Anatomy |
| « Cranial Nerves and Foramina », University of Dundee, CAHID | Modèle de référence cité par Z-Anatomy | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) | Voir Z-Anatomy |
| [Human Reference Atlas](https://humanatlas.io/3d-reference-library), HuBMAP | Reins, jéjunum et iléum, utérus, ovaires, trompes, seins, bassin et vessie féminins | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) | Allégés, mis à l’échelle |
| [IE-Map](https://doi.org/10.1038/s41598-021-82716-0), Ahmadi, Raiser, Rühl et al., 2021 ([fichiers](https://zenodo.org/records/10625570)), avec des surfaces de [David et al., 2016](https://doi.org/10.1038/srep32772) | Oreille interne | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) | Allégée, placée dans le crâne, reflétée à gauche |
| [OpenEar](https://doi.org/10.1038/sdata.2018.297), Sieber et al., 2019 ([fichiers](https://doi.org/10.5281/zenodo.1473724)), oreille « Alpha » | Tympan, marteau, enclume, étrier | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) | Allégés, calés sur l’oreille interne, reflétés à gauche ; repères placés par nous |
| Anatomie 3D | Bassinet, calices et vaisseaux dans le rein, calculés par `application/outils/modeles/rein-vaisseaux.mjs` | CC BY-SA 4.0 | Formes schématiques, qui suivent les papilles et les pyramides du Human Reference Atlas |

**Les modèles modifiés tirés de Z-Anatomy restent sous CC BY-SA 4.0.** Si vous les réutilisez, citez les sources et gardez cette licence.

Version utilisée : le fichier `Startup.blend` daté du 2 mai 2023, téléchargé le 22 décembre 2026. Ce que Z-Anatomy partage à partir de 2027 passe sous une licence non commerciale : ne le mélangez pas à ce projet.

### Pièces écartées

Z-Anatomy cite deux modèles de référence réservés à un usage non commercial : « Kidney » (Lissie Cowley) et « Anatomy of the Inner Ear » (University of Dundee School of Medicine). Le script `application/outils/modeles/1-exporter-z-anatomy.py` écarte les pièces qui en viennent, ou qui en viennent probablement :

- le rein, l’oreille interne, le tympan, les osselets : remplacés par les modèles libres ci-dessus ;
- le bassinet et les vaisseaux dans le rein : aucun modèle libre convenable trouvé, ils ont été modélisés pour ce projet.

Les auteurs de Z-Anatomy demandent que le code d’une application construite autour de leur modèle soit partagé. C’est le cas ici. Leurs conditions sont citées dans [Modèles 3D et licences](coffre/04%20Technique/Mod%C3%A8les%203D%20et%20licences.md).

## Noms

Noms français et latins : table Terminologia Anatomica (TA2) distribuée avec Z-Anatomy, complétée et corrigée.

## Cours et questions

Textes générés par une IA et non relus par un enseignant. Des faits ont été comparés à [OpenStax, Anatomy and Physiology 2e](https://openstax.org/details/books/anatomy-and-physiology-2e), au [Muscle Atlas de l’université de Washington](https://rad.washington.edu/muscle-atlas/) et à Wikipédia. Les notes vérifiées de cette façon citent leur source.

## Logiciels et police

React, Three.js, meshoptimizer, marked, Expo, React Native (MIT), Lucide (ISC), Vite et Vitest (MIT), TypeScript et Playwright (Apache 2.0), police Atkinson Hyperlegible Next (OFL). Ils ne sont pas copiés dans ce dépôt : `npm install` les télécharge. Leurs textes de licence sont livrés avec l’application, dans `application/public/licences.txt`, refait par `npm run licences`.

## Autres applications

Aucune image, aucun modèle et aucun texte d’une autre application d’anatomie n’est repris.
