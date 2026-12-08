# szpilki-app — CLAUDE.md

Aplikacja do **sprawdzania** wiedzy z anatomii pod egzamin praktyczny „szpilki”
(model 3D / plansza 2D → „Pokaż odpowiedź” → „Znam / Nie znam”).
To NIE jest kurs: żadnych lekcji, opisów ani teorii w aplikacji.

- Etap 1: Web Beta (mobile-first) na Vercel. Etap 2: iOS przez Capacitor + Xcode.
- Brak logowania i backendu. Wszystko lokalnie (offline-first).
- Pierwszy dział: **osteologia kończyny górnej** (same kości, bez warstw/odsłaniania).
- Odpowiadaj i pisz dokumentację po polsku. Kod, nazwy plików, identyfikatory i commity po angielsku.

Szczegóły decyzji i pełny schemat danych: `docs/ARCHITEKTURA.md`. Bieżący plan: `docs/plan-M1.md`.

## Stack

Vite + React + TypeScript (strict) · React Three Fiber + drei + three-mesh-bvh · Tailwind v4
(tylko jako warstwa nad tokenami) · React Router · Zustand (stan UI) · Zod (schematy treści)
· Dexie (IndexedDB) · Vitest + Playwright · vite-plugin-pwa · @vercel/analytics · Capacitor (później).

## Architektura — zasady nienaruszalne

```
src/core/       czysty TS: schemas, session-engine, scheduler, names. ZERO importów z React/three/dexie.
src/storage/    adaptery za interfejsami (ProgressRepository, NamesRepository). Dexie na start.
src/three/      viewer R3F, picking, kamera, renderowanie szpilki.
src/features/   ekrany (exam, drill, viewer, profile, settings, sources).
src/editor/     ukryty edytor szpilek — TYLKO DEV (patrz niżej).
src/i18n/       słowniki UI pl/en.
src/styles/     tokens.css (jedyne źródło kolorów, typografii, odstępów).
content/        dane treści: structures, sections, pins, models (.glb), plates — walidowane Zodem.
tools/pipeline/ pipeline modeli 3D (Blender headless + gltf-transform) i walidacja treści.
```

1. **ID są niezmienne.** `StructureId` i `PinId` nigdy się nie zmieniają ani nie są używane ponownie.
   Zamiast usuwać, oznacz `deprecated: { replacedBy }`. Postęp i nazwy własne odwołują się tylko do ID.
2. **Struktury są atomowe** — brak struktur grupowych. Dział to tag (`sectionIds`), nie struktura.
3. **Mesh ≠ struktura.** Mesh to kość (np. `humerus_R`). Szpilka wskazuje *punkt* na meshu
   i odpowiada strukturze (np. guzek większy). Nazwy meshy: `<structureId kości>_<L|R>`, bez spacji.
4. **Nazwa wyświetlana** zawsze przez `useNames().resolve(structure, lang)` (w UI) / `resolveName` (poza Reactem):
   override użytkownika → aktywna paczka uczelniana → kanoniczna. Nigdy nie czytaj `names` bezpośrednio w UI.
   `en` jest opcjonalne — brak EN = fallback na LA i ciche oznaczenie braku.
5. **Strona L/P** to opcjonalne pole szpilki (`side`), dopisywane do treści odpowiedzi. Nie zmienia mechaniki.
6. **UI nie zna bazy.** Komponenty używają repozytoriów/hooków, nigdy Dexie bezpośrednio (wymusza ESLint).
   Wejście: `progressRepo` z `@/storage` (interfejs `ProgressRepository`); logika postępu w `src/core/progress.ts`.
   Zmiana schematu Dexie = nowa `version(n)` z migracją, nigdy edycja istniejącej.
7. **Logika sesji i powtórek tylko w `src/core`** + testy jednostkowe. Komponenty jej nie duplikują.
   Egzamin: `src/core/session.ts` (reducer `examReducer`, `createExam`, `scoreExam`, `retryWrong`; `now` i `rng` z zewnątrz).

## i18n (UI PL + EN)

- **Zero hardcodowanych stringów w komponentach** — każdy tekst widoczny dla użytkownika idzie przez `t('klucz')`.
  Wyjątki: nazwy anatomiczne (idą przez `resolveName`) i treści techniczne w `/editor` (tylko dev, może być po polsku).
