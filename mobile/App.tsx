import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Sharing from 'expo-sharing';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Platform, StyleSheet, useColorScheme, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Anatomie, { type Commandes } from './src/Anatomie';
import { Barre } from './src/Barre';

const CLE = 'anatomie-3d';
/** Vrai verre sur iOS 26 et plus. Ailleurs, la page garde sa propre barre, en verre CSS. */
const VERRE = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

async function partager(nom: string, type: string, base64: string) {
  const f = new File(Paths.cache, nom.replace(/[^\w.-]+/g, '-'));
  f.create({ overwrite: true }); f.write(base64, { encoding: 'base64' });
  await Sharing.shareAsync(f.uri, { mimeType: type });
}

function Ecran() {
  const web = useRef<Commandes>(null), bords = useSafeAreaInsets(), { width } = useWindowDimensions(), systeme = useColorScheme();
  const [route, setRoute] = useState(''), [theme, setTheme] = useState('auto'), [plein, setPlein] = useState(false), [pret, setPret] = useState(false);
  const sombre = theme === 'auto' ? systeme === 'dark' : theme === 'sombre', page = route.replace(/^#?\/?/, '').split(/[/?]/)[0];
  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => { if (!page) return false; web.current?.retour?.(); return true; });
    return () => b.remove();
  }, [page]);
  const fond = { backgroundColor: sombre ? '#0d1012' : '#f1f3f5' };
  // Un changement d'onglet ou de thème ne doit pas toucher à la vue web : Expo rechargerait la page, l'adresse courante n'étant plus celle de départ.
  const page3D = useMemo(() => (
    <Anatomie ref={web} haut={bords.top} bas={bords.bottom} barreNative={VERRE}
      lire={() => AsyncStorage.getItem(CLE)} enregistrer={async (json) => { await AsyncStorage.setItem(CLE, json); }} partager={partager} ouvrir={async (a) => { await Linking.openURL(a); }}
      changerPage={async (r) => setRoute(r)} changerTheme={async (t) => setTheme(t)} changerPlein={async (p) => setPlein(p)} pret={async () => setPret(true)}
      dom={DOM} />
  ), [bords.top, bords.bottom]);
  return (
    <View style={[styles.plein, fond]}>
      <StatusBar style={sombre ? 'light' : 'dark'} />
      {page3D}
      {!pret && <View style={[styles.attente, fond]} accessibilityRole="progressbar"><ActivityIndicator size="large" color={sombre ? '#63d2be' : '#08695c'} /><Text style={{ color: sombre ? '#f1f5f5' : '#141a1c', fontSize: 16 }}>Ouverture d’Anatomie 3D…</Text></View>}
      {VERRE && pret && !plein && <Barre page={page} sombre={sombre} large={width > 760} haut={bords.top} bas={bords.bottom} aller={(id) => web.current?.aller?.(`#/${id}`)} chercher={() => web.current?.chercher?.()} />}
    </View>
  );
}
export default function App() { return <SafeAreaProvider><Ecran /></SafeAreaProvider>; }
const styles = StyleSheet.create({ plein: { flex: 1 }, attente: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 16 } });
// Chaque téléphone a sa vue web. iPhone : react-native-webview, car celle d'Expo rechargeait la page à chaque onglet (« Unable to find the 'DomWebView' view »).
// Android : celle d'Expo, car react-native-webview donne ses réglages à la page trop tard, et l'application installée restait sur l'écran d'attente.
const DOM = { useExpoDOMWebView: Platform.OS === 'android', scrollEnabled: false, bounces: false, contentInsetAdjustmentBehavior: 'never', style: styles.plein } as const;
