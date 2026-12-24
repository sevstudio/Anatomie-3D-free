# Installer Anatomie 3D sur Android

**Sans rien installer, l’application s’ouvre aussi dans le navigateur : [sevstudio.github.io/Anatomie-3D-free](https://sevstudio.github.io/Anatomie-3D-free/).** La suite concerne le fichier APK.

Il faut un téléphone ou une tablette sous Android 7 ou plus récent, et environ 200 Mo libres. Le fichier pèse environ 42 Mo. Aucun compte n’est demandé.

Le fichier n’est pas encore proposé au téléchargement. Pour le fabriquer, voir [le README](../README.md#fabriquer-les-fichiers-android-et-iphone).

1. Copiez le fichier `anatomie-3d.apk` sur le téléphone : par câble, par Drive, ou en vous l’envoyant.
2. Sur le téléphone, ouvrez l’application **Fichiers**, puis touchez `anatomie-3d.apk`.
3. Android dit que cette source n’est pas autorisée. Touchez **Paramètres**, puis activez **Autoriser cette source**. Revenez en arrière.
4. Touchez **Installer**. Si Play Protect propose d’analyser l’application, acceptez.
5. Ouvrez **Anatomie 3D**. Coupez ensuite l’autorisation de l’étape 3, elle ne sert plus.

Les noms des boutons changent un peu selon la marque du téléphone.

## Mettre à jour

Installez le nouvel APK par-dessus l’ancien. Vos favoris, vos notes et votre progression restent.

> [!WARNING]
> Désinstaller l’application efface ces données. Exportez-les avant, dans **Espace**, **Réglages**, **Exporter**.

## Si ça bloque

| Message | Que faire |
| --- | --- |
| « Application non installée » | Une version signée avec une autre clé est déjà là : exportez vos données, désinstallez-la, puis recommencez |
| L’écran reste sur « Ouverture d’Anatomie 3D… » | Mettez à jour **Android System WebView** et **Chrome** dans le Play Store |
| « Développeur non vérifié » | Google contrôle désormais l’identité des développeurs dans certains pays, et partout à partir de 2027. L’installation reste possible par le [parcours avancé d’Android](https://developer.android.com/developer-verification) |

N’installez que l’APK donné par ce projet : un fichier trouvé ailleurs peut avoir été modifié.
