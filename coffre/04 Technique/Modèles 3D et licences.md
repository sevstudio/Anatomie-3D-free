---
type: technique
tags:
  - technique
  - licence
---

# Modèles 3D et licences

## Sources

| Source | Ce qu’on en prend | Licence |
| --- | --- | --- |
| [Z-Anatomy](https://www.z-anatomy.com) | Presque tout le corps, noms, repères | CC BY-SA 4.0 |
| [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html) | Base des modèles de Z-Anatomy | CC BY 4.0 |
| [Human Reference Atlas](https://humanatlas.io/3d-reference-library) | Jéjunum et iléum, reins, utérus, ovaires, trompes, seins, bassin féminin, vessie féminine | CC BY 4.0 |
| [IE-Map](https://doi.org/10.1038/s41598-021-82716-0), Ahmadi et al., 2021 ([fichiers](https://zenodo.org/records/10625570)) | Oreille interne. Certaines surfaces viennent de [David et al., 2016](https://doi.org/10.1038/srep32772) | CC BY 4.0 |
| [OpenEar](https://doi.org/10.1038/sdata.2018.297), Sieber et al., 2019 ([fichiers](https://doi.org/10.5281/zenodo.1473724)) | Tympan, marteau, enclume, étrier de l’oreille « Alpha » | CC BY 4.0 |
| Nous | Bassinet, calices et vaisseaux dans le rein, schématiques | CC BY-SA 4.0 |

> [!warning] À lire avant de publier ou de vendre
> - Il faut citer les sources. C’est fait dans Mon espace, Sources et licences.
> - Les modèles modifiés doivent rester sous CC BY-SA 4.0.
> - Les auteurs de Z-Anatomy demandent aussi le partage **du code** de l’application. Leur texte exact est plus bas.

## Ce qui manque

- Le rein et l’oreille interne de Z-Anatomy sont sous licence non commerciale : ils ont été écartés et remplacés.
- Tympan, malléus, incus, stapès, bassinet et vaisseaux dans le rein : écartés aussi, puis remplacés le 23 décembre 2026. Le modèle « Anatomy of the Inner Ear » de Dundee, non commercial, comprend le tympan et les osselets, et BodyParts3D n’en a aucun. Le bassinet a la même facture que le rein écarté.
- Un corps féminin entier. Les organes féminins sont présentés à part, sur un bassin féminin mis à l’échelle.

## Ce qui a été ajusté à la main

- **Intestin grêle** : resserré en hauteur et en profondeur pour tenir dans l’abdomen de Z-Anatomy. Le trajet des anses est celui d’un seul sujet.
- **Oreille interne** : l’oreille droite est placée à l’endroit du stapès, puis reflétée à gauche. Deux petites surfaces sans nom clair ont été rattachées à l’utricule : à faire vérifier.

- **Tympan et osselets** : les rampes de la cochlée et les canaux d’OpenEar ont été calés sur l’oreille interne d’IE-Map, avec un écart médian de 0,2 mm. Les 16 repères sont calculés sur les os, d’après leur définition.
- **Bassinet et vaisseaux dans le rein** : modélisés par nous, à partir des papilles, des pyramides, de l’uretère et des vaisseaux rénaux du modèle. L’ordre des vaisseaux est réel (segmentaires, interlobaires, arqués, interlobulaires), leur nombre et leur calibre sont schématiques.

## Licence de Z-Anatomy : le texte exact

Choix du 23 décembre 2026 : le code est publié sous GPL v3 et les modèles modifiés restent sous CC BY-SA 4.0. Creative Commons [déclare cette licence compatible avec la GPL v3](https://creativecommons.org/share-your-work/licensing-considerations/compatible-licenses/), dans ce sens seulement.

Source : [Z-LICENSE](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/edit), document indiqué par le [dépôt officiel](https://github.com/Z-Anatomy/Models-of-human-anatomy/blob/master/License.txt), lu le 23 décembre 2026.

> All the code and content shared by ‘Z-Anatomy’ is under CC-BY-SA 4.0 (Before 2027) or CC-BY-NC-SA 4.0 license (From 2027).

> FAQ: Yes, the integration of (a part of) the model inside an app made to read it requires sharing the modified model and the code of this app. Exported pictures and videos are also derivative works.

Source : [How to use, support and collaborate](https://docs.google.com/document/d/1vEr0rKQdBe8EoU-WrbZ06LeP9Zig0FhvkxwH-zSGHoM/edit), lu le même jour.

> The code that depends on the model is a derivative and must be shared. The environment it runs in (a platform, a website, an information system), if it is independent and makes sense without the model, is not.

Une licence payante existe aussi, à demander à Z-Anatomy, pour ceux qui veulent garder leur code fermé. À revoir avant un envoi sur un magasin d’applications.

## Refaire les modèles

> [!warning] Pas de version de 2027 ou après
> Le fichier utilisé date du 2 mai 2023. Ce que Z-Anatomy partage à partir de 2027 est non commercial.

1. Télécharger `Startup.blend` et la table des noms TA2 depuis Z-Anatomy, les fichiers GLB du Human Reference Atlas, les surfaces d’IE-Map, et le dossier `07_3D_Models` de l’oreille ALPHA d’OpenEar.
2. `blender -b --factory-startup -Y Startup.blend -P outils/modeles/1-exporter-z-anatomy.py -- <dossier brut>`
3. `node --max-old-space-size=6000 outils/modeles/2-convertir.mjs <dossier brut> <dossier HRA> <TA2.csv> <dossier IE-Map> <dossier OpenEar>`
4. `npm run contenu`, puis `npm test`

L’option `-Y` empêche un fichier téléchargé d’exécuter ses scripts. Les coquilles des noms se corrigent dans `COQUILLES`, en tête du convertisseur.

## Liens

- [[Atlas par système]] · [[Animations Blender]] · [[Décisions]]
- Retour : [[Technique]]
