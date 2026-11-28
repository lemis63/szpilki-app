/**
 * Odczyt tokenu CSS w runtime — dla kodu, który nie stylizuje się klasami (np. three.js).
 * Kolory 3D zawsze przez ten helper, nigdy jako stałe w kodzie (zob. CLAUDE.md).
 */
export function readToken(name: `--${string}`, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(name).trim();
}
