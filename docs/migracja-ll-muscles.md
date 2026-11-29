# Migracja: mięśnie kończyny dolnej (2026-11-29)

**Źródło:** `C:\anatomia\content\anatomia\konczyna-dolna\miesnie-konczyny-dolnej\` (stary projekt).
**Decyzje:** `tools/migrate/chapters/ll-muscles.ts` · uruchomienie: `npx tsx tools/migrate/run.ts ll-muscles`.
**Wynik:** `content/structures/ll-muscles.json` — 68 struktur (PL/LA/EN), wszystkie parzyste.

## Co zmieniono względem źródła

- **Tylko mięśnie** (nowa opcja migracji `keepTypes: ['muscle']`): 49 mięśni. Pominięto 174 pozycje — opisy przyczepów
  (typ „other”), ruchy, nerwy i tętnice (teoria albo przyszłe działy).
- **Części mięśni z osobnymi meshami w BodyParts3D** (19 nowych): głowa długa i krótka m. dwugłowego uda, m. lędźwiowy
  większy i m. biodrowy (części m. biodrowo-lędźwiowego), m. przywodziciel najmniejszy (część m. przywodziciela wielkiego),
  m. strzałkowy trzeci, m. brzuchaty łydki (rodzic głów), głowy m. zginacza krótkiego i m. przywodziciela palucha,
  mm. międzykostne podeszwowe I–III, mm. glistowate stopy (I–IV + grupa).
- Struktury nadrzędne bez meshy (m. czworogłowy uda, m. dwugłowy uda, m. biodrowo-lędźwiowy, m. brzuchaty łydki…) —
  części mają `partOf`; szpilki stoją na częściach.
- Id: głowy m. brzuchatego łydki po łacinie (`caput-mediale-musculi-gastrocnemii`), mięśnie palca małego z przyrostkiem
  `-pedis` (ręka będzie miała własne).

## Model i szpilki

- `ll-muscles.glb` — 57 mięśni (`tissue: muscle`, kolor `--color-muscle`) + kości prawej kończyny dolnej, kość krzyżowa
  i kręgi Th12–L5 jako tło (struktury innych działów, bez szpilek). BodyParts3D 4.0, 166 tys. trójkątów, 616 KB (Draco).
- **Brak w BodyParts3D:** m. prostownik krótki palców, m. czworoboczny podeszwy, mm. międzykostne grzbietowe — w słowniku
  bez modelu i bez szpilek.
- 57 szpilek „cały mięsień”. Szpilka leży na brzuścu mięśnia (całe okno wokół punktu na tym mięśniu, nie na granicy
  dwóch mięśni). 15 szpilek ma `hiddenMeshes` — mięśnie powierzchowne chowane przy szpilce na głębokim
  (np. obszerny pośredni → ukryty prosty uda; prostownik długi palucha → ukryte piszczelowy przedni i prostownik długi palców).

## Do przeglądu

1. Ujęcia i ukryte mięśnie — klawiszem P w `/editor` (podgląd chowa te same meshe co egzamin).
2. Szpilki m. piszczelowego tylnego i m. zginacza długiego palucha mogą stać na części ścięgnistej przy stopie.
3. Atlas nie ma jeszcze chowania warstw — mięśni głębokich nie da się w nim stuknąć.
