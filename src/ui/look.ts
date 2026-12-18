/**
 * v0.10: look preferences kept on this phone only: the theme (follow the phone, dark or light) and whether
 * the buddy bot shows. They are read before the first screen is drawn, so the app never flashes the wrong theme.
 * Stored in localStorage; where a page blocks it (some embedded previews), they last until the page reloads.
 */
import { useSyncExternalStore } from 'react';

// v0.10: export type ThemePref = 'system' | 'dark' | 'light';
/**
 * v0.11: themes are a list, so a new one is one entry here plus one CSS block of colours
 * (:root[data-bcs-theme=<id>] { --bg: …; --accent: … } in theme.css). `mode` says whether it is a dark or a
 * light theme, so shared light/dark rules (data-bcs-mode) apply to it without extra CSS.
 */
export interface ThemeDef { id: string; label: string; mode: 'dark' | 'light'; bar: string }
export const THEMES: ThemeDef[] = [
  { id: 'dark', label: 'Dark', mode: 'dark', bar: '#05080a' },
  { id: 'light', label: 'Light', mode: 'light', bar: '#eef5f1' }
];
export type ThemePref = 'system' | string;
// v0.10: export interface Look { theme: ThemePref; buddy: boolean }
/** v0.11: voice = Bit reads his messages out loud; fun = quotes, emoji and flower touches */
export interface Look { theme: ThemePref; buddy: boolean; voice: boolean; fun: boolean }

const KEY = 'bcs.look';
// v0.10: let mem: Look = { theme: 'system', buddy: true };
let mem: Look = { theme: 'system', buddy: true, voice: true, fun: true };
try {
  const raw = localStorage.getItem(KEY);
  if (raw) mem = { ...mem, ...JSON.parse(raw) };
} catch { /* storage blocked: keep the defaults */ }

const subs = new Set<() => void>();
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;

/** The theme actually shown now. */
// v0.10: export function shownTheme(l: Look = mem): 'dark' | 'light' {
// v0.10:   return l.theme === 'system' ? (mq?.matches ? 'light' : 'dark') : l.theme;
// v0.10: }
export function shownTheme(l: Look = mem): string {
  if (l.theme === 'system' || !THEMES.some((t) => t.id === l.theme)) return mq?.matches ? 'light' : 'dark';
  return l.theme;
}
export function themeDef(id = shownTheme()): ThemeDef { return THEMES.find((t) => t.id === id) ?? THEMES[0]; }

function apply() {
  // data-bcs-theme, not data-theme: some hosts set data-theme on the page themselves
  document.documentElement.setAttribute('data-bcs-theme', shownTheme());
  // v0.11: dark or light family of the theme shown, for rules shared by every light (or dark) theme
  document.documentElement.setAttribute('data-bcs-mode', themeDef().mode);
  const meta = document.querySelector('meta[name="theme-color"]');
  // v0.10: meta?.setAttribute('content', shownTheme() === 'light' ? '#eef5f1' : '#05080a');
  meta?.setAttribute('content', themeDef().bar);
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
