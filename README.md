<div align="center">

<img src="docs/images/banniere.png" alt="Anatomie 3D, l’atlas d’anatomie libre et gratuit pour les étudiants en médecine" width="100%">

<a href="https://sevstudio.github.io/Anatomie-3D-free/"><img src="https://img.shields.io/badge/Ouvrir%20l%E2%80%99application-0b6e60?style=for-the-badge" alt="Ouvrir l’application" height="44"></a>

**[sevstudio.github.io/Anatomie-3D-free](https://sevstudio.github.io/Anatomie-3D-free/)**
<br>Gratuit, sans compte, sur ordinateur, tablette et téléphone

[![Contrôles](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
[![Licence : GPL v3](https://img.shields.io/badge/code-GPL%20v3-0b6e60)](LICENSE)
[![Modèles 3D : CC BY-SA 4.0](https://img.shields.io/badge/mod%C3%A8les%203D-CC%20BY--SA%204.0-0b6e60)](CREDITS.md)
[![Contributions bienvenues](https://img.shields.io/badge/contributions-bienvenues-0b6e60)](CONTRIBUTING.md)

**[Fonctions](#ce-que-lon-peut-faire)** · **[Installer](#installer)** · **[Contribuer](CONTRIBUTING.md)** · **[Crédits](CREDITS.md)** · **[English](README.en.md)**

</div>

## Pourquoi cette application

Beaucoup d’étudiants en médecine cherchent une application d’anatomie en 3D pour travailler, et n’en trouvent pas de gratuite. Anatomie 3D a été créée pour eux. Elle est gratuite, sans abonnement, sans compte et sans publicité, et son code est ouvert à tous.

> [!WARNING]
> **Les cours et les quiz ont été générés par une IA. Aucun enseignant ne les a relus.**
>
> Ils peuvent contenir des erreurs. C’est à vous de les vérifier avec vos cours, vos livres et vos enseignants avant de vous y fier pour un examen. L’application sert à étudier, jamais à poser un diagnostic ou à soigner.
>
> Vous avez trouvé une erreur ? [Signalez-la](../../issues/new/choose), elle sera corrigée pour tout le monde.

<div align="center">
<img src="docs/images/demo.gif" alt="Le squelette tourne dans l’atlas" width="90%">
</div>

## Ce que l’on peut faire

| | |
| --- | --- |
| **Atlas 3D** | 2 008 structures, 19 systèmes à afficher ou masquer, dissection couche par couche, repères nommés, noms en français, et en latin pour presque toutes. L’oreille va jusqu’au tympan et aux osselets, le rein jusqu’au bassinet et à ses vaisseaux |
| **Coupes** | Axiales, coronales et sagittales, calculées dans le modèle, en couleur ou en gris comme un scanner |
| **Animations** | 44 mouvements des articulations et 6 schémas, avec le plan, l’axe, l’amplitude et les muscles moteurs |
| **Cours** | 11 chapitres et 86 sections, reliés au modèle 3D |
| **Quiz** | Identifier, localiser, nommer ou pointer un repère, QCM, muscles, mise en ordre, examen blanc |
| **Révision** | 604 cartes recto verso, remontrées au bon moment, et suivi de la progression |

L’application marche sans Internet. Tout reste sur votre appareil : ni compte, ni serveur, ni mesure d’audience.

<table>
<tr>
<td width="50%"><img src="docs/images/atlas.webp" alt="Atlas : le fémur, ses repères et sa fiche"><br><sub>Une structure, ses repères et sa fiche</sub></td>
<td width="50%"><img src="docs/images/coupes.webp" alt="Coupe axiale de l’abdomen avec le nom des organes"><br><sub>Une coupe axiale, avec les noms</sub></td>
</tr>
<tr>
<td><img src="docs/images/animations.webp" alt="Animation de l’abduction de l’épaule"><br><sub>L’abduction de l’épaule, image par image</sub></td>
<td><img src="docs/images/quiz.webp" alt="La liste des quiz"><br><sub>Les quiz, sur le modèle ou sur le cours</sub></td>
</tr>
<tr>
<td><img src="docs/images/oreille.webp" alt="L’enclume, un des osselets de l’oreille, et ses repères"><br><sub>L’enclume, un des trois osselets de l’oreille</sub></td>
<td><img src="docs/images/rein.webp" alt="Le bassinet et les calices dans le rein"><br><sub>Le bassinet et ses calices, de forme schématique</sub></td>
</tr>
<tr>
<td><img src="docs/images/cours.webp" alt="Le cours et ses onze chapitres"><br><sub>Le cours, en onze chapitres</sub></td>
<td><img src="docs/images/sombre.webp" alt="Atlas en thème sombre"><br><sub>Le thème sombre</sub></td>
</tr>
</table>

<div align="center">
<img src="docs/images/telephone.webp" alt="L’application sur téléphone : accueil, atlas, cours et quiz" width="90%">
<br><sub>Sur téléphone : accueil, atlas, cours et quiz</sub>
</div>

## Installer

**Le plus simple : ouvrez [le site](https://sevstudio.github.io/Anatomie-3D-free/).** Il n’y a rien à installer. Après la première ouverture, il marche aussi sans Internet.

> [!NOTE]
> Il n’y a pas encore de fichier Android ou iPhone prêt à télécharger, ni de fiche sur les magasins d’applications. Chacun peut fabriquer ces fichiers à partir de ce dépôt.

| Appareil | Comment | Sans Internet |
| --- | --- | --- |
| **Ordinateur** | [Le site](https://sevstudio.github.io/Anatomie-3D-free/), dans le navigateur | Oui, après la première ouverture |
| **Android** | [Le site](https://sevstudio.github.io/Anatomie-3D-free/), ou un fichier APK à installer : [tutoriel](docs/installer-android.md) | Oui |
| **iPhone et iPad** | [Le site](https://sevstudio.github.io/Anatomie-3D-free/) ajouté à l’écran d’accueil, ou un fichier IPA avec SideStore : [tutoriel](docs/installer-iphone.md) | Oui |

Le site est hébergé par GitHub, qui [enregistre l’adresse IP des visiteurs](https://docs.github.com/fr/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) pour sa sécurité. Vos notes et votre progression ne quittent pas votre appareil.

### Lancer le projet sur son ordinateur

Il faut [Node.js](https://nodejs.org) 24 ou plus récent. Téléchargez le projet avec le bouton **Code** en haut de cette page, ou clonez-le.

```bash
cd application
npm install
npm run dev
```

L’application s’ouvre dans le navigateur. Sous Windows, un double-clic sur `Lancer Anatomie 3D.cmd` fait la même chose.

### Fabriquer les fichiers Android et iPhone

Copiez ce dépôt sur votre compte avec **Fork**. Dans l’onglet **Actions**, choisissez **Fichiers d’installation**, puis **Run workflow**. L’APK sort signé avec une clé de test publique, l’IPA sans signature : la suite est dans [Application mobile](coffre/04%20Technique/Application%20mobile.md).

### Mettre son propre site en ligne

`npm run build` produit un dossier `application/dist/` d’environ 14 Mo, à déposer sur n’importe quel hébergement de fichiers en `https`. Il n’y a pas de serveur à gérer. Pour GitHub Pages, lancez **Site** dans l’onglet Actions. Le détail est dans [Version web](coffre/04%20Technique/Version%20web.md).

### Modifier la version mobile

Elle s’ouvre avec [Expo Go](https://expo.dev/go), sur Android et iPhone.

```bash
cd mobile
npm install
npm start
```

Scannez ensuite le code QR. La marche à suivre complète, dont le compte Expo demandé sur iPhone, est dans [Application mobile](coffre/04%20Technique/Application%20mobile.md).

### Ce qui a été essayé

| Version | Essai |
| --- | --- |
| Site en ligne | Sur ordinateur, en taille téléphone, avec puis sans Internet |
| Navigateur sur ordinateur | Tous les écrans, et chaque quiz jusqu’au bilan |
| APK | Sur un Android 15 virtuel, pas encore sur un vrai téléphone |
| IPA | Fabriqué et contrôlé, jamais lancé sur un iPhone |
| Site sur l’écran d’accueil | Simulé sur ordinateur, sans Internet. Pas encore sur un iPhone |

## Comment c’est fait

```mermaid
flowchart LR
  N["Notes du cours<br/>coffre/"] -->|npm run contenu| D["Données JSON"]
  M["Modèles libres<br/>Z-Anatomy, HRA, IE-Map, OpenEar"] -->|Blender puis Node| G["Modèles compressés"]
  D --> W["Application web<br/>React et Three.js"]
  G --> W
  W -->|mêmes écrans| T["Téléphone et tablette<br/>Expo"]
```

| Dossier | Contenu |
| --- | --- |
| [`application/`](application) | L’application web : Vite, React, TypeScript, Three.js |
| [`mobile/`](mobile) | L’application téléphone et tablette, avec Expo. Elle réutilise les écrans du web |
| [`coffre/`](coffre) | Un coffre [Obsidian](https://obsidian.md) : le cours, les questions, les choix techniques et le journal |
| [`docs/`](docs) | Les tutoriels d’installation et les images de cette page |

Le cours affiché dans l’application vient des notes de `coffre/03 Anatomie/`. Pour corriger une phrase ou une question, on corrige la note, pas le code. L’[architecture](coffre/04%20Technique/Architecture.md) est décrite en détail dans le coffre.

## Participer

Vous n’avez pas besoin de savoir programmer. Relire une section du cours est l’aide la plus utile, surtout si vous enseignez l’anatomie. Le [guide de contribution](CONTRIBUTING.md) explique comment faire, et la liste des idées est dans [À faire](coffre/05%20Suivi/%C3%80%20faire.md).

## Licence

- **Code, cours et questions** : [GNU GPL v3](LICENSE) ou ultérieure. Vous pouvez utiliser, modifier et partager l’application. Si vous en distribuez une version modifiée, elle doit rester libre, avec son code, sous la même licence.
- **Modèles 3D** : ils gardent la licence de leurs auteurs, CC BY-SA 4.0 ou CC BY 4.0. Le détail est dans [CREDITS.md](CREDITS.md).

L’application est fournie sans aucune garantie. Elle a été écrite avec l’aide d’une IA, y compris une grande partie du code.

Merci à [Z-Anatomy](https://www.z-anatomy.com), à [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html), au [Human Reference Atlas](https://humanatlas.io), à [IE-Map](https://doi.org/10.1038/s41598-021-82716-0) et à [OpenEar](https://doi.org/10.1038/sdata.2018.297) : sans leurs modèles ouverts, cette application n’existerait pas.
