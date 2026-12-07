/**
 * Anonimowa analityka zdarzeń (TelemetryDeck: bez ciasteczek, identyfikator instalacji jest losowy i hashowany
 * po stronie klienta — zgodne z „Data Not Linked to You” w App Store).
 *
 * - Brak `VITE_TELEMETRYDECK_APP_ID` → wszystko jest no-op (w dev zdarzenia trafiają tylko do konsoli).
 * - SDK ładowane leniwie przy pierwszym zdarzeniu — nie obciąża startu aplikacji.
 * - Użytkownik może wyłączyć analitykę w Ustawieniach (`setAnalyticsEnabled`).
 * - W parametrach NIGDY nie wysyłamy treści wpisanych przez użytkownika (nazw własnych itp.) ani danych o postępach
 *   poza zagregowanym wynikiem egzaminu.
 */
import { useSyncExternalStore } from 'react';

export type AnalyticsMode = 'exam' | 'drill' | 'atlas';

/** Wszystkie zdarzenia i ich parametry — jedyne dozwolone (literówka w nazwie = błąd kompilacji). */
export interface AnalyticsEvents {
  section_opened: { sectionId: string; mode: AnalyticsMode };
  exam_completed: { sectionId: string; score: number; passed: boolean; pinCount: number };
  drill_pin_rated: { known: boolean };
  name_edited: { lang: string; action: 'set' | 'reset' };
  pack_shared: { entryCount: number; method: 'share' | 'download' };
  pack_imported: { entryCount: number };
  backup_exported: Record<string, never>;
  backup_restored: Record<string, never>;
}
export type AnalyticsEvent = keyof AnalyticsEvents;

const APP_ID: string | undefined = import.meta.env.VITE_TELEMETRYDECK_APP_ID || undefined;
const ENABLED_KEY = 'szpilki.analytics';
const USER_KEY = 'szpilki.anonId';

const listeners = new Set<() => void>();

function readEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) !== 'off';
  } catch {
    return true;
  }
}

let enabled = typeof window === 'undefined' ? false : readEnabled();

/** Czy analityka jest skonfigurowana (klucz w .env). Bez klucza przełącznik w Ustawieniach jest zbędny. */
export const analyticsConfigured = Boolean(APP_ID);

export function setAnalyticsEnabled(on: boolean): void {
  enabled = on;
  try {
    localStorage.setItem(ENABLED_KEY, on ? 'on' : 'off');
  } catch {
    // brak trwałości wyboru nie jest krytyczny
  }
  for (const l of listeners) l();
}

export function useAnalyticsEnabled(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => enabled,
    () => false,
  );
}

/** Losowy identyfikator instalacji (nie konto, nie urządzenie) — SDK i tak hashuje go przed wysłaniem. */
function anonymousId(): string {
  try {
    const existing = localStorage.getItem(USER_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(USER_KEY, id);
    return id;
  } catch {
    return 'anonymous';
  }
}

/** Web albo natywna powłoka Capacitora (iOS) — bez importu Capacitora (jeszcze go nie ma w projekcie). */
function platform(): string {
  const cap = (globalThis as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  return cap?.getPlatform?.() ?? 'web';
}

type Client = { signal(type: string, payload?: Record<string, unknown>): Promise<unknown> };
let client: Promise<Client | null> | null = null;

function getClient(): Promise<Client | null> {
  if (!APP_ID) return Promise.resolve(null);
  client ??= import('@telemetrydeck/sdk')
    .then(({ default: TelemetryDeck }) => {
      const td = new TelemetryDeck({
        appID: APP_ID,
        clientUser: anonymousId(),
        testMode: import.meta.env.DEV,
      });
      return td as Client;
    })
    .catch(() => null);
  return client;
}

/** Zdarzenia już wysłane w tej sesji, które mają iść tylko raz (np. ten sam egzamin po odświeżeniu efektu). */
const once = new Set<string>();

/**
 * Wysyła zdarzenie. Nigdy nie rzuca i nie blokuje UI. `onceKey` — zdarzenie z tym kluczem idzie najwyżej raz.
 */
export function track<E extends AnalyticsEvent>(
  event: E,
  params: AnalyticsEvents[E],
  onceKey?: string,
): void {
  if (onceKey) {
    const key = `${event}:${onceKey}`;
    if (once.has(key)) return;
    once.add(key);
  }
  if (!enabled) return;
  if (!APP_ID) {
    if (import.meta.env.DEV) console.debug('[analytics]', event, params);
    return;
  }
  const payload: Record<string, unknown> = {
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    appVersion: __APP_VERSION__,
    platform: platform(),
  };
  void getClient()
    .then((c) => c?.signal(event, payload))
    .catch(() => {});
}
