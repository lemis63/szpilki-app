# Architektura szpilki-app — decyzje zamknięte

Stan na 2026-11-28. Zmiana którejkolwiek decyzji = nowy wpis w sekcji „Dziennik decyzji” na dole.

## Decyzje

| Obszar | Decyzja | Odrzucone alternatywy |
|---|---|---|
| Stack | Vite + React + TS + R3F + Capacitor (iOS) | Babylon.js; Expo/React Native; natywny Swift (zostaje jako awaryjna droga, ułatwiona przez czysty `src/core`) |
| 3D kompresja | Draco (gltf-transform), dekoder lokalnie w `public/draco/` | Meshopt (szybszy dekod — do ponownej oceny, jeśli parsowanie na iPhonie będzie wolne; pipeline obsługuje oba) |
| Storage | Dexie (IndexedDB) za interfejsem repozytorium; backup = eksport JSON | localStorage; SQLite (możliwy adapter na iOS, jeśli zajdzie potrzeba) |
| Powtórki | Pudełka Leitnera 0–4 + losowanie ważone + surowy `ReviewLog` | FSRS (możliwy później — przeliczenie z logu) |
| i18n UI | Własny lekki, typowany (PL + EN) | i18next |
| Design | Tokeny CSS (prymitywy → semantyczne), motyw przez `data-theme` | — |
| Hosting | Vercel + Vercel Analytics | — |
| Feedback | Zewnętrzny formularz (Tally/Google Forms) z `pinId` w URL | własny backend |
| iOS build | Capacitor + Xcode na Macu (bez cloud buildów) | Codemagic |
| Pierwszy dział | Osteologia kończyny górnej, bez warstw | — |

## Schemat danych

> **Źródło prawdy to `src/core/content/schemas.ts` (Zod).** Poniżej skrót do czytania. Przy rozbieżności wygrywa kod.

```ts
type StructureId = string;          // własny stały slug, np. "humerus.tuberculum-majus"
type PinId = string;                // np. "p3d.ul-osteo.0001"
type AnswerLang = 'pl' | 'la' | 'en';
type UiLang = 'pl' | 'en';
type Side = 'L' | 'R';

interface StructureNames { pl: string; la: string; en?: string }

interface Structure {
  id: StructureId;
  names: StructureNames;
  synonyms?: Partial<Record<AnswerLang, string[]>>; // pod przyszły fuzzy matching
  sectionIds: string[];
  partOf?: StructureId;                             // hierarchia: cecha → kość (NIE grupa)
  paired?: boolean;                                 // czy ma stronę L/P
  refs?: { fma?: string; ta2?: string };            // BodyParts3D (FMA) / Z-Anatomy (TA2)
  deprecated?: { replacedBy: StructureId };
}

interface Section {
  id: string;                                       // "ul-osteo"
  names: { pl: string; en: string };                // nazwa działu = tekst UI
  modelIds: string[]; plateIds: string[]; order: number;
}

interface Model3D {
  id: string; src: string; contentHash: string;
  meshes: Record<string, { structureId: StructureId; side?: Side }>; // "humerus_R" → kość
  sourceIds: string[];                              // → content/sources.json
  approximate?: boolean;                            // uproszczony / testowy
}

interface Plate2D { id: string; src: string; width: number; height: number; sectionIds: string[]; sourceIds: string[] }

interface PinBase {
  id: PinId; structureId: StructureId; sectionId: string;
  side?: Side;                                      // opcjonalnie dopisywane do odpowiedzi
  createdAt: string;
}
interface Pin3D extends PinBase {
  kind: '3d'; modelId: string;
  anchor: { mesh: string; point: [number, number, number]; normal: [number, number, number] }; // przestrzeń modelu
  camera: { position: [number, number, number]; target: [number, number, number]; fov: number };
  hiddenMeshes?: string[];                          // na później (warstwy/odsłanianie)
}
interface Pin2D extends PinBase {
  kind: '2d'; plateId: string;
  point: { x: number; y: number };                  // 0–1
  zoom?: { x: number; y: number; w: number; h: number };
}
type Pin = Pin3D | Pin2D;

interface Source { id: string; title: string; author?: string; license: string; url: string; modified: boolean; derivativeUrl?: string }

// ── stan użytkownika (Dexie) ──
interface PinProgress { pinId: PinId; box: 0|1|2|3|4; seen: number; known: number; unknown: number; lastSeenAt?: number; lastResult?: 'known'|'unknown' }
interface ReviewLog { id: string; pinId: PinId; structureId: StructureId; result: 'known'|'unknown'|'timeout'; mode: 'exam'|'drill'; sessionId: string; at: number; msToReveal?: number }
interface ExamSession {
  id: string; startedAt: number; finishedAt?: number;
  config: { sectionIds: string[]; source: '3d'|'2d'|'mixed'; count: number; answerLangs: AnswerLang[]; secondsPerPin: number|null; passThresholdPct: number };
  pinIds: PinId[]; results: Record<PinId, 'known'|'unknown'|'timeout'>; scorePct?: number; passed?: boolean;
}
interface NameOverride { structureId: StructureId; lang: AnswerLang; value: string; updatedAt: number }
interface Settings { uiLang: UiLang; answerLangs: AnswerLang[]; passThresholdPct: number /* 60 */; activePackId: string|null; theme: string }

// ── pliki wymiany ──
interface NamePack {
  format: 'szpilki.namepack'; schemaVersion: 1;
  id: string; title: string; university?: string; author?: string;
  contentVersion: string; createdAt: string;
  names: Record<StructureId, Partial<StructureNames>>;
}
interface Backup {
  format: 'szpilki.backup'; schemaVersion: 1; exportedAt: string; appVersion: string;
  settings: Settings; overrides: NameOverride[]; progress: PinProgress[]; reviews: ReviewLog[]; exams: ExamSession[];
}
```