- Słowniki: `src/i18n/pl.ts` (źródło prawdy, `as const`) i `src/i18n/en.ts` typowany jako `Messages`
  — brakujący klucz w EN to błąd kompilacji.
- Klucze płaskie, kropkowane, wg ekranu: `exam.reveal`, `summary.retryWrong`, `settings.export`.
- Interpolacja `{nazwa}`, liczba mnoga przez `Intl.PluralRules` (PL ma 3 formy: one/few/many).
  Liczby, procenty, daty przez `Intl.*` z aktywnym locale.
- **Rozróżniaj dwa języki:** *język UI* (`pl | en`) ≠ *języki odpowiedzi* (`pl | la | en`, kombinacje).
  Nigdy ich nie łącz w jednym ustawieniu.
- Lekka implementacja własna (provider + `useT()`), bez i18next, chyba że potrzeby urosną.

## Design tokeny

- Jedyne źródło wartości wizualnych: `src/styles/tokens.css`.
  Dwie warstwy: **prymitywy** `--p-*` (np. `--p-ink-900`, `--p-bone-100`; komponenty ich nie używają) →
  **semantyczne** w `@theme static` (`--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`,
  `--color-accent`, `--color-success`, `--color-danger`, `--color-border`, `--color-viewport-bg`, `--color-bone`,
  `--color-bone-highlight`, `--color-pin`, `--font-body`, `--text-*`, `--radius-*`, `--spacing`, `--spacing-touch`).
- Semantyczne tokeny **są** klasami Tailwinda: `bg-surface`, `text-text-muted`, `bg-viewport-bg`, `min-h-touch`, `rounded-md`.
  Domyślne palety/skale Tailwinda są wyłączone (`--color-*: initial` itd.), więc `bg-red-500` nie istnieje.
- **Komponenty używają wyłącznie tokenów semantycznych.** Zakaz surowych hexów/rgb i
  arbitralnych wartości Tailwinda (`bg-[#…]`, `p-[13px]`) — pilnuje tego `npm run check:tokens`.
  Brakuje wartości? Dodaj token w `tokens.css`, nie obchodź reguły.
- Wspólne prymitywy UI w `src/ui/` (Button, Page, Card, CardLabel, ProgressBar, Segmented, ChoiceChips…) — zanim dodasz nowy styl
  przycisku/karty, rozbuduj je. Powierzchnie z gradientem/rozmyciem to utility w `src/styles/index.css` nad tokenami:
  `surface-card` (karta), `btn-pearl` (główny przycisk), `btn-frost` (drugorzędny), `glass` (pasek/pigułka nad treścią).
- Ikony: `lucide-react`, `strokeWidth={1.75}`. Kolor w UI tylko semantycznie: zaliczone (`success`), błąd (`danger`),
  aktywna szpilka (`pin`). Reszta monochromatyczna.
- Motyw = nadpisanie zmiennych semantycznych na `[data-theme="…"]`. Zmiana motywu nie może wymagać zmian w komponentach.
  Domyślny: **Ciemny OLED Mono** (bez atrybutu); `[data-theme='light']` = Jasny. Wybór w Ustawieniach, zapis i ustawienie
  przed renderem: `src/styles/theme.ts`.
- **3D też bierze kolory z tokenów** (tło viewportu, kolor kości, szpilki, podświetlenia) — odczyt przez helper
  `readToken('--color-viewport-bg')` (`src/styles/readToken.ts`), nigdy stałe w kodzie three.
- Viewport 3D: ciemne, kontrastowe tło eksponujące jasne kości (w obu motywach); szpilka i podświetlenie kości w kolorze `--color-pin`.
  Światło: słabe otoczenie + światła przypięte do kamery (`CameraLights`), mapowanie tonów Neutral — cienie pokazują rzeźbę.
- Mobile-first, cele dotykowe ≥ 44 px, kontrast WCAG AA.

## Ukryty `/editor`

- Trasa rejestrowana **wyłącznie** gdy `import.meta.env.DEV` i ładowana przez dynamiczny `import()`,
  żeby kod edytora nie trafił do bundla produkcyjnego.
