# Stan projektu — szpilki-app (zapis 2026-11-29)

Punkt startowy dla kolejnej sesji. Zasady pracy: `CLAUDE.md`; decyzje i dziennik: `docs/ARCHITEKTURA.md`.

## Gdzie jest

- Kod: `lemis63/szpilki-app` (GitHub, gałąź `main`), produkcja: https://szpilki-app.vercel.app
  (Vercel podpięty do repo, wdraża każdy push na `main`; `VITE_FEEDBACK_URL` = formularz Tally ustawiony).
- Lokalnie: `C:\Users\Olek\anatomia tylko ze zajebista`. Źródła modeli (poza gitem): `tools/pipeline/sources/bodyparts3d/4.0/`
  (BodyParts3D 4.0, ~137 MB). Stary projekt ze słownikami: `C:\anatomia\content\anatomia\`.

## Zrobione

| Etap | Co działa |
|---|---|
| M1 | Szkielet (Vite/React/TS, tokeny, i18n PL/EN), schematy + `content:check`, pipeline modeli (Blender → Draco), viewer 3D |
| M2 | `/editor` (tylko dev): stawianie szpilek, ujęcia (C / A / P), zapis z walidacją, import hotspotów, szkice „całe kości”, „Zapisz wszystkie”, wybór działu |
| M4–M5 | Egzamin (konfiguracja, przelot kamery, timer, samoocena, wynik, „Powtórz błędne”), zapis w IndexedDB, wznawianie, wynik pod adresem |
| M6 | Nazwy własne pod uczelnię (PL/LA/EN, „własna”), „Zgłoś błąd” → Tally |
| M7 | Trening: kolejka powtórek (pudełka Leitnera), zapis po każdej odpowiedzi |
| UI | Atlas: „Ukryj” / „Pokaż ukryte” (warstwy mięśni); mocniejszy kontrast i pełne siatki modeli |
| UI | Redesign (2026-11-29): Ciemny OLED Mono / Jasny, dolny pasek Start · Atlas · Profil, Profil z postępami i „Powtórz trudne”, Ustawienia → Edytuj nazwy struktur |
| Testy / App Store | (2026-12-07) Analityka zdarzeń `src/lib/analytics.ts` (TelemetryDeck, no-op bez `VITE_TELEMETRYDECK_APP_ID`, wyłącznik w Ustawieniach): `section_opened`, `exam_completed`, `drill_pin_rated`, `name_edited`, `pack_shared`, `pack_imported`, `backup_*` · `useEntitlements` + kłódki i okno „Pro wkrótce” (symulacja planu Darmowy tylko w dev, Ustawienia) · safe area także z boków, bez zaznaczania UI i gumowego odbijania · `/privacy` (szablon do przeglądu) · pełna kopia zapasowa (`szpilki.backup`) i paczki nazw (`szpilki.namepack`) w Ustawieniach |
| Działy 3D | **ul-osteo** (kończyna górna, 114 struktur, 32 kości, 11 szpilek na cechach kości ramiennej) · **ll-osteo** (kończyna dolna + kość miedniczna, 184 struktury, 31 kości, 31 szpilek „cała kość”) · **spine-osteo** (kręgosłup, 83 struktury, 25 kości, 25 szpilek „cała kość”) · **thorax-osteo** (klatka piersiowa, 43 struktury, 22 kości/chrząstki + Th1–Th12 jako oparcie, 22 szpilki „cała kość”) · **skull-osteo** (czaszka, 15 kości, obie strony w modelu, 15 szpilek „cała kość”) · **ll-muscles** (mięśnie kończyny dolnej, 68 struktur, 57 mięśni + kości jako tło, 57 szpilek, 15 z ukrytymi mięśniami powierzchownymi) · **back-muscles** (mięśnie grzbietu, 38 struktur, 31 mięśni + kości tła, 30 szpilek od tyłu, 19 z ukrytymi mięśniami; brak m. najszerszego grzbietu w BodyParts3D) · **ul-muscles** (mięśnie kończyny górnej, 54 struktury od zera, 48 mięśni + kości tła, 47 szpilek, 13 z ukrytymi mięśniami) · **thorax-muscles** (mięśnie klatki piersiowej i przepona, 19 struktur, 11 mięśni + przepona + kości tła, 11 szpilek) · **neck-muscles** (mięśnie szyi, 27 struktur, 21 mięśni + kości tła, 21 szpilek) · **knee-joint** (staw kolanowy, 16 struktur, model z Z-Anatomy, 16 szpilek) · **abdominal-muscles** (mięśnie brzucha, 10 struktur, Z-Anatomy z cieniami, 8 szpilek) · **head-muscles** (mięśnie głowy, 27 struktur: żucia, wyrazowe, staw skroniowo-żuchwowy; Z-Anatomy z cieniami, 26 szpilek) · **hip-joint** (staw biodrowy i więzadła miednicy, 14 struktur, Z-Anatomy z cieniami, 14 szpilek) · **ankle-foot-joints** (staw skokowy i więzadła stopy, 24 struktury, Z-Anatomy z cieniami, 24 szpilki) · **shoulder-joint** (staw ramienny i połączenia obręczy barkowej, 18 struktur, Z-Anatomy z cieniami, 18 szpilek) · **elbow-joint** (staw łokciowy i połączenia kości przedramienia, 10 struktur, Z-Anatomy z cieniami, 10 szpilek) · **wrist-hand-joints** (staw promieniowo-nadgarstkowy i więzadła ręki, 21 struktur, Z-Anatomy z cieniami, 21 szpilek) · **brain-cortex** (mózgowie: płaty, zakręty i bruzdy prawej półkuli, 50 struktur, Z-Anatomy, nowa tkanka `nerve`, 50 szpilek) · **brain-deep** (mózgowie: pień, móżdżek, międzymózgowie, jądra podstawy i komory, 51 struktur, Z-Anatomy, 51 szpilek) · **heart-mediastinum** (serce i śródpiersie: jamy, zastawki, naczynia wieńcowe, wielkie naczynia, tchawica, grasica, 44 struktury, Z-Anatomy, 44 szpilki) · **lungs** (płuca i drzewo oskrzelowe: płaty, oskrzela płatowe i segmentowe, tętnice płatowe, 25 struktur + 5 wspólnych z sercem, Z-Anatomy, 30 szpilek) |

**Odłożone (decyzja autora):** M8 — plansze 2D. Priorytet: kolejne działy 3D.

## Następne kroki

1. **Kolejny dział 3D** — rozdziały starego projektu wyczerpane. Z Z-Anatomy możliwe: więzadła innych stawów (skokowy, bark, łokieć); poza tym cechy kości czaszki. Starsze działy z BodyParts3D można przebudować z wypalonymi cieniami (`bakeAO`). Mechanizm warstw (`tissue`, `hiddenMeshes`) gotowy. Przepis: `docs/pipeline.md`.
2. **Szpilki na cechach kości** we wszystkich działach — autor w `/editor` (dziś są głównie szpilki „cała kość”).
3. **Test z 3–5 studentami** (Egzamin 3D) — aplikacja gotowa od M6.
4. Później: M9 (wybór uczelni = paczki nazw, eksport/import JSON i kopii zapasowej, próg zaliczenia w Ustawieniach, reset), M10 (PWA offline, wydajność na starszym iPhonie,
   ekran Źródła/Atrybucja), M11 (Capacitor → TestFlight; Mac dostępny wkrótce), warstwy (mięśnie, więzadła, krążki) dla działów miękkich.

## Obowiązki licencyjne

- Z-Anatomy (CC BY-SA 4.0): zmodyfikowane modele (`knee-joint.glb`, `abdominal-muscles.glb`, `head-muscles.glb`, `hip-joint.glb`, `ankle-foot-joints.glb`, `shoulder-joint.glb`, `elbow-joint.glb`, `wrist-hand-joints.glb`, `brain-cortex.glb`, `brain-deep.glb`, `heart-mediastinum.glb`, `lungs.glb`) opublikować w osobnym repozytorium na tej samej licencji.

## Do przeglądu przez autora

- Łacina bez dopełniacza kości w części cech (np. „Margo medialis”, „Labium laterale”) — raporty `docs/migracja-*.md`.
- Dodane nazwy łacińskie: powierzchnie stawowe kości łódkowatej (ll-osteo).
- Zapis PL paliczków stopy („palca II stopy”) i kręgów piersiowych („Th5” vs „T5”).
- Ujęcia automatyczne szpilek — przejrzeć klawiszem P w `/editor`; klatka piersiowa ma ujęcia „z kontekstem” (cała klatka w kadrze) — ten sam przycisk może pomóc w innych działach.
- Kość guziczna: brak modelu w BodyParts3D (ew. Z-Anatomy).
- Klatka piersiowa: tylko prawa połowa (lewa przez odbicie — jeśli potrzebna).

## Pułapki zapamiętane po drodze

- Grupy `codeSplitting` w Vite/Rolldown wciągnęły three.js do startu — nie używać bez sprawdzenia `dist/index.html`.
- Generator BodyParts3D: pojęcia strony mają różne formy („right femur”, „navicular bone of right foot”) — warunek `\bright\b`.
- Środek bryły otaczającej bywa poza kością (kręgi, żebra) — szkice „cała kość” mają dwa zapasy: raycast tylko po danej kości
  i celowanie w punkt na kości (`getMeshSurfacePoint`).
- Na Windows w Git Bash `python3` zawiesza się (alias Windows Store) — nie używać. `cat > plik` bez heredoca czeka na wejście.