Reguły: `resolveName` = override → paczka → kanoniczna; brak `en` → fallback `la`.
„Opanowana” szpilka = `box ≥ 3`. Wynik egzaminu: `timeout` liczy się jak „Nie znam”.

## Kamienie milowe

| # | Etap |
|---|---|
| M1 | Szkielet + Vercel + tokeny + i18n + pipeline modelu + viewer 3D z pickingiem (szczegóły: `plan-M1.md`) |
| M2 ✅ | `/editor` 3D (klik → punkt, ujęcie kamery, zapis do repo, „Testuj jak student”) — `docs/edytor.md` |
| M3 | Treść działu: struktury PL/LA(/EN) z migracji słowników + 40–80 szpilek; `content:check` |
| M4 ✅ | Silnik sesji (`src/core`) + ekran szpilki: animacja kamery, timer, odpowiedź, samoocena — `src/core/session.ts`, `src/features/exam/` |
| M5 ✅ | Podsumowanie, próg zaliczenia, „Powtórz błędne”, zapis w Dexie — `src/core/progress.ts`, `src/storage/` |
| M6 ✅ | Nazwy własne: overrides, `resolveName`, szybka edycja; „Zgłoś błąd” — `src/features/names/`, `src/features/feedback/` |
| 🧪 | Test z 3–5 studentami (Egzamin 3D) |
| M7 ✅ | Trening (Leitner) — `src/core/drill.ts`, `src/features/drill/` |
| M8 ⏸ | Plansze 2D (Sobotta 1909), editor 2D, tryb mieszany — **odłożone** (decyzja 2026-11-28: najpierw kolejne działy 3D) |
| M9 | Profil, Ustawienia, eksport/import paczek i backupu, reset |
| M10 | PWA offline, testy wydajności na starszym iPhonie, ekran Źródła/Atrybucja dopracowany |
| M11 | Capacitor iOS → TestFlight |

## Dziennik decyzji

