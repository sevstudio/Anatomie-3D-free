import '@fontsource-variable/atkinson-hyperlegible-next';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';

createRoot(document.getElementById('racine')!).render(<App />);
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* l'application marche aussi sans mode hors ligne */ });