- Zapis do repo przez plugin Vite z `apply: 'serve'` (endpoint `POST /__editor/save`) — w buildzie nie istnieje.
  Zapisuje do `content/pins/<sectionId>.json` posortowane po `id`, 2 spacje wcięcia (czytelne diffy).
- Fallback: „Kopiuj JSON” do schowka.
- Plugin (`tools/editor-plugin.ts`) przed zapisem robi pełną walidację treści (jak `content:check`) — zapis z błędem jest odrzucany.
- Instrukcja dla autora: `docs/edytor.md`. Logika edytora w `src/editor/pinLogic.ts` (testy obok), wspólne z sesją:
  `src/three/PinMarker.tsx`, `src/core/camera.ts`, API kamery `ViewerApi` w `ModelViewer`.
- Po buildzie test `npm run check:no-editor` sprawdza, że `dist/` nie zawiera kodu edytora. Musi przechodzić w CI.
- Nigdy nie linkuj `/editor` z UI ani nie dodawaj go do sitemap/PWA.

## Treść i modele 3D

- W aplikacji treść czytaj tylko przez `src/content/bundle.ts` (`structures`, `sections`, `getStructure`, `getModel`…),
  nazwy tylko przez `resolveName` z `src/core/names.ts`.
- Viewer 3D: `src/three/ModelViewer.tsx` (kolory z tokenów, dekoder Draco z `/draco/` — `DRACO_DECODER_PATH`
  w `src/three/webgl.ts`; nigdy domyślny CDN z drei). Kod three.js trzymaj w trasach ładowanych leniwie.

- Schematy: `src/core/content/schemas.ts` (źródło prawdy). Słowniki `content/structures/<dział>.json` generuje
  `npx tsx tools/migrate/run.ts <dział>` z decyzji w `tools/migrate/chapters/<dział>.ts` — poprawki nazw rób w tych
  tablicach decyzji i uruchom migrację ponownie, albo edytuj JSON ręcznie i porzuć skrypt; nie mieszaj obu. Format plików `content/`: `JSON.stringify(…, 2)` (poza Prettierem).
- Każda zmiana w `content/` musi przejść `npm run content:check` (Zod + spójność: szpilka → struktura/mesh/model istnieją,
  unikalne ID, zgodny `contentHash` modelu).
- Modele: `tools/pipeline` (Blender headless → `.glb`, potem gltf-transform: weld, **Draco**, walidacja nazw) —
  szczegóły i konwencje osi w `docs/pipeline.md`. Nigdy nie edytuj `public/models/*.glb` ani `content/models/*.json`
  ręcznie — zmień konfigurację w `tools/pipeline/configs/` i uruchom pipeline ponownie.
- Układ modelu: metry, Y w górę, przód ciała → +Z, **prawa strona ciała = −X**. BodyParts3D: Z w górę, prawa = −X,
  pliki często zawierają parę kości (wybór przez `source.half`).
  Dekoder Draco hostowany lokalnie w `public/draco/` (działa offline i w Capacitorze — nie z CDN).
- Działy mięśni: mesh ma `tissue: 'muscle'` (kolor `--color-muscle`); mózgowie i nerwy — `tissue: 'nerve'` (`--color-nerve`); naczynia — `artery` / `vein` (`--color-artery` / `--color-vein`; krążenie płucne w konwencji atlasów: pień i tętnice płucne niebieskie, żyły płucne czerwone); narządy — `organ` (`--color-organ`, także ściany serca), kości z innych działów są tłem (bez szpilek). Cienkie rurki (oskrzela z krzywych) mają w modelu `thin: true` — edytor nie wymaga wokół punktu pasa tego mesha.
  Szpilka na mięśniu głębokim ma `hiddenMeshes` — mięśnie powierzchowne chowane przy tej szpilce (viewer, egzamin,
  podgląd w edytorze). Edytor wylicza je sam („Szkice: całe kości”); kości nigdy nie są chowane.
- Budżet wydajności (iPhone): ≤ 10 MB `.glb` na dział, ≤ 300k trójkątów na scenie, bez tekstur (kolor z materiału/tokenu),
  `dpr={[1, 2]}`, `frameloop="demand"`, obsługa `webglcontextlost`.
