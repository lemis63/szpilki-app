# Migracja: osteologia kończyny dolnej i miednicy (2026-11-28)

**Źródło:** `C:\anatomia\content\anatomia\konczyna-dolna\konczyna-dolna-i-miednica\` (stary projekt).
**Decyzje:** `tools/migrate/chapters/ll-osteo.ts` · uruchomienie: `npx tsx tools/migrate/run.ts ll-osteo`.
**Wynik:** `content/structures/ll-osteo.json` (165 struktur) + `content/structures/ll-osteo-foot-bones.json` (19) — każda z PL, LA i EN.

## Co zmieniono względem źródła

- **Dodano `os-coxae` (Kość miedniczna / Os coxae / Hip bone)** — w źródle były tylko części (biodrowa, łonowa, kulszowa),
  a BodyParts3D ma kość miedniczną jako jeden mesh. Kości biodrowa, łonowa i kulszowa mają `partOf: os-coxae`,
  a ich cechy — `partOf` swojej części (edytor pokazuje dla kliknięcia w kość miedniczną wszystkie poziomy).
- **Pominięte (6):** `bone-hip-contralateral` (pomocnicza), `bone-cuneiforms`, `bone-metatarsals`, `bone-metatarsals-4-5`,
  `bone-proximal-phalanges` (grupowe), `bone-cuneiform-lateral` (duplikat `os-cuneiforme-laterale`).
- **Kości stopy jako osobne struktury:** śródstopie I–V i 14 paliczków (paluch: bliższy, dalszy; palce II–V: bliższy,
  środkowy, dalszy) z `refs.fma`; ogólne cechy (`basis-ossis-metatarsi`, `phalanx-proximalis-pedis`…) zostają.
- **Id kości:** `bone-femur` → `femur`, `bone-ilium` → `os-ilium`, `bone-navicular` → `os-naviculare` itd.
- **Ujednoznacznione id (18)**, bo ogólne terminy występują też w innych działach (np. powierzchnia uchowata jest i na kości
  krzyżowej): `facies-auricularis` → `facies-auricularis-ossis-ilii`, `facies-patellaris` → `facies-patellaris-femoris`,
  `sulcus-malleolaris` → `sulcus-malleolaris-tibiae` … (pełna lista w pliku decyzji).
- **EN (17):** dopisana kość tam, gdzie termin bez kontekstu byłby niejednoznaczny (np. „Lunate surface of acetabulum”).
- **LA (2, do przeglądu):** brakujące nazwy powierzchni stawowych kości łódkowatej — konstrukcje opisowe
  „Facies articularis posterior/anterior ossis navicularis” (TA nie podaje osobnych terminów).
- `linea-spiralis` (w źródle nieprzypisana) → `partOf: femur`.

## Do przeglądu

1. Część łaciny bez dopełniacza kości (np. „Labium laterale”, „Facies superior”) — jak w kończynie górnej.
2. Nazwy PL paliczków stopy: „Paliczek bliższy palca II stopy” — sprawdzić z wymaganiami uczelni.

## Model i szpilki

- `ll-osteo.glb` — 31 kości prawej kończyny dolnej + prawa kość miedniczna, BodyParts3D 4.0 (CC BY 4.0),
  23,5 tys. trójkątów, 104 KB (Draco). Kość krzyżowa wejdzie z działem kręgosłupa.
- 31 szpilek „na całej kości” wygenerowanych w edytorze („Szkice: całe kości”) z ujęciem automatycznym —
  do przejrzenia; szpilki na cechach kości (165 struktur) stawia autor w `/editor`.
