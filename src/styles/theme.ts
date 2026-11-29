/**
 * Motyw interfejsu: „oled” (domyślny, Ciemny OLED Mono) albo „light” (Jasny).
 * Motyw = atrybut data-theme na <html>, który nadpisuje tokeny semantyczne (tokens.css).
 * Wybór zapamiętany w localStorage; ustawiany przed pierwszym renderem (bez mignięcia).
 */
import { useSyncExternalStore } from 'react';

export type Theme = 'oled' | 'light';
export const THEMES: readonly Theme[] = ['oled', 'light'];

const STORAGE_KEY = 'szpilki.theme';
/** Kolor paska przeglądarki / statusu iOS — taki jak tło motywu (--color-bg). */
const THEME_COLOR: Record<Theme, string> = { oled: '#000000', light: '#f4f4f5' };

const listeners = new Set<() => void>();

function stored(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'oled';
  } catch {
    return 'oled';
  }
}

let current: Theme = typeof window === 'undefined' ? 'oled' : stored();

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'oled') delete root.dataset.theme;
  else root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}

/** Wołane raz w main.tsx przed renderem. */
export function applyStoredTheme(): void {
  apply(current);
}

export function setTheme(theme: Theme): void {
  current = theme;
  apply(theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // brak trwałości motywu nie jest krytyczny
  }
  for (const l of listeners) l();
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => 'oled',
  );
}
