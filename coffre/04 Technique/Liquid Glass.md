---
type: technique
maj: 2026-12-23
tags:
  - technique
  - design
---

# Liquid Glass

Le matériau d’Apple depuis iOS 26 : une couche translucide qui laisse voir le contenu, dévie la lumière à ses bords et bouge avec le doigt. L’application en reprend les règles, sur le web comme sur mobile.

## L’idée en une phrase

> [!tip] Le verre porte les commandes, jamais le contenu
> Menu, barres et panneaux flottent en verre. Le cours, les fiches et les listes restent sur un fond plein.

## Règles d’Apple, et ce qu’on en fait

| Règle | Dans l’application |
| --- | --- |
| Le verre forme une couche à part, pour les commandes et la navigation | Menu, outils de l’atlas, fiche au-dessus de la 3D, consigne du quiz |
| Pas de verre dans la couche du contenu | Cartes, tableaux et cours sur fond plein |
| L’utiliser avec retenue | Deux ou trois surfaces de verre par écran au plus |
| Ne pas empiler du verre sur du verre | Un bouton posé sur un panneau de verre a un fond simple |
| Variante normale dès qu’il y a du texte | Seule variante utilisée. La variante claire est réservée aux photos et vidéos |
| Garder le texte lisible quand le contenu défile dessous | Fondu au bord de l’écran, derrière le menu |
| Formes arrondies et concentriques | Rayon du panneau = rayon du bouton + marge |
| Prévoir ceux qui réduisent la transparence, le contraste ou les mouvements | Réglage « Transparence », et réglages du système respectés |

## Sur le web

Le navigateur n’a pas de Liquid Glass. On l’imite, dans `application/src/styles.css` :

- `backdrop-filter` : flou et saturation de ce qui est derrière ;
- un voile clair ou sombre, assez dense pour que le texte reste lisible ;
- un reflet fin sur le bord et une ombre douce ;
- `src/ui/lentille.ts` : la déviation au bord, par un filtre SVG. Chrome et Edge seulement. Ailleurs, le verre reste flou, sans déviation.

| Variable | Rôle |
| --- | --- |
| `--verre-mince` | Voile du menu et des petites barres |
| `--verre-epais` | Voile des panneaux qui portent du texte |
| `--flou`, `--reflet`, `--ombre` | Flou, bord lumineux, ombre |
| `--rayon`, `--rayon-carte`, `--rayon-verre` | 14, 22 et 26 pixels |

Fond plein à la place du verre dans quatre cas : navigateur sans `backdrop-filter`, « réduire la transparence », « augmenter le contraste », ou réglage de l’application.

## Sur iPhone et iPad

La barre de navigation est en **vrai** Liquid Glass, par `expo-glass-effect` : `GlassView` et `GlassContainer`, dans `mobile/src/Barre.tsx`. Ce module fait partie d’Expo Go.

- Il faut iOS 26 ou plus. `isLiquidGlassAvailable()` et `isGlassEffectAPIAvailable()` sont testés tous les deux, car certaines bêtas d’iOS 26 plantent sans le second.
- Sinon, et sur Android, la page garde sa propre barre, en verre imité.
- Le reste de l’écran est la page web, donc en verre imité partout.

## Pièges

- Dans `backdrop-filter`, le flou doit venir avant la lentille. Dans l’ordre inverse, Chrome et Edge n’appliquent plus le flou, et le texte du dessous se mélange aux commandes.
- Le verre au-dessus de la 3D coûte du calcul à chaque image. Mesuré sur l’ordinateur de développement : 16,7 ms par image avec et sans, donc aucune perte. **À mesurer sur un vrai téléphone.**
- Un texte gris clair sur du verre devient vite illisible. Utiliser `--texte` ou `--texte-2`, jamais plus pâle.
- `opacity` sous 1 sur un parent de `GlassView` casse l’effet, d’après la documentation d’Expo.

## Sources

- Apple, [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- Apple, [Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass)
- Apple, [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Expo, [GlassEffect](https://docs.expo.dev/versions/latest/sdk/glass-effect/)

Lues le 23 décembre 2026.

## Liens

- [[Design]] · [[Application mobile]] · [[Réglages]] · [[Visionneuse 3D]]
- Retour : [[Technique]]
