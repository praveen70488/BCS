import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './ui/styles.css';
// v0.10: the hacker theme (dark and light) on top of the base styles, applied before the first screen
import './ui/theme.css';
import './ui/look';
import { ensureSetup } from './services/settings';
import { requestPersistentStorage } from './db/schema';
import { resumeQueue } from './services/scanQueue';
import { runTranscribe } from './services/transcribeQueue';

registerSW({ immediate: true });
// v0.1: ensureSetup().then(() => requestPersistentStorage());
// v0.2: ensureSetup().then(() => { void requestPersistentStorage(); void resumeQueue(); });
ensureSetup().then(() => { void requestPersistentStorage(); void resumeQueue(); void runTranscribe(); });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
