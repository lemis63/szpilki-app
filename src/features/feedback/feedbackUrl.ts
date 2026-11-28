/**
 * Link do zewnętrznego formularza zgłoszeń (Tally / Google Forms) z VITE_FEEDBACK_URL.
 * W parametrach WYŁĄCZNIE dane techniczne (zob. CLAUDE.md → Prywatność): pinId, structureId, appVersion, uiLang.
 * Nigdy postępy ani nazwy własne.
 */
export interface FeedbackParams {
  pinId?: string | undefined;
  structureId?: string | undefined;
  appVersion: string;
  uiLang: string;
}

export function buildFeedbackUrl(base: string | undefined, params: FeedbackParams): string | null {
  if (!base?.trim()) return null;
  let url: URL;
  try {
    url = new URL(base.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value);
  return url.toString();
}
