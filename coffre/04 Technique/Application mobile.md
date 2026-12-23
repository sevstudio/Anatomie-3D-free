---
type: technique
maj: 2026-12-23
tags:
  - technique
  - mobile
---

# Application mobile

La même application que sur le web, pour téléphone et tablette, dans `mobile/`. Expo SDK 58, essayée avec Expo Go.

## Comment ça marche

Une page web embarquée affiche les écrans de `application/src`. Le téléphone s’occupe du reste. **Rien n’est écrit deux fois** : corriger un écran le corrige partout.

| Fichier de `mobile/` | Rôle |
| --- | --- |
| `App.tsx` | Côté téléphone : sauvegarde, partage, liens, bouton retour, barre d’état |
| `src/Anatomie.tsx` | La page embarquée (`use dom`), qui charge l’application |
| `src/Barre.tsx` | Barre en [[Liquid Glass]] d’iOS 26 : en bas sur iPhone, à gauche sur iPad |
| `metro.config.js` | Permet de lire le code de `application/src` |
| `outils/preparer.mjs` | Copie les modèles 3D depuis `application/public` |
| `outils/essai.mjs` | Essai automatique en quatre tailles d’écran |

Le point de rencontre est `application/src/etat/hote.ts` : sauvegarde, partage de fichiers, thème et plein écran y passent. Sans téléphone, le navigateur fait ces tâches lui-même.

## Pas d’écran vide

- **Au lancement** : le téléphone montre un écran d’attente. La barre n’apparaît qu’une fois la page prête, car avant elle ne peut pas répondre.
- **Entre les onglets** : un écran ouvert reste monté, caché. Atlas, Cours, Quiz et Espace se préparent juste après l’ouverture. Un exercice en cours n’est pas gardé, il se reprend depuis la sauvegarde.
- **La page ne se recharge pas** : sur téléphone, la route vit en mémoire (`application/src/etat/route.ts`) et l’adresse de la page ne change jamais.
- **Vue web** : `react-native-webview` sur iPhone, `@expo/dom-webview` sur Android, choisies par `useExpoDOMWebView` dans `App.tsx`. Ne pas les échanger : chacune laisse un écran vide sur l’autre téléphone.

> [!bug] Ce que montrait un essai sur iPhone, le 23 décembre 2026
> Sur iPhone, le nouvel écran s’affichait, puis toute la page se rechargeait environ une demi-seconde plus tard. Au lancement, `@expo/dom-webview` signalait « Unable to find the 'DomWebView' view ». Le déclencheur exact du rechargement n’est pas établi. L’essai sur ordinateur ne pouvait pas le voir : il n’utilise pas la vue web du téléphone.

Sur l’ordinateur ralenti six fois, l’atlas s’affiche en environ 0,1 seconde au lieu de 1.

## L’essayer sur un téléphone

1. Installer **Expo Go** depuis l’App Store ou Google Play.
2. Mettre le téléphone et l’ordinateur sur le même Wi-Fi.
3. Double-clic sur `Lancer sur telephone.cmd`, à la racine du projet. Un code QR s’affiche.
4. **Android** : scanner le code dans Expo Go.
5. **iPhone** : il faut un compte Expo, le même des deux côtés. Taper `npx expo login` dans `mobile/`, se connecter aussi dans Expo Go, puis scanner le code avec l’appareil photo.

> [!info] Expo Go sur iPhone
> L’App Store propose la version 58.0.9, vue le 23 décembre 2026, qui correspond à notre version d’Expo. La connexion au même compte est [demandée par Expo sur un vrai iPhone](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/).

> [!warning] À faire soi-même
> La connexion au compte Expo est personnelle : aucun outil ne doit la faire à votre place.

## Vérifié, pas vérifié

- Vérifié sur l’ordinateur : la page embarquée en taille téléphone et tablette, debout et couchée, avec un faux téléphone à la place du vrai. Compilation iPhone et Android.
- Essayé dans Expo Go sur iPhone le 23 décembre 2026 : l’application s’ouvre et les onglets marchent. Des écrans vides ont été signalés, puis corrigés.
- Essayé le 23 décembre 2026 sur un Android 15 virtuel, avec un APK d’essai : l’atlas, les coupes, les animations et la liste des quiz s’affichent, la progression reste après un redémarrage, et l’application s’ouvre sans Internet.
- **Pas vérifié** : l’APK sur un vrai téléphone Android, l’IPA sur un iPhone, un quiz entier dans l’application installée, la deuxième correction, avec `react-native-webview`, sur un vrai téléphone, le partage de fichiers, la fluidité.

## APK et IPA

GitHub les fabrique : onglet **Actions**, **Fichiers d’installation**, **Run workflow**. Rien ne vient ainsi de l’ordinateur. Le détail est dans `.github/workflows/installation.yml`.

- **APK** : il sort signé avec la clé de test publique d’Android. Avant de le donner, il faut le signer avec la clé du projet, avec `apksigner`. Cette clé reste hors du dépôt : **sans elle, plus aucune mise à jour possible**.
- **IPA** : il sort sans signature. Chacun le signe avec son compte Apple.
- **Quota** : sur un dépôt privé, une minute de macOS compte pour dix.
- **Sauvegardes** : rien ne part dans la sauvegarde Google (`allowBackup` à `false` dans `mobile/app.json`), et AsyncStorage écarte son dossier de celle d’iCloud.
- **Lecture des modèles** : dans l’application installée, la page est en `file://`, où `fetch` est refusé. `telecharger`, dans `application/src/etat/hote.ts`, passe alors par `XMLHttpRequest`.
- **Tutoriels** : `docs/installer-android.md` et `docs/installer-iphone.md`.
- **Avant un magasin d’applications**, lire [[Modèles 3D et licences]] : la publication est concernée.

## Sources

- Expo, [Using React DOM in Expo native apps](https://docs.expo.dev/guides/dom-components/)
- Expo, [Expo Go](https://docs.expo.dev/get-started/expo-go/)

## Liens

- [[Architecture]] · [[Liquid Glass]] · [[Décisions]] · [[À faire]]
- Retour : [[Technique]]
