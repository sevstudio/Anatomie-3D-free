# Contribuer à Anatomie 3D

Merci de votre aide. Il y a trois façons de participer, de la plus simple à la plus technique.

## Signaler une erreur

Ouvrez un [signalement](../../issues/new/choose) et choisissez le bon formulaire. Pour une erreur d’anatomie, donnez la phrase ou la question, ce qui serait juste, et une source.

Ne mettez jamais de donnée de patient, ni d’image d’un livre ou d’une autre application.

## Relire ou corriger le cours

Le cours et les quiz ont été générés par une IA. Une relecture par un enseignant ou un professionnel est ce qui manque le plus.

1. Les textes sont dans `coffre/03 Anatomie/`, un dossier par chapitre. Ils se lisent avec [Obsidian](https://obsidian.md) ou n’importe quel éditeur.
2. Corrigez la note. Ne touchez pas aux fichiers JSON de `application/src/donnees/`, ils sont produits à partir des notes.
3. Dans `application/`, lancez `npm run contenu`.
4. Citez votre source dans la demande de fusion.

Si vous ne savez pas utiliser Git, un signalement suffit.

## Modifier le code

```bash
cd application
npm install
npm run dev
```

Avant de proposer un changement :

```bash
npm test                   # logique et liens du contenu
npm run build              # types et compilation
npm run verifier-coffre    # liens entre les notes
```

Si vous touchez à `mobile/`, installez aussi ses dépendances et lancez `npx tsc --noEmit`.

Quelques règles :

- Un changement par demande de fusion, avec une phrase qui dit pourquoi.
- Un écran s’écrit dans `application/src/ecrans/`. Le téléphone le réutilise, il ne se recopie pas.
- `application/src/noyau/` contient la logique, sans React ni Three.js. Une nouvelle règle s’accompagne d’un test.
- Tout doit marcher au clavier, au doigt et avec un lecteur d’écran.
- Pas de compte, pas de mesure d’audience, pas d’envoi de données.
- Mettez à jour la note de la fonction dans `coffre/02 Fonctionnalités/` et ajoutez une ligne au [journal](coffre/05%20Suivi/Journal.md).

L’[architecture](coffre/04%20Technique/Architecture.md) et les [décisions](coffre/05%20Suivi/D%C3%A9cisions.md) sont dans le coffre.

## Ajouter un modèle 3D

Seules les licences compatibles avec CC BY-SA 4.0 sont acceptées : domaine public, CC BY ou CC BY-SA. Une licence « NC » ou « ND » est refusée. Ajoutez la source à [CREDITS.md](CREDITS.md).

## Licence de vos contributions

Votre contribution est publiée sous la licence du fichier que vous modifiez : [GNU GPL v3](LICENSE) ou ultérieure pour le code et le cours, CC BY-SA 4.0 pour les modèles tirés de Z-Anatomy. Tout le monde suit le [code de conduite](CODE_OF_CONDUCT.md).
