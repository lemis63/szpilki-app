# Migracja: mięśnie grzbietu (2026-11-30)

**Źródło:** `C:\anatomia\content\anatomia\kregoslup\miesnie-grzbietu\` (stary projekt) + 4 mięśnie z rozdziałów o szyi.
**Decyzje:** `tools/migrate/chapters/back-muscles.ts` · uruchomienie: `npx tsx tools/migrate/run.ts back-muscles`.
**Wynik:** `content/structures/back-muscles.json` — 38 struktur (PL/LA/EN), wszystkie parzyste.

## Co zmieniono względem źródła

- **Tylko mięśnie** (`keepTypes: ['muscle']`): 24 mięśnie. Pominięto 103 pozycje — przyczepy (wyrostki, kresy, żebra),
  więzadła, ruchy, nerwy i tętnice.
- **Z rozdziałów o szyi** (nowa opcja migracji `include` + `borrowFrom`): m. czworoboczny, m. dźwigacz łopatki,
  m. płatowaty głowy, m. półkolcowy głowy — encje grzbietu je opisują, ale słownik grzbietu ich nie zawierał.
- **Nowe (10):** m. prostownik grzbietu (rodzic biodrowo-żebrowych, najdłuższych i kolcowych), trzy części m. czworobocznego,
  m. półkolcowy szyi, mm. skręcające szyi i lędźwi, mm. międzykolcowe klatki piersiowej, mm. międzypoprzeczne boczne
  i przyśrodkowe lędźwi — wszystkie jako osobne meshe w BodyParts3D.

## Model i szpilki

- `back-muscles.glb` — 31 mięśni prawej strony (pełna siatka) + kości tła uproszczone (nowa opcja tabeli `reduce`):
  kręgosłup C1–kość krzyżowa, prawe żebra, łopatka, obojczyk, kość ramienna, kość miedniczna, potyliczna, skroniowa.
  BodyParts3D 4.0, 237 tys. trójkątów, 803 KB (Draco).
- **Brak w BodyParts3D 4.0:** m. najszerszy grzbietu (!), m. wielodzielny, m. kolcowy szyi, mm. międzykolcowe szyi,
  mm. skręcające klatki piersiowej — w słowniku bez modelu i bez szpilek.
- 30 szpilek „cały mięsień”, **ujęcia od tyłu** (nowy wybór w edytorze „Ujęcia od: z tyłu”), 19 z ukrytymi mięśniami
  powierzchownymi (np. m. skręcające szyi: ukryte m. czworoboczny, płatowaty głowy i półkolcowy głowy).
- Bez szpilki: **mm. dźwigacze żeber krótkie** — zasłaniają je żebra i wyrostki poprzeczne (kości nie są chowane);
  do postawienia ręcznie albo przy warstwach z kością.

## Do przeglądu

1. Ujęcia i ukryte mięśnie — klawiszem P w `/editor` (podgląd chowa te same meshe co egzamin).
2. M. najszerszy grzbietu — ewentualnie z innego źródła (Z-Anatomy).
