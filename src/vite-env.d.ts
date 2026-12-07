/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** Adres zewnętrznego formularza „Zgłoś błąd” (Tally / Google Forms). Opcjonalny. */
  readonly VITE_FEEDBACK_URL?: string;
  /** TelemetryDeck App ID (anonimowa analityka zdarzeń). Brak = analityka wyłączona (no-op). */
  readonly VITE_TELEMETRYDECK_APP_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
