import { GlassContainer, GlassView } from 'expo-glass-effect';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const PAGES: { id: string; nom: string; icone: SFSymbol; tablette?: boolean }[] = [
  { id: '', nom: 'Accueil', icone: 'house' }, { id: 'atlas', nom: 'Atlas', icone: 'figure.stand' }, { id: 'coupes', nom: 'Coupes', icone: 'square.3.layers.3d', tablette: true }, { id: 'animations', nom: 'Animations', icone: 'play', tablette: true },
  { id: 'cours', nom: 'Cours', icone: 'book' }, { id: 'quiz', nom: 'Quiz', icone: 'questionmark.circle' }, { id: 'espace', nom: 'Espace', icone: 'person' },
];
interface Props { page: string; sombre: boolean; large: boolean; haut: number; bas: number; aller: (id: string) => void; chercher: () => void }

/** Navigation en Liquid Glass d'iOS 26 : barre en bas sur iPhone, colonne à gauche sur iPad. */
export function Barre({ page, sombre, large, haut, bas, aller, chercher }: Props) {
  const encre = sombre ? '#f1f5f5' : '#141a1c', accent = sombre ? '#63d2be' : '#08695c', selection = sombre ? 'rgba(99,210,190,.22)' : 'rgba(8,105,92,.15)';
  return (
    <GlassContainer spacing={8} style={large ? [s.colonne, { top: haut + 12 }] : [s.barre, { bottom: bas + 10 }]}>
      <GlassView isInteractive colorScheme={sombre ? 'dark' : 'light'} style={large ? s.pagesColonne : s.pagesBarre}>
        <View accessibilityRole="tablist" style={large ? s.listeColonne : s.listeBarre}>
          {PAGES.filter((p) => large || !p.tablette).map((p) => {
            const actif = p.id === page, teinte = actif ? accent : encre;
            return (
              <Pressable key={p.id} accessibilityRole="tab" accessibilityLabel={p.nom} accessibilityState={{ selected: actif }} onPress={() => aller(p.id)} style={[s.onglet, large ? s.ongletColonne : s.ongletBarre, actif && { backgroundColor: selection }]}>
                <SymbolView name={p.icone} size={22} tintColor={teinte} />
                <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[s.nom, { color: teinte, fontWeight: actif ? '700' : '500' }]}>{p.nom}</Text>
              </Pressable>
            );
          })}
        </View>
      </GlassView>
      <GlassView isInteractive colorScheme={sombre ? 'dark' : 'light'} style={large ? s.chercherColonne : s.chercherBarre}>
        <Pressable accessibilityRole="button" accessibilityLabel="Chercher" onPress={chercher} style={s.plein}><SymbolView name="magnifyingglass" size={23} tintColor={encre} /></Pressable>
      </GlassView>
    </GlassContainer>
  );
}
const s = StyleSheet.create({
  barre: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', gap: 8 }, colonne: { position: 'absolute', left: 12, width: 84, gap: 10 },
  pagesBarre: { flex: 1, height: 62, borderRadius: 31 }, pagesColonne: { borderRadius: 26 },
  listeBarre: { flex: 1, flexDirection: 'row', padding: 4 }, listeColonne: { padding: 6, gap: 2 },
  onglet: { alignItems: 'center', justifyContent: 'center', gap: 2 }, ongletBarre: { flex: 1, borderRadius: 27 }, ongletColonne: { height: 58, borderRadius: 20 },
  nom: { fontSize: 11 }, chercherBarre: { width: 62, height: 62, borderRadius: 31 }, chercherColonne: { height: 62, borderRadius: 26 },
  plein: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
