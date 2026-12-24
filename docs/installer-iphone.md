# Installer Anatomie 3D sur iPhone et iPad

Il y a deux solutions. La progression reste sur l’appareil dans les deux cas.

| | Écran d’accueil (conseillé) | Vraie application, avec SideStore |
| --- | --- | --- |
| Ordinateur | Non | Une fois, pour l’installation |
| Compte Apple à donner | Non | Oui |
| Durée | Sans limite | 7 jours, à renouveler depuis l’iPhone |
| Sans Internet | Oui, après la première ouverture | Oui, mais le renouvellement demande Internet |
| Taille | Environ 10 Mo à télécharger | Environ 17 Mo |

Les données des deux versions sont séparées. Pour passer de l’une à l’autre : **Espace**, **Réglages**, **Exporter**, puis **Importer**.

## Solution 1 : l’écran d’accueil

**Adresse du site : [sevstudio.github.io/Anatomie-3D-free](https://sevstudio.github.io/Anatomie-3D-free/)**

Il faut iOS 16.4 ou plus récent.

1. Ouvrez [le site](https://sevstudio.github.io/Anatomie-3D-free/) dans **Safari**.
2. Touchez **Partager**. Sur les versions récentes d’iOS, ce bouton peut être dans le menu **…**.
3. Touchez **Sur l’écran d’accueil**. Si l’option **Ouvrir comme app web** s’affiche, laissez-la activée.
4. Touchez **Ajouter**.
5. Ouvrez **Anatomie 3D** depuis l’écran d’accueil, avec Internet.
6. Allez dans **Espace**, **Réglages**. Quand vous lisez « Prête à marcher sans Internet », vous pouvez couper la connexion.

Les mises à jour se téléchargent seules. Elles s’appliquent après avoir fermé puis rouvert l’application.

> [!WARNING]
> Supprimer l’icône peut effacer vos données. Exportez-les avant, dans **Espace**, **Réglages**, **Exporter**.

## Solution 2 : la vraie application, avec SideStore

Apple n’accepte que les applications signées, et le fichier `anatomie-3d.ipa` ne l’est pas. [SideStore](https://sidestore.io) le signe avec votre compte Apple, puis renouvelle cette signature depuis l’iPhone.

Il faut iOS 16.4 ou plus récent, un code de verrouillage, le Wi-Fi, un câble et un ordinateur.

Le fichier n’est pas encore proposé au téléchargement. Pour le fabriquer, voir [le README](../README.md#fabriquer-les-fichiers-android-et-iphone).

> [!WARNING]
> SideStore, iloader et LocalDevVPN ne sont ni d’Apple ni de ce projet, et votre compte Apple est demandé. Il n’a pas besoin d’être celui de l’iPhone : un second compte, créé exprès, est plus prudent.

### Installer SideStore

1. Sur l’iPhone, installez **LocalDevVPN** depuis l’App Store.
2. Sur l’ordinateur, installez [iloader](https://github.com/nab138/iloader). Sous Windows, il faut aussi iTunes, de préférence depuis le site d’Apple.
3. Branchez l’iPhone, déverrouillez-le et touchez **Se fier à cet ordinateur**.
4. Dans iloader, connectez-vous avec le compte Apple choisi et sélectionnez l’iPhone. Cliquez sur **Install SideStore (Stable)**.
5. Sur l’iPhone, ouvrez **Réglages**, **Général**, **VPN et gestion de l’appareil**. Touchez le compte et faites-lui confiance.
6. Ouvrez **Réglages**, **Confidentialité et sécurité**, **Mode développeur**. Activez-le, puis laissez l’iPhone redémarrer.
7. Ouvrez **LocalDevVPN** et touchez **Connect**.
8. Ouvrez **SideStore**, connectez-vous avec le même compte. Dans **My Apps**, touchez **7 DAYS** à côté de SideStore.

### Installer Anatomie 3D

1. Enregistrez `anatomie-3d.ipa` dans l’application **Fichiers** de l’iPhone.
2. Vérifiez que LocalDevVPN est connecté.
3. Dans SideStore, **My Apps**, touchez **+**, puis choisissez le fichier.

L’ordinateur ne sert plus ensuite.

### Garder l’application

SideStore renouvelle les applications en arrière-plan quand LocalDevVPN est connecté. Ne comptez pas seulement dessus : une fois par semaine, ouvrez **My Apps** et regardez le nombre de jours restants. Touchez ce nombre pour renouveler.

- **Trois applications au plus** avec un compte gratuit, SideStore compris.
- **Après une mise à jour d’iOS**, SideStore peut demander un nouveau fichier de jumelage. Rebranchez l’iPhone, puis dans iloader : **Manage Pairing File**, **Place**.
- **Un compte Apple Developer payant** (99 dollars par an) porte la durée à un an.

Ces étapes viennent de la [documentation de SideStore](https://docs.sidestore.io/docs/installation/install), sauf le bouton **+**, décrit par des guides tiers. Elles n’ont pas été essayées avec Anatomie 3D.
