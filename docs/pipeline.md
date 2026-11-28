# Pipeline modeli 3D

```
tools/pipeline/configs/<modelId>.json   ← co budujemy (źródła, nazwy, budżety)
        │
        ▼  npm run pipeline -- <modelId>
Blender (headless, blender_build.py)    import → wybór połowy → skala do m → (lustro) → scalenie wierzchołków
        │                               → decymacja do targetTriangles → gładkie cieniowanie → nazwa → materiał "bone"
        │                               → wyśrodkowanie → eksport GLB (Y-up, bez UV)
        ▼
gltf-transform (optimize.ts)            dedup, prune, weld → Draco (domyślnie) | Meshopt | brak
        ▼
walidacja (config.ts)                   nazwy meshy == konfiguracja, budżet trójkątów i bajtów
        ▼
public/models/<modelId>.glb + content/models/<modelId>.json (meshes, contentHash)
```

Pliki wynikowe zapisywane są **dopiero po udanej walidacji**. Gdy model się zmienił, a wskazują go szpilki,
pipeline ostrzega — trzeba je sprawdzić w `/editor`.

## Uruchomienie

```powershell
npm run pipeline -- ul-osteo
npm run pipeline -- ul-osteo --compression=meshopt   # porównanie kompresji
npm run pipeline -- ul-osteo --keep-temp             # zostaw raw.glb i job.json do podglądu
npm run glb:inspect -- public/models/ul-osteo.glb
npm run content:check
```

- **Blender:** szukany w `C:/Program Files/Blender Foundation/Blender */` (najnowsza wersja) i w `/Applications/Blender.app`;
  inaczej ustaw `BLENDER_PATH`. Testowane na Blender 5.2.
- **Źródła:** `tools/pipeline/sources/` (poza gitem — duże pliki, licencje źródeł) lub katalog z `PIPELINE_SOURCES`.
  Ścieżki `source.file` w konfiguracji są względem tego katalogu.

## Konfiguracja

| Pole | Znaczenie |
|---|---|
| `modelId` | = nazwa pliku konfiguracji = id w `content/models` |
| `sourceIds` | id z `content/sources.json` (ekran atrybucji) |
| `compression` | `draco` (domyślnie) / `meshopt` / `none` |
| `import.scale` | skala do metrów (BodyParts3D: `0.001`) |
| `import.upAxis`, `forwardAxis` | osie źródła dla `.stl`/`.obj` (BodyParts3D: `Z`, `Y`) |
| `center` | `bounds` — środek całego modelu w (0,0,0) |
| `budget` | `maxTriangles` (300k), `maxBytes` (10 MB) |
| `meshes[].name` | `<structureId>_<L|R>` |
| `meshes[].source.file` | `.stl` `.obj` `.glb` `.gltf` `.blend` |
| `meshes[].source.objects` | dla `.blend`/`.glb`: nazwy obiektów (łączone w jeden mesh) |
| `meshes[].source.half` | `-X` / `+X` — zostaw części siatki po tej stronie X=0 (plik z parą kości) |
| `meshes[].targetTriangles` | cel decymacji (gdy źródło ma mniej — bez zmian) |
| `meshes[].mirrorX` | odbicie lustrzane (lewa z prawej); normalne są poprawiane |

## Konwencje układu współrzędnych

**Model wynikowy (glTF):** metry, **Y w górę**, przód ciała w stronę **+Z** (domyślna kamera z przodu widzi
widok przedni), **prawa strona ciała = −X** (jak u pacjenta stojącego twarzą do nas).

**BodyParts3D (źródło):** milimetry, Z w górę, przód ciała w stronę −Y, **prawa strona ciała = −X**.
Pliki BodyParts3D zawierają często **obie kości pary** — wybieraj stronę przez `half` (`-X` = prawa).
Ustalone 2026-11-28 na kości ramiennej: połowa −X po obrocie pokrywa się (±1,2 mm) z prawą kością ze starego
projektu, której punkty orientacyjne (głowa przyśrodkowo, dół wyrostka łokciowego z tyłu) potwierdzają stronę.

## Źródła danych

Dostępne lokalnie: `bodyparts3d/BodyParts3D_Humerus.stl` (obie kości ramienne; z Wikimedia Commons, CC BY-SA 2.1 JP).
Pozostałe kości kończyny górnej wymagają pobrania pełnego zestawu (BodyParts3D lub Z-Anatomy) — patrz `plan-M1.md`.
