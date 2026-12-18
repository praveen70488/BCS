/**
 * v0.9 fix preview entry. Everything is in one file so the preview needs no other files to load.
 * The in-memory database is installed first, sample data is added, then the app is drawn.
 * Used only by `npm run build:demo`.
 */
import 'fake-indexeddb/auto';
import { installDemoUi, toast, catchStartErrors, showStartError } from './ui';
import { seedDemo } from './seed';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
import '../ui/styles.css';
import '../ui/theme.css';
// v0.11: new app structure
import '../ui/shell.css';
// v0.12: the clean Light and Dark themes
import '../ui/plain.css';
import '../ui/look';
import { ensureSetup } from '../services/settings';
import { resumeQueue } from '../services/scanQueue';
import { runTranscribe } from '../services/transcribeQueue';

catchStartErrors();
installDemoUi();
const root = document.getElementById('root')!;
// v0.9 fix: root.innerHTML = '<p style="padding:24px;font:15px system-ui,sans-serif;color:#6b7280">Loading sample data…</p>';
root.innerHTML = '<p style="padding:24px;font:14px ui-monospace,monospace;color:#00ff9c">&gt; loading sample data_</p>';

// v0.9: seedDemo().catch(toast).finally(() => { void import('../main'); });
// v0.9 fix: no second file to load, and the app starts after 8 seconds even if the sample data is still being added
const wait = (ms: number) => new Promise<'late'>((r) => setTimeout(() => r('late'), ms));
Promise.race([seedDemo().then(() => 'ok' as const), wait(8000)])
  .then((r) => { if (r === 'late') toast('Some sample data is still loading', 4000); })
  .catch((e) => toast('Sample data could not be loaded: ' + String((e as Error)?.message ?? e), 8000))
  .finally(() => {
    try {
      ensureSetup().then(() => { void resumeQueue(); void runTranscribe(); }).catch((e) => showStartError(String(e)));
      createRoot(root).render(<StrictMode><App /></StrictMode>);
    } catch (e) {
      showStartError(String((e as Error)?.stack ?? e));
    }
  });
