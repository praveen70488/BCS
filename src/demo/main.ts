/**
 * v0.9 preview entry. The in-memory database is installed before anything else loads, sample data is added, and
 * then the normal app starts. Used only by `npm run build:demo`.
 */
import 'fake-indexeddb/auto';
import { installDemoUi, toast } from './ui';
import { seedDemo } from './seed';

installDemoUi();
seedDemo()
  .catch((e) => toast('Sample data could not be loaded: ' + String((e as Error)?.message ?? e), 8000))
  .finally(() => { void import('../main'); });