- 2026-11-28 — Dział **spine-osteo** (kręgosłup): 83 struktury, model 25 kości (241 KB), 25 szpilek „cała kość”. Kości nieparzyste: mesh bez przyrostka strony (`meshNameFor`), generator rozpoznaje jeden plik przy linii pośrodkowej. Cechy ogólne kręgów bez `partOf` (opcja `generic` migracji) — edytor pokazuje cechy ogólne działu przy każdej kości. Brak kości guzicznej w BodyParts3D. Wybór działu w Podglądzie jako `select` (3+ działy).
- 2026-11-29 — Dział **thorax-osteo** (klatka piersiowa): 43 struktury, model 34 meshy (329 KB): prawe żebra I–XII, chrząstki I–VII, mostek z 3 części + kręgi Th1–Th12 jako oparcie (struktury innego działu — „Szkice: całe kości” je pomijają). 22 szpilki „cała kość”. Migracja: `unpaired` (wyjątki od `paired` w dziale) i `borrowFrom` (struktury z innych rozdziałów starego projektu). Szkice dla kości łukowatych: zapas przez punkt na kości (`ViewerApi.getMeshSurfacePoint`). Ujęcia „z kontekstem" dla szpilek „cała kość" (`contextViewCandidates`, `contextDistanceFor` w `src/core/camera.ts`, przycisk w `/editor`): kamera w skali całego modelu, żeby rozpoznać kość po sąsiadach.
- 2026-11-29 — **Redesign UI** wg makiet autora: domyślny motyw Ciemny OLED Mono + Jasny w Ustawieniach (tokeny, `src/styles/theme.ts`); karty i przyciski perłowe / mrożone jako utility nad tokenami; bez górnego paska — dolny pasek 3 ikon (Start, Atlas, Profil, `lucide-react`); Ustawienia pod kołem zębatym na Profilu. Atlas i ekran szpilki: viewport na cały ekran, pigułki nad sceną. Edycja nazw tylko w Ustawieniach → Edytuj nazwy struktur (wyszukiwarka PL/LA/EN, `matchesSearch`); z Atlasu, Egzaminu i podsumowania usunięta. Profil z prawdziwych danych (`src/core/stats.ts`: opanowane, średnia egzaminów, trudne struktury) i „Powtórz trudne” = Trening `?mode=hard`. Z makiet pominięte do M9: wybór uczelni (paczki nazw), Eksport/Import JSON.
- 2026-11-29 — Dział **skull-osteo** (czaszka): słownik 15 kości od zera (brak rozdziału w starym projekcie), model 23 meshy (kości parzyste z obu stron — opcje `left` / `file` w `bp3d/tables.ts`), 15 szpilek. Edytor: `isPointVisible(…, clearance)` — wolne „okno” wokół szpilki (`clearanceFor` w `core/camera.ts`), szkice „cała kość” biorą tylko punkty dobrze widoczne i w ostateczności próbki z całej powierzchni kości (`getMeshSamplePoints`); jedna szpilka „cała kość” na strukturę. Ujęcia z kontekstem przesuwają cel najwyżej o 0,1 × odległość (szpilka widoczna w wąskim pionowym kadrze telefonu).
- 2026-11-29 — Pierwszy dział mięśni **ll-muscles**: 68 struktur (migracja `keepTypes`), model 95 meshy (57 mięśni + kości jako tło, 616 KB), 57 szpilek. Schemat: `Model3D.meshes[].tissue` (`bone` | `muscle`), token `--color-muscle`; `Pin3D.hiddenMeshes` obsłużone w viewerze (meshe ukryte nie łapią stuknięć ani promieni) i walidowane w `content:check`. Edytor: `SightOptions` (`clearance`, `ignore`, `surround`) — na mięśniu całe okno wokół szpilki musi leżeć na tym mięśniu; mięśnie głębokie: „zdejmowanie warstw” (`blockersOf`) z najmniejszą liczbą ukrytych mięśni, kości nigdy. Atlas bez chowania warstw — później.
- 2026-11-29 — **Detal i kontrast**: światła przypięte do kamery (główne z góry-lewej + wypełniające), słabsze otoczenie, `NeutralToneMapping`, niższa szorstkość materiałów, ciemniejsza kość i nasycona czerwień mięśni (tokeny). Modele BodyParts3D bez dodatkowej decymacji (pełne `obj_99`; czaszka, klatka i mięśnie +30–45% trójkątów). Atlas: „Ukryj” zaznaczoną strukturę i „Pokaż ukryte (N)” — warstwy mięśni do przeglądania. Edytor: „Sprawdź widoczność” po przebudowie modelu (wszystkie 161 szpilek OK). BodyParts3D 3.0 `obj_95` (547 MB) odrzucone przez autora.
- 2026-11-30 — Dział **back-muscles** (mięśnie grzbietu): 38 struktur (migracja `include` — mięśnie z rozdziałów o szyi), model 74 meshy (31 mięśni + uproszczone kości tła, opcja tabeli `reduce`; 803 KB), 30 szpilek, 19 z ukrytymi mięśniami. Edytor: „Ujęcia od: dowolnie / z tyłu / z przodu” (`viewOnSide`) — mięśnie grzbietu tylko od tyłu, inaczej szkice potrafiły pokazać mięsień podpotyliczny od przodu przez podstawę czaszki. BodyParts3D 4.0 nie ma m. najszerszego grzbietu.
- 2026-11-30 — Dział **ul-muscles** (mięśnie kończyny górnej): słownik 54 struktur od zera (brak rozdziału w starym projekcie), model 80 meshy (48 mięśni + kości ul-osteo jako tło `UL_BONES`, 429 KB), 47 szpilek, 13 z ukrytymi mięśniami. Wybór plików BodyParts3D przy duplikatach i błędnie oznaczonej stronie (zginacz krótki kciuka).
- 2026-11-30 — Dział **thorax-muscles** (mięśnie klatki piersiowej i przepona): 19 struktur (2 rozdziały starego projektu + mięśnie ściany od zera), model 70 meshy (11 mięśni + przepona + kości tła, żebra z obu stron; 665 KB), 11 szpilek. Gęste siatki źródła (międzyżebrowe, przepona, zębaty przedni) z `reduce` także dla mięśni.
- 2026-11-30 — Dział **neck-muscles** (mięśnie szyi): 27 struktur (2 rozdziały starego projektu + 6 mięśni od zera), model 41 meshy (21 mięśni + kości tła, 428 KB), 21 szpilek. Edytor: „Ujęcia od: z przodu lub z prawej” — dla modeli z samą prawą połową bez narządów (nie od strony przyśrodkowej ani od tyłu).
- 2026-11-30 — **Z-Anatomy jako drugie źródło** (CC BY-SA 4.0, `Startup.blend`): BodyParts3D 4.0 nie ma więzadeł kolana, mięśni brzucha i głowy. Dział **knee-joint** (staw kolanowy): 16 struktur, model w całości z Z-Anatomy (kości + więzadła — źródła są przesunięte względem siebie), import `.blend` z przeliczeniem hierarchii i zastosowaniem modyfikatorów, tkanka `ligament` (`--color-ligament`), 16 szpilek. Ekran „Źródła i atrybucja” generowany z `content/sources.json`.
- 2026-11-30 — Pipeline: `subdivide` (wygładzenie meshy) i `bakeAO` (okluzja otoczenia wypalana w Cycles do kolorów wierzchołków); viewer używa ich jako cieni. Kolano: 83 tys. trójkątów, 405 KB, wszystkie szpilki widoczne.
- 2026-11-30 — Dział **abdominal-muscles** (mięśnie brzucha): 10 struktur od zera, model w całości z Z-Anatomy (w tym kość guziczna), wygładzenie + wypalone cienie, 8 szpilek. AO: tkanki miękkie pieczone osobno (inaczej mięsień głęboki po schowaniu powierzchownego był czarny). Edytor: „z przodu lub z prawej” bez ujęć prawie pionowych.
- 2026-11-28 — Dział **ll-osteo** (kończyna dolna + kość miedniczna): 184 struktury, model 31 kości (104 KB), 31 szpilek „cała kość”. Migracja i generator BodyParts3D uogólnione (`tools/migrate/run.ts <dział>`, `tools/pipeline/bp3d-config.ts <model>`); id ogólnych cech ujednoznaczniane nazwą kości (unikalne w całej aplikacji). Edytor: wybór działu, struktury podrzędne na wszystkich poziomach, „Szkice: całe kości”, „Zapisz wszystkie”. Podgląd: wybór działu.
- 2026-11-28 — **Priorytet: kolejne działy 3D zamiast plansz 2D (M8 odłożone).** Kolejność: osteologia kończyny dolnej i miednicy → kości kręgosłupa → szkielet klatki piersiowej (słowniki ze starego projektu + BodyParts3D 4.0). Działy z mięśniami czekają na warstwy.
- 2026-11-28 — M7: Trening — kolejka `nextDrillPin` (losowanie ważone wg pudełka: nieprzerobione/0 → 6, 1 → 5, 2 → 3, 3 → 1, 4 → 0,4; okno 3 ostatnich bez powtórek), każda odpowiedź zapisywana od razu (`recordDrillAnswer`: ReviewLog mode=drill + pudełko). Bez limitu czasu; języki odpowiedzi wg języka UI (PL+LA / EN+LA) do czasu Ustawień (M9). Wspólny ekran szpilki `src/features/pin/PinScreen.tsx` dla Egzaminu i Treningu.
- 2026-11-28 — M6: nazwy własne — Dexie v2 (tabela `overrides`, klucz [structureId+lang], migracja z v1 testowana), `NamesRepository`, `NamesProvider` + `useNames().resolve` (zmiana widoczna od razu wszędzie; etykieta „własna”). Puste pole albo nazwa równa domyślnej = usunięcie nadpisania. Edycja w odpowiedzi egzaminu, w podsumowaniu i w Podglądzie (natywny `<dialog>`). „Zgłoś błąd” = link do formularza z `VITE_FEEDBACK_URL` (tylko https; parametry: pinId, structureId, appVersion, uiLang) — bez zmiennej przycisk się nie pokazuje. Uwaga: `codeSplitting.groups` z nazwą „three” wciągnęło three.js do startu — wycofane; przed użyciem NameEditDialog na ekranie bez 3D (np. Ustawienia) sprawdzić podział bundla.
- 2026-11-28 — M5: zapis w IndexedDB (Dexie 4) za `ProgressRepository` — historia egzaminów (`ExamRecord` = końcowy stan sesji + wynik), `ReviewLog` (id `<sesja>:<szpilka>`), postęp szpilek (Leitner: Znam +1 do 4, Nie znam → 1; opanowana = ≥3). Zapis wyniku idempotentny (StrictMode). Trwający egzamin zapisywany po każdym kroku → „Wznów” po odświeżeniu (bieżąca szpilka dostaje pełny czas). Wynik pod adresem `/exam?result=<id>`. ESLint: `dexie` tylko w `src/storage`; Dexie ładowany leniwie (start bez zmian). `navigator.storage.persist()` przy starcie.
- 2026-11-28 — M4: tryb Egzaminu (konfiguracja → szpilki → podsumowanie, „Powtórz błędne”). Silnik `src/core/session.ts` (reducer, czas i losowość wstrzykiwane). Wynik szpilki = ocena studenta + flaga `timedOut` (koniec czasu odsłania odpowiedź, ale nie ocenia). Losowanie: najpierw każda struktura raz. Egzamin pełnoekranowy (bez dolnej nawigacji). Brak zapisu wyników — M5.
- 2026-11-28 — M2: edytor szpilek 3D (`docs/edytor.md`). Ujęcie automatyczne sprawdza zasłonięcie przez inne kości (raycast) i wybiera pierwszy widoczny kierunek. Pierwsze 11 szpilek (kość ramienna) z hotspotów starego projektu, ujęcia automatyczne — do przejrzenia przez autora.
- 2026-11-28 — Źródło kości: **BodyParts3D 4.0** (CC BY 4.0) zamiast STL z Wikimedii; Z-Anatomy na później (`docs/zrodla-3d.md`). Model `ul-osteo` = 32 kości prawej kończyny górnej (28 tys. trójkątów, 113 KB). Dodano 19 atomowych struktur kości ręki (śródręcze I–V, paliczki poszczególnych palców) z `refs.fma`; ogólne cechy (`basis-ossis-metacarpi`, `phalanx-proximalis-manus`…) zostają. Wybór w viewerze z tolerancją palca (pierścienie 7/14 px) + `zoomToCursor`.
- 2026-11-28 — M1.3: pipeline modeli (`docs/pipeline.md`). Konwencja układu modelu: metry, Y w górę, przód → +Z, prawa strona ciała = −X. Model działu `ul-osteo` zastępuje testowy `humerus-test` (który był lustrzanym odbiciem lewej kości z BodyParts3D); hotspoty przeliczone. Draco: 66 KB → 12 KB dla kości ramiennej; Meshopt dostępny przełącznikiem `--compression=meshopt`.
- 2026-11-28 — M1.2: dodane `Structure.partOf` (cecha → kość) i `Model3D.approximate`. Id: kebab-case ASCII; mesh: `<structureId>_<L|R>`; szpilka: `p3d|p2d.<dział>.<NNNN>`. Pliki `content/` są poza Prettierem (format kanoniczny = `JSON.stringify(…, 2)`). Migracja słownika: `docs/migracja-ul-osteo.md`.
- 2026-11-28 — zamknięcie architektury (powyżej). Draco wybrane zamiast Meshopt na życzenie autora; do weryfikacji pomiarem w M1.
