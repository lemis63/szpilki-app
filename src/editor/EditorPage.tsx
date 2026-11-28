/**
 * Ukryty edytor szpilek — TYLKO DEV (zob. CLAUDE.md, sekcja „Ukryty /editor”).
 * Teksty edytora mogą być po polsku bez i18n (narzędzie autora, nie trafia na produkcję).
 * Znacznik poniżej służy `npm run check:no-editor` do wykrycia wycieku do bundla.
 */
export const EDITOR_BUILD_MARKER = '__SZPILKI_EDITOR__';

export function EditorPage() {
  return (
    <div
      data-marker={EDITOR_BUILD_MARKER}
      className="flex min-h-dvh flex-col gap-4 bg-viewport-bg p-6 text-viewport-text"
    >
      <h1 className="text-2xl font-semibold">Edytor szpilek (dev)</h1>
      <p className="text-sm">Placeholder — stawianie szpilek 3D/2D powstanie w M2.</p>
    </div>
  );
}
