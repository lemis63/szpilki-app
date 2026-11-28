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

## M1.3 Pipeline modelu 3D

```
tools/pipeline/
  configs/ul-osteo.json     # źródło, mapowanie obiekt źródłowy → nazwa mesha, budżet trójkątów
  blender_build.py          # blender -b -P: import, transformacje, skala (m), decymacja, nazwy, export .glb
  optimize.mjs              # gltf-transform: dedup, weld, (simplify), draco, metadane, contentHash
  validate.mjs              # nazwy meshy == meshes w Model3D, budżet MB/trójkątów
```

- Wejście: Z-Anatomy (`.blend`, nazwy TA2) lub BodyParts3D (OBJ per FMA). Wybór źródła w configu.
- Blender: zastosowanie transformacji, wspólny układ (Y-up, metry, początek układu przy stawie ramiennym),
  decymacja `Decimate` do budżetu per kość (np. ramienna 15k, paliczek 1,5k), łączenie podobiektów w 1 mesh na kość,
  nazwa `<id>_R`, jeden materiał bez tekstur.
- Wyjście: `public/models/ul-osteo.glb` + wpis `content/models/ul-osteo.json` (meshes, contentHash).
- Budżet: ≤ 10 MB, ≤ 300k trójkątów. `npm run pipeline -- ul-osteo` robi wszystko jednym poleceniem.

**Gotowe, gdy:** jedno polecenie produkuje `.glb`, który przechodzi `validate` i `content:check`.

## M1.4 Viewer 3D

- `src/three/Viewer.tsx`: Canvas R3F, `dpr={[1,2]}`, `frameloop="demand"`, OrbitControls (dotyk: obrót, pinch-zoom, pan dwoma palcami).
- Draco loader z `public/draco/`, ekran ładowania z postępem.
- Kolory z tokenów (`--viewport-bg`, `--bone-color`, `--bone-highlight`) przez `readToken()`.
- Picking: three-mesh-bvh. Tap (nie przeciągnięcie) podświetla kość i pokazuje panel z nazwami przez `resolveName`
  (na razie bez overrides).
- Obsługa `webglcontextlost` / `restored`.

**Gotowe, gdy:** na iPhonie obrót jest płynny (cel 60 fps, minimum 30), tap trafia w kość, a panel pokazuje PL/LA/EN.

## M1.5 Ekran „Źródła / Atrybucja”

- `/sources` generowany z `content/sources.json`: tytuł, autor, licencja, link, „zmodyfikowano” + link do repo z `.glb`.
- Link z ustawień/stopki.

## M1.6 Pomiar na telefonie

- Prosty overlay dev (`?perf=1`): fps, trójkąty, draw calls, czas ładowania i dekodowania Draco.
- Pomiar na iPhonie. Jeśli dekodowanie Draco trwa > 1,5 s, testujemy Meshopt (pipeline ma przełącznik) i wpisujemy wniosek
  do dziennika decyzji.

---

**Po M1:** `/editor` 3D (M2) korzysta bezpośrednio z viewera z M1.4 (picking + kamera).
