# Dział: mięśnie kończyny górnej (2026-11-30)

**Słownik:** `content/structures/ul-muscles.json` — 54 struktury, napisany od zera (w starym projekcie nie ma rozdziału
o mięśniach kończyny górnej); nazwy PL / LA (TA2) / EN, `refs.fma` z BodyParts3D (prawa strona). Plik edytowany ręcznie.

- Obręcz barkowa: m. naramienny (części obojczykowa, barkowa, grzebieniowa), nadgrzebieniowy, podgrzebieniowy,
  obły mniejszy i większy, podłopatkowy.
- Ramię: m. dwugłowy (głowa długa i krótka), kruczo-ramienny, ramienny, trójgłowy (trzy głowy), łokciowy.
- Przedramię: nawrotny obły (dwie głowy), zginacze nadgarstka i palców, dłoniowy długi, nawrotny czworoboczny,
  ramienno-promieniowy, prostowniki nadgarstka i palców, odwracacz, mięśnie kciuka i wskaziciela.
- Ręka: mięśnie kłębu i kłębika, przywodziciel kciuka (dwie głowy), glistowate, międzykostne dłoniowe i grzbietowe.
- Mięśnie wspólne z innymi działami: czworoboczny, równoległoboczne, dźwigacz łopatki — dział grzbietu;
  piersiowe, zębaty przedni, podobojczykowy — przyszły dział klatki piersiowej. Mięsień najszerszy grzbietu: brak
  w BodyParts3D. Mięśnie dłoni z przyrostkiem `-manus` (stopa ma swoje).

## Model i szpilki

- `ul-muscles.glb` — 48 mięśni prawej strony (pełna siatka) + kości kończyny górnej jako uproszczone tło.
  BodyParts3D 4.0, 111 tys. trójkątów, 429 KB (Draco).
- BodyParts3D: dwa pliki dla m. zginacza powierzchownego palców i m. prostownika łokciowego nadgarstka — wybrane pliki
  z pełną długością mięśnia; pojęcie „right flexor pollicis brevis” wskazuje plik po lewej (+X), więc wzięty jest plik
  prawy z pojęcia ogólnego.
- 47 szpilek „cały mięsień” (ujęcia z dowolnej strony), 13 z ukrytymi mięśniami powierzchownymi
  (np. zginacz głęboki palców → ukryty powierzchowny; odwracacz → ukryty ramienno-promieniowy).
- Bez szpilki: **m. prostownik palca małego** — cienki pasek między sąsiednimi prostownikami; do postawienia ręcznie.

## Do przeglądu

1. Nazwy PL — zgodność z nazewnictwem uczelni (np. „M. odwodziciel palca małego ręki”).
2. Ujęcia i ukryte mięśnie — klawiszem P w `/editor`.
