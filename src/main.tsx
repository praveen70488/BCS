import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './ui/styles.css';
// v0.10: the hacker theme (dark and light) on top of the base styles, applied before the first screen
import './ui/theme.css';
// v0.11: new app structure
import './ui/shell.css';
// v0.12: the clean Light and Dark themes
import './ui/plain.css';
import './ui/look';
import { ensureSetup } from './services/settings';
// v0.10: import { requestPersistentStorage } from './db/schema';
import { requestPersistentStorage, db } from './db/schema';
import { inDemoMode } from './demo/mode';
import { resumeQueue } from './services/scanQueue';
import { runTranscribe } from './services/transcribeQueue';

registerSW({ immediate: true });
// v0.1: ensureSetup().then(() => requestPersistentStorage());
// v0.2: ensureSetup().then(() => { void requestPersistentStorage(); void resumeQueue(); });
// v0.10: ensureSetup().then(() => { void requestPersistentStorage(); void resumeQueue(); void runTranscribe(); });
// v0.11: in demo mode the separate sample database is filled once, the first time it opens
async function start() {
  if (inDemoMode() && !(await db.leads.count())) {
    const { seedDemo } = await import('./demo/seed');
    await seedDemo({ scans: false }).catch(() => undefined);
  }
  await ensureSetup();
  void requestPersistentStorage(); void resumeQueue(); void runTranscribe();
}
void start();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
