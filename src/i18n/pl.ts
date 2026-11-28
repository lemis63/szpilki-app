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
  'viewer.section': 'Dział',
  'viewer.hint': 'Obracaj model palcem, stuknij kość, aby zobaczyć nazwę.',
  'viewer.loading': 'Ładowanie modelu… {percent}%',
  'viewer.tapToSelect': 'Stuknij kość na modelu',
  'viewer.side.L': 'strona lewa',
  'viewer.side.R': 'strona prawa',
  'viewer.fallbackEn': 'brak nazwy angielskiej — pokazano łacińską',
  'viewer.contextLost': 'Przeglądarka zwolniła grafikę 3D (np. po powrocie z tła).',
  'viewer.reload': 'Wczytaj ponownie',
  'viewer.noWebgl': 'To urządzenie lub przeglądarka nie obsługuje grafiki 3D (WebGL).',
  'viewer.noModel': 'Brak modelu 3D dla tego działu.',
  'viewer.resetView': 'Wyśrodkuj widok',

  'exam.setup.title': 'Nowy egzamin',
  'exam.setup.count': 'Liczba szpilek',
  'exam.setup.countAll': 'Wszystkie ({count})',
  'exam.setup.langs': 'Język odpowiedzi',
  'exam.setup.timer': 'Czas na szpilkę',
  'exam.setup.noLimit': 'Bez limitu',
  'exam.setup.seconds': '{seconds} s',
  'exam.setup.threshold': 'Próg zaliczenia: {pct}%',
  'exam.setup.start': 'Rozpocznij egzamin',
  'exam.setup.noPins': 'W tym dziale nie ma jeszcze szpilek.',
  'exam.progress': 'Szpilka {current} z {total}',
  'exam.question': 'Co wskazuje szpilka?',
  'exam.reveal': 'Pokaż odpowiedź',
  'exam.known': 'Znam',
  'exam.unknown': 'Nie znam',
  'exam.timeUp': 'Koniec czasu',
  'exam.quit': 'Zakończ',
  'exam.quitConfirm': 'Przerwać egzamin? Wynik nie zostanie zapisany.',
  'exam.backToPin': 'Wróć do ujęcia',
  'exam.secondsLeft': 'Pozostało {seconds} s',
  'exam.summary.title': 'Wynik egzaminu',
  'exam.summary.passed': 'Zaliczony',
  'exam.summary.failed': 'Niezaliczony',
  'exam.summary.score': '{known} z {total} szpilek',
  'exam.summary.threshold': 'Próg zaliczenia: {pct}%',
  'exam.summary.wrong': 'Do powtórki',
  'exam.summary.allKnown': 'Wszystkie szpilki oznaczone jako „Znam”.',
  'exam.summary.timedOut': 'czas minął',
  'exam.summary.retryWrong': 'Powtórz tylko błędne',
  'exam.summary.newExam': 'Nowy egzamin',
  'exam.summary.home': 'Wróć na start',

  'exam.resume.title': 'Niedokończony egzamin',
  'exam.resume.text': 'Szpilka {current} z {total} · rozpoczęty {date}',
  'exam.resume.continue': 'Wznów',
  'exam.resume.discard': 'Porzuć',
  'exam.saveFailed': 'Nie udało się zapisać wyniku na tym urządzeniu.',
  'exam.loadingResult': 'Wczytywanie wyniku…',
  'exam.resultNotFound': 'Nie znaleziono tego wyniku na tym urządzeniu.',
  'home.lastExam': 'Ostatni egzamin: {pct}% · {status} · {date}',

  'drill.title': 'Trening',
  'drill.stats': '{known} znam · {unknown} nie znam',
  'drill.mastered': 'Opanowane: {mastered} z {total}',
  'drill.finish': 'Zakończ',
  'drill.noPins': 'W tym dziale nie ma jeszcze szpilek.',
  'drill.saveFailed': 'Nie udało się zapisać postępu na tym urządzeniu — trening działa dalej bez zapisu.',

  'names.edit': 'Edytuj nazwę',
  'names.dialog.title': 'Nazwa pod Twoją uczelnię',
  'names.dialog.hint':
    'Zmieniona nazwa będzie widoczna wszędzie w aplikacji. Zapisuje się tylko na tym urządzeniu.',
  'names.dialog.default': 'Domyślnie: {name}',
  'names.dialog.restore': 'Przywróć domyślną',
  'names.dialog.save': 'Zapisz',
  'names.dialog.cancel': 'Anuluj',
  'names.dialog.saveFailed': 'Nie udało się zapisać nazwy na tym urządzeniu.',
  'names.custom': 'własna',
  'feedback.report': 'Zgłoś błąd',

  'answerLang.pl': 'PL',
  'answerLang.la': 'LA',
  'answerLang.en': 'EN',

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
