/**
 * Słownik PL — źródło prawdy dla kluczy UI.
 * Klucze płaskie, kropkowane, wg ekranu. Liczba mnoga: obiekt z formami Intl.PluralRules.
 * Nazwy anatomiczne NIE trafiają tutaj — idą przez resolveName().
 */
export const pl = {
  'app.name': 'Szpilki',
  'app.tagline': 'Sprawdź się z anatomii jak na prawdziwych szpilkach.',

  'nav.home': 'Start',
  'nav.viewer': 'Podgląd',
  'nav.profile': 'Profil',
  'nav.settings': 'Ustawienia',
  'nav.main': 'Nawigacja główna',

  'home.section.title': 'Wybierz dział',
  'home.section.ulOsteo': 'Osteologia kończyny górnej',
  'home.startExam': 'Egzamin',
  'home.startDrill': 'Trening',
  'home.comingSoon': 'Wkrótce',
  'home.pinCount': {
    one: '{count} szpilka',
    few: '{count} szpilki',
    many: '{count} szpilek',
    other: '{count} szpilki',
  },

  'viewer.title': 'Podgląd 3D',
  'viewer.placeholder': 'Tu pojawi się model 3D kości kończyny górnej.',

  'profile.title': 'Profil',
  'profile.placeholder': 'Tu zobaczysz swoje postępy.',

  'settings.title': 'Ustawienia',
  'settings.uiLang': 'Język aplikacji',
  'settings.sources': 'Źródła i atrybucja',
  'settings.version': 'Wersja {version}',

  'sources.title': 'Źródła i atrybucja',
  'sources.intro':
    'Modele 3D i plansze pochodzą z otwartych źródeł. Zmodyfikowane modele udostępniamy na tej samej licencji.',

  'lang.pl': 'Polski',
  'lang.en': 'English',

  'notFound.title': 'Nie ma takiej strony',
  'notFound.back': 'Wróć na start',

  'error.title': 'Coś poszło nie tak',
  'error.reload': 'Odśwież',
} as const satisfies Record<string, string | PluralForms>;

export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type MessageKey = keyof typeof pl;
/** Każdy język musi mieć dokładnie te same klucze co PL (brak klucza = błąd kompilacji). */
export type Messages = { readonly [K in MessageKey]: (typeof pl)[K] extends string ? string : PluralForms };