- Źródła: BodyParts3D (główne), Z-Anatomy (CC BY-SA; od działu „Staw kolanowy” — więzadła i to, czego nie ma w BodyParts3D;
  model działu w całości z jednego źródła, bo układy są przesunięte — `docs/pipeline.md`), plansze Sobotta 1909 (domena publiczna).
  Każde nowe źródło **musi** trafić do `content/sources.json` → ekran „Źródła / Atrybucja”.
  Zmodyfikowane `.glb` są publikowane w osobnym repo (CC BY-SA).

## Spis działów (plan treści)

Docelowy zakres wg autora (2026-12-08). Status: ✅ jest · ⚠️ częściowo · ❌ brak. ID działu w nawiasie.
Aktualizuj przy każdym nowym dziale. Szczegóły działów: `docs/dzial-<id>.md`, stan: `docs/stan-projektu.md`.

**I. Osteologia**
1. Kończyna górna — kości ✅ (`ul-osteo`; szpilki na detalach tylko na k. ramiennej — brak detali reszty kości)
2. Kończyna dolna i miednica — kości ✅ (`ll-osteo`; szpilki tylko „cała kość”, słownik ma detale)
3. Kręgosłup i klatka piersiowa — kości ✅ (`spine-osteo`, `thorax-osteo`; tylko „cała kość”)
4. Czaszka ⚠️ (`skull-osteo`; tylko 15 całych kości — brak dołów czaszki, otworów podstawy, oczodołu, jamy nosowej)

**II. Stawy i układ ruchu**
5. Stawy i więzadła ⚠️ — ✅ kolanowy (`knee-joint`), biodrowy + miednica (`hip-joint`), skokowy + stopa
   (`ankle-foot-joints`), ramienny + obręcz (`shoulder-joint`), łokciowy (`elbow-joint`), nadgarstek + ręka
   (`wrist-hand-joints`); ⚠️ skroniowo-żuchwowy (więzadła w `head-muscles`); ❌ połączenia kręgosłupa
6. Kończyna górna — mięśnie ✅ (`ul-muscles`); ❌ naczynia, nerwy (splot ramienny), dół pachowy i łokciowy
7. Kończyna dolna — mięśnie ✅ (`ll-muscles`); ❌ naczynia, nerwy (splot lędźwiowo-krzyżowy), dół podkolanowy
8. Grzbiet, ściana klatki i brzucha ✅ (`back-muscles`, `thorax-muscles` z przeponą, `abdominal-muscles`);
   ❌ kanał pachwinowy

**III. Narządy wewnętrzne**
9. Klatka piersiowa i śródpiersie ⚠️ — ✅ serce, naczynia wieńcowe, wielkie naczynia, tchawica, oskrzela główne, grasica
   (`heart-mediastinum`); płaty, oskrzela płatowe i segmentowe, tętnice płatowe (`lungs`); ❌ segmenty, szczeliny i wnęka
   płuca (w Z-Anatomy tylko etykiety), przełyk (krzywa bez geometrii)
10. Jama brzuszna ❌ (narządy, pień trzewny, t. krezkowe, nerki, nadnercza)
11. Miednica i krocze ❌ (pęcherz, odbytnica, narządy płciowe, naczynia biodrowe wewnętrzne)

**IV. Głowa, szyja i OUN**
12. Głowa i szyja — części miękkie ⚠️ (`head-muscles` bez m. policzkowego, `neck-muscles`); ❌ krtań, gardło,
    tarczyca, nerwy czaszkowe, t. szyjne, trójkąty szyi
13. Ośrodkowy układ nerwowy ✅ — płaty, zakręty i bruzdy (`brain-cortex`); pień, móżdżek, międzymózgowie, jądra podstawy,
    komory (`brain-deep`); ❌ koło Willisa i opony (razem z naczyniami)
14. Narządy zmysłów ❌ (gałka oczna z mięśniami, ucho zewnętrzne/środkowe/wewnętrzne)

Źródło brakujących działów: Z-Anatomy (ma wszystkie powyższe układy).

## Dane użytkownika i prywatność

