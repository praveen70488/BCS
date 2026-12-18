/**
 * v0.10: look preferences kept on this phone only: the theme (follow the phone, dark or light) and whether
 * the buddy bot shows. They are read before the first screen is drawn, so the app never flashes the wrong theme.
 * Stored in localStorage; where a page blocks it (some embedded previews), they last until the page reloads.
 */
import { useSyncExternalStore } from 'react';

export type ThemePref = 'system' | 'dark' | 'light';
export interface Look { theme: ThemePref; buddy: boolean }

const KEY = 'bcs.look';
let mem: Look = { theme: 'system', buddy: true };
try {
  const raw = localStorage.getItem(KEY);
  if (raw) mem = { ...mem, ...JSON.parse(raw) };
} catch { /* storage blocked: keep the defaults */ }

const subs = new Set<() => void>();
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;

/** The theme actually shown now. */
export function shownTheme(l: Look = mem): 'dark' | 'light' {
  return l.theme === 'system' ? (mq?.matches ? 'light' : 'dark') : l.theme;
}

function apply() {
  // data-bcs-theme, not data-theme: some hosts set data-theme on the page themselves
  document.documentElement.setAttribute('data-bcs-theme', shownTheme());
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', shownTheme() === 'light' ? '#eef5f1' : '#05080a');
}

export function getLook(): Look { return mem; }
export function setLook(p: Partial<Look>) {
  mem = { ...mem, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* storage blocked */ }
  apply();
  subs.forEach((f) => f());
}
export function useLook(): Look {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getLook, getLook);
}

if (typeof document !== 'undefined') {
  apply();
  mq?.addEventListener?.('change', () => { if (mem.theme === 'system') { apply(); subs.forEach((f) => f()); } });
}
