# Plan M1: szkielet, pipeline modelu i viewer 3D

**Cel M1:** pod publicznym URL na Vercel, na prawdziwym iPhonie, płynnie obraca się model kości
kończyny górnej. Dotknięcie kości pokazuje jej nazwę w PL/LA/EN. UI jest w PL/EN, oparty wyłącznie na tokenach.

**Założenie:** w M1 tylko **prawa** kończyna górna (meshe `*_R`). Lewa przez lustrzane odbicie w pipeline później,
jeśli uczelnie tego wymagają.

---

## M1.1 Szkielet repo + deploy ✅ *(2026-11-28, szpilki-app.vercel.app)*

- `git init`, Vite + React + TS strict, ESLint + Prettier, Vitest, struktura folderów z `CLAUDE.md`.
- `src/styles/tokens.css`: prymitywy + semantyczne, Tailwind v4 `@theme` podpięty pod tokeny, `data-theme="default"`.
- `src/i18n`: `pl.ts`, `en.ts` (typ `Messages`), provider, `useT()`, przełącznik języka UI zapisany w localStorage.
- Routing: `/` (Start: placeholder), `/viewer`, `/sources`, `/editor` tylko w DEV (lazy).
- `@vercel/analytics`, podpięcie repo do Vercel (preview dla każdej gałęzi).
- Skrypt `check:no-editor` + GitHub Actions: `typecheck`, `test`, `build`, `check:no-editor`.

**Gotowe, gdy:** URL z Vercel otwiera się na telefonie, przełącznik PL/EN działa, `/editor` daje 404 na produkcji,
a lokalnie pokazuje placeholder. CI jest zielone.

## M1.2 Schematy treści i walidator ✅ *(2026-11-28)*

- `src/core/content/schemas.ts` (Zod) dla Structure, Section, Source, Model3D, Plate2D, Pin.
- `src/core/content/validate.ts` (czysta funkcja) + `tools/content-check.ts` (CLI) → `npm run content:check`, także w CI.
- Słownik zmigrowany ze starego projektu od razu w całości (95 struktur PL/LA/EN) — `docs/migracja-ul-osteo.md`.
- Model testowy `public/models/humerus-test.glb` (BodyParts3D) + `content/models/humerus-test.json`;
  11 hotspotów ze starego projektu w `content/legacy/` do importu w M2.
- Źródła: na razie tylko BodyParts3D (dodajemy źródło, gdy pojawi się jego plik).

**Gotowe, gdy:** zepsuty JSON (duplikat ID, brak `la`, nieistniejąca struktura) failuje `content:check` z czytelnym komunikatem.

## M1.3 Pipeline modelu 3D ✅ *(2026-11-28, opis: `docs/pipeline.md`)*

- `tools/pipeline/`: `configs/*.json` → `blender_build.py` (Blender 5.2 headless) → `optimize.ts` (gltf-transform,
  Draco/Meshopt) → walidacja (`config.ts`) → `public/models` + `content/models`. Jedno polecenie: `npm run pipeline -- ul-osteo`.
- Obsługa `.stl .obj .glb .gltf .blend`, wybór połowy pary kości (`half`), lustro (`mirrorX`), decymacja, wyśrodkowanie.
- `ul-osteo`: **32 kości prawej kończyny górnej z BodyParts3D 4.0** (obojczyk, łopatka, ramienna, promieniowa, łokciowa,
  8 nadgarstka, śródręcze I–V, 14 paliczków) — 28 tys. trójkątów, 113 KB. Konfigurację generuje `tools/pipeline/bp3d-ul-osteo.ts`.

## M1.4 Viewer 3D ✅ *(2026-11-28 — przeglądarka 375 px + iPhone autora: OK dla samej kości ramiennej)*

- `src/three/ModelViewer.tsx`: Canvas R3F, `dpr={[1,2]}`, `frameloop="demand"`, OrbitControls (obrót, szczypanie
  z `zoomToCursor`, przesuwanie dwoma palcami).
- Wybór stuknięciem z tolerancją palca (`src/three/tapPick.ts`: punkt, potem pierścienie 7 i 14 px) — cienkie kości
  przedramienia i ręki mają na telefonie kilka pikseli szerokości.
  Kamera dopasowana do modelu (widok przedni), „Wyśrodkuj widok”; bez resetu przy zmianie rozmiaru (pasek adresu iOS).
- Draco z `public/draco/` (kopiowany z `three` przez `tools/sync-draco.mjs` przed `dev`/`build`, poza gitem).
- Kolory z tokenów (`--color-viewport-bg`, `--color-bone`, `--color-bone-highlight`) przez `readToken()`.
- Picking: drei `<Bvh firstHitOnly>` (three-mesh-bvh). Stuknięcie (≤ 6 px ruchu, jeden palec) zaznacza kość, w tło — odznacza;
  obrót i szczypanie nie zaznaczają.
- Panel nazw PL/LA/EN przez `resolveName` (`src/core/names.ts`: override → paczka → kanoniczna, brak EN → LA) + strona ciała.
- Utrata kontekstu WebGL → komunikat + „Wczytaj ponownie”; brak WebGL → komunikat.
- Treść w aplikacji: `src/content/bundle.ts` (`import.meta.glob` z `/content`, bez Zoda w bundlu).
- Podgląd ładowany leniwie: start 104 KB gzip, viewer (three + drei) 287 KB gzip osobno.

**Do zrobienia przez autora:** ponowny test na iPhonie z całą kończyną (32 kości) — płynność, trafianie w kości ręki.

## M1.5 Ekran „Źródła / Atrybucja”

- `/sources` generowany z `content/sources.json`: tytuł, autor, licencja, link, „zmodyfikowano” + link do repo z `.glb`.
- Link z ustawień/stopki.

## M1.6 Pomiar na telefonie

- Prosty overlay dev (`?perf=1`): fps, trójkąty, draw calls, czas ładowania i dekodowania Draco.
- Pomiar na iPhonie. Jeśli dekodowanie Draco trwa > 1,5 s, testujemy Meshopt (pipeline ma przełącznik) i wpisujemy wniosek
  do dziennika decyzji.

---

**Po M1:** `/editor` 3D (M2) korzysta bezpośrednio z viewera z M1.4 (picking + kamera).