- Dexie za interfejsem; `navigator.storage.persist()` przy starcie; pełny backup = eksport JSON (`szpilki.backup`).
- Formaty eksportu (`szpilki.namepack`, `szpilki.backup`) mają `schemaVersion` — zmiana formatu = migracja, nigdy cichy break.
- Zgłoś błąd: zewnętrzny formularz z `VITE_FEEDBACK_URL`, w parametrach wyłącznie `pinId`, `structureId`, `appVersion`,
  `uiLang`. Żadnych danych o postępach ani nazwach własnych w URL.
- Analityka: Vercel Analytics (odsłony, bez cookies) + zdarzenia przez `track()` z `src/lib/analytics.ts`
  (TelemetryDeck, klucz `VITE_TELEMETRYDECK_APP_ID`; brak klucza = no-op). Zdarzenia tylko z listy `AnalyticsEvents`,
  nigdy treści wpisane przez użytkownika ani PII. Wyłącznik w Ustawieniach. Bez innych trackerów.
- Kopia zapasowa (`szpilki.backup`) i paczka nazw (`szpilki.namepack`): formaty i walidacja w `src/core/backup.ts`,
  zapis przez `backupRepo` / `namesRepo`. Nowa tabela w Dexie = dopisz ją do eksportu i przywracania kopii.
- Uprawnienia (pod przyszłą wersję Pro): `useEntitlements()` z `src/hooks/useEntitlements.ts`, logika w
  `src/core/entitlements.ts`. Dziś wszystko odblokowane; plan „Darmowy” tylko jako symulacja w dev (Ustawienia).
  Bez płatności i bez logowania — aplikacja zostaje offline-first.

## Komendy

```
npm run dev              # dev server (z /editor), http://localhost:5173
npm run ci               # wszystko co CI: typecheck, lint, check:tokens, format:check, test, build, check:no-editor
npm run build            # build produkcyjny
npm run test             # Vitest
npm run lint / format    # ESLint / Prettier
npm run check:tokens     # zakaz surowych kolorów i arbitralnych wartości Tailwinda
npm run check:no-editor  # po buildzie: dist/ bez kodu edytora
npm run content:check    # walidacja content/ (Zod + referencje + hashe modeli)
npm run glb:inspect -- <plik.glb>   # węzły, meshe, trójkąty, wymiary
npx tsx tools/migrate/run.ts <dział>         # słownik ze starego projektu → content/structures (decyzje: tools/migrate/chapters/)
npx tsx tools/pipeline/bp3d-config.ts <model> # BodyParts3D 4.0 → configs/<model>.json (tabele kości: tools/pipeline/bp3d/tables.ts)
npm run pipeline -- <modelId>      # model 3D: configs/<modelId>.json → Blender → Draco → public/models + content/models
npx tsx tools/pipeline/name-single-mesh.ts <in.glb> <out.glb> <mesh_R>  # nazwanie gotowego modelu (bez pipeline)
# później: e2e
```

Routing: React Router 8 (`createBrowserRouter` z `react-router`, `RouterProvider` z `react-router/dom`).
Trasy w `src/app/routes.tsx`. Ścieżki importu przez alias `@/` → `src/`.
ESLint wymusza: brak statycznych importów `@/editor` poza edytorem oraz czystość `src/core`.

## Styl pracy

- **Po każdym ważnym commicie (nowa funkcja, zmiana 3D/UI widoczna dla użytkownika) wypisz autorowi krótką
  checklistę „Sprawdź na iPhonie”**: adres na `szpilki-app.vercel.app`, konkretne kroki i czego oczekiwać.
  Autor testuje płynność i dotyk na prawdziwym telefonie — tego nie da się sprawdzić w przeglądarce dewelopera.

- Małe, testowalne kroki zgodne z `docs/plan-M1.md`; po każdym kroku działający build na Vercel.
- Każdy nowy kod w `src/core` ma testy. Przed zakończeniem zadania: `typecheck`, `test`, `content:check`.
- Nie dodawaj funkcji spoza MVP (wpisywanie odpowiedzi, tryb odwrócony, konta, lekcje, grywalizacja),
  ale nie blokuj ich architekturą (np. `synonyms` w strukturach).
