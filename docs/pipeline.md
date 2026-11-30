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
| `meshes[].name` | `<structureId>_<L|R>`; kość nieparzysta (kręg, kość krzyżowa): samo `<structureId>` |
| `meshes[].source.file` | `.stl` `.obj` `.glb` `.gltf` `.blend` |
| `meshes[].source.objects` | dla `.blend`/`.glb`: nazwy obiektów (łączone w jeden mesh) |
| `meshes[].source.half` | `-X` / `+X` — zostaw części siatki po tej stronie X=0 (plik z parą kości) |
| `meshes[].targetTriangles` | cel decymacji (gdy źródło ma mniej — bez zmian) |
| `meshes[].side` | `L`/`R`; brak = kość nieparzysta |
| `meshes[].mirrorX` | odbicie lustrzane (lewa z prawej); normalne są poprawiane |

## Konwencje układu współrzędnych

**Model wynikowy (glTF):** metry, **Y w górę**, przód ciała w stronę **+Z** (domyślna kamera z przodu widzi
widok przedni), **prawa strona ciała = −X** (jak u pacjenta stojącego twarzą do nas).

**BodyParts3D (źródło):** milimetry, Z w górę, przód ciała w stronę −Y, **prawa strona ciała = −X**.
Ustalone 2026-11-28 na kości ramiennej (punkty orientacyjne: głowa przyśrodkowo, dół wyrostka łokciowego z tyłu)
i potwierdzone w BodyParts3D 4.0: plik „Right humerus” (FJ3368) leży po −X. Pliki z parą kości (np. STL z Wikimedii)
dzielisz przez `half` (`-X` = prawa); w wydaniu 4.0 każda strona jest osobnym plikiem.

## Źródła danych

**BodyParts3D 4.0** (CC BY 4.0, porównanie źródeł: `docs/zrodla-3d.md`) w `<źródła>/bodyparts3d/4.0/`:

```powershell
# pobranie (≈137 MB) — raz, do katalogu poza gitem
$B = "https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST"
New-Item -ItemType Directory -Force tools/pipeline/sources/bodyparts3d/4.0
foreach ($f in "isa_parts_list_e.txt","isa_element_parts.txt","isa_BP3D_4.0_obj_99.zip") { curl.exe -L -o "tools/pipeline/sources/bodyparts3d/4.0/$f" "$B/$f" }
```

Konfigurację modelu generuje `npx tsx tools/pipeline/bp3d-config.ts <model>` (`ul-osteo`, `ll-osteo`): tabela kość → pojęcie FMA
w `tools/pipeline/bp3d/tables.ts` (pojęcie z „right” = 1 plik; pojęcie ogólne z 2 plikami = wybór po −X), wypakowanie
potrzebnych `FJ*.obj` do `4.0/obj/`, zapis `configs/<model>.json`. Potem `npm run pipeline -- <model>`.

**Nowy dział 3D (kości):** 1) decyzje migracji w `tools/migrate/chapters/<dział>.ts` + `run.ts`, 2) dział w `content/sections.json`,
3) tabela kości w `bp3d/tables.ts`, 4) `bp3d-config.ts` + `npm run pipeline`, 5) `modelIds` działu, 6) szpilki w `/editor`
(„Szkice: całe kości” + szpilki na cechach). Kości-oparcia z innego działu (np. kręgi przy żebrach) mogą być w modelu —
szkice „cała kość” obejmują tylko struktury z `sectionIds` danego działu.
Wiersz tabeli może mieć opcje: `{ left: '<pojęcie lewej kości>' }` — drugi mesh `_L` (czaszka: obie strony),
`{ file: 'FJ…' }` — wybór pliku, gdy pojęcie ma kilka (np. duplikaty kości gnykowej), `{ reduce: true }` — decymacja do liczby z tabeli (kości tła w działach mięśni), `{ tissue: 'muscle' }` — mesh
mięśnia (kolor mięśni w viewerze; dział mięśni ma kości jako tło — np. `LL_BONES` z mniejszą liczbą trójkątów).

Uwaga o jakości: `obj_99` = 99% redukcji wielokątów (jedyny poziom w wydaniu 4.0) — dlatego `bp3d-config` **nie decymuje
dodatkowo**: liczba trójkątów z tabeli działa jako minimum, a mesh dostaje pełną siatkę źródła (od 2026-11-29). Dokładniejsze
siatki ma tylko wydanie 3.0 (`BodyParts3D_3.0_obj_95.zip`, 547 MB) — nie używamy (decyzja autora).
Po przebudowie modelu: `/editor` → „Sprawdź widoczność” (szpilki niewidoczne z własnego ujęcia).

Kości ręki mają 110–750 trójkątów,
promieniowa 672, łokciowa 834 — wystarcza do szpilek na całych kościach i dużych cechach; drobne cechy
(np. wyrostki rylcowate) mogą być mało wyraźne — do oceny przy stawianiu szpilek w M2.

## Z-Anatomy (drugie źródło, CC BY-SA 4.0)

Dla struktur, których nie ma w BodyParts3D 4.0 (więzadła, mięśnie brzucha i głowy, m. najszerszy grzbietu).

```powershell
# pobranie (≈87 MB) — raz, poza gitem; skryptów z archiwum nie uruchamiamy
New-Item -ItemType Directory -Force tools/pipeline/sources/z-anatomy/download
curl.exe -L -o tools/pipeline/sources/z-anatomy/download/Z-Anatomy.zip "https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/master/Z-Anatomy.zip"
# z archiwum potrzebny tylko Z-Anatomy/Startup.blend (307 MB) → tools/pipeline/sources/z-anatomy/Startup.blend
```

- Układ: metry, Z w górę, przód −Y, prawa strona `.r` po −X — jak BodyParts3D po imporcie, ale **przesunięty**
  (Y ≈ 10 cm, Z ≈ 6–7 cm): model działu bierzemy w całości z jednego źródła (kości też z Z-Anatomy).
- Konfiguracja: `source: { file: 'z-anatomy/Startup.blend', objects: ['Femur.r'] }`, `import.scale: 1`. Kilka obiektów
  w `objects` łączy się w jeden mesh. Nazwy obiektów: listing w Blenderze (`--disable-autoexec`).
- Import `.blend` stosuje modyfikatory (więzadła = kilka trójkątów + wygładzanie i pogrubienie) i odpina obiekty
  od grup Z-Anatomy z zachowaniem położenia.
- Każdy model z Z-Anatomy ma `sourceIds: ['z-anatomy', 'bodyparts3d']`; zmodyfikowane `.glb` publikujemy na CC BY-SA.
- Siatki Z-Anatomy są kanciaste: `subdivide: 1` przy meshu (wygładzenie, ×4 trójkąty), a `bakeAO: true` (+ `aoDistance`)
  w konfiguracji modelu wypala w Cycles okluzję otoczenia do kolorów wierzchołków (`COLOR_0`) — cienie w szczelinach
  bez kosztu na telefonie. Viewer mnoży kolor tkanki przez te kolory. Kości pieczone razem, każda tkanka miękka osobno
  (z sobą i kośćmi) — można ją chować, więc nie może przyciemniać tego, co leży pod nią.
