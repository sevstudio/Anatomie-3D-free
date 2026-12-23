import '@fontsource-variable/atkinson-hyperlegible-next';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';

createRoot(document.getElementById('racine')!).render(<App />);
// Ajoutée à l'écran d'accueil : on demande au système de ne pas effacer les données quand la place manque.
if (matchMedia('(display-mode: standalone)').matches) void navigator.storage?.persist?.().catch(() => { /* simple demande */ });
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* l'application marche aussi sans mode hors ligne */ });
