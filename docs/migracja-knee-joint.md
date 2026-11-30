# Migracja: staw kolanowy (2026-11-30)

**Źródło słownika:** stary projekt, `konczyna-dolna/stawy-konczyny-dolnej` (rozdział obejmuje staw kolanowy).
**Decyzje:** `tools/migrate/chapters/knee-joint.ts` · uruchomienie: `npx tsx tools/migrate/run.ts knee-joint`.
**Wynik:** `content/structures/knee-joint.json` — 16 struktur (PL/LA/EN), wszystkie parzyste.

- 14 struktur ze starego słownika: łąkotki, więzadło poprzeczne kolana, więzadła krzyżowe, więzadło rzepki, troczki rzepki,
  więzadła poboczne, więzadła podkolanowe skośne i łukowate, więzadła głowy strzałki.
- Nowe (2): torebka stawowa stawu kolanowego, więzadło podkolanowo-strzałkowe.

## Model i szpilki — pierwszy model z Z-Anatomy

- **BodyParts3D 4.0 nie ma więzadeł kolana** → źródło: Z-Anatomy (`Startup.blend`, CC BY-SA 4.0, modele pochodne
  BodyParts3D). Konfiguracja ręczna: `tools/pipeline/configs/knee-joint.json` (obiekty `.blend` po nazwach, np.
  `Anterior cruciate ligament.r`). Więzadło poboczne piszczelowe = część powierzchowna + głęboka (jeden mesh).
- Kości z Z-Anatomy, nie z BodyParts3D: oba źródła są przesunięte względem siebie (Y ≈ 10 cm, Z ≈ 6–7 cm), więc model
  działu musi pochodzić z jednego źródła.
- Pipeline (`blender_build.py`, import `.blend`): hierarchia obiektów-grup Z-Anatomy jest przeliczana i odpinana,
  dociągnięte obiekty pomocnicze usuwane, **modyfikatory stosowane** (więzadła to siatki z kilku trójkątów
  + wygładzanie i pogrubienie).
- Nowa tkanka `ligament` (kolor `--color-ligament`, materiał dwustronny); edytor traktuje ją jak mięśnie (szpilka na
  paśmie, można chować).
- `knee-joint.glb` — 4 kości + 16 więzadeł/łąkotek/torebka, 17 tys. trójkątów, 71 KB.
- 16 szpilek „cała struktura”, ujęcia bliskie (np. więzadło krzyżowe przednie z przodu w głębi stawu).

## Do przeglądu

1. Ujęcia — klawiszem P w `/editor`.
2. Licencja CC BY-SA: zmodyfikowany `knee-joint.glb` opublikować w osobnym repozytorium (CLAUDE.md → Źródła).
