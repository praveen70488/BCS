import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './ui/styles.css';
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
