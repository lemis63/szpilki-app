# Migracja: osteologia kończyny górnej (2026-11-28)

**Źródło:** `C:\anatomia\content\anatomia\konczyna-gorna\kosci-konczyny-gornej\` (stary projekt).
**Skrypt:** `npx tsx tools/migrate/legacy-ul-osteo.ts [katalog]` — wszystkie decyzje są w nim jawnie zapisane.
**Wynik:** `content/structures/ul-osteo.json` — **95 struktur**, każda z PL, LA i EN.

## Co przeniesiono, a co pominięto

| Ze starego projektu | Decyzja |
|---|---|
| `structures.json` — id + nazwy PL/LA/EN | ✅ przeniesione |
| `entities.json` — przypisanie cech do kości | ✅ jako `partOf` (cecha → kość) |
| notatki, „facts”, połączenia stawowe, todo, kolory, `chapter.json` | ❌ pominięte (aplikacja nie zawiera teorii) |
| `models/bodyparts3d-humerus.glb` | ✅ → `public/models/humerus-test.glb` (zmienione tylko nazwy węzła/materiału) |
| hotspoty z `bodyparts3d-humerus.model.json` (11 pkt) | ✅ → `content/legacy/humerus-test.hotspots.json` — do importu w edytorze (M2), **nie** są szpilkami |
| ryciny Sobotta 1909 (11 × webp + layers.json) | ⏳ zostają w źródle — wrócą w M8 (plansze 2D) |

## Pominięte struktury (5)

| id | powód |
|---|---|
| `bone-sternum` | poza działem — był tylko celem połączeń stawowych |
| `bone-carpals-proximal`, `bone-carpals-distal` | grupowe; 8 kości nadgarstka jest osobno |
| `bone-metacarpals` | grupowa |
| `bone-proximal-phalanges-hand` | grupowa; jest `phalanx-proximalis-manus` |

To były też jedyne 3 wpisy bez łaciny — po migracji braków LA nie ma.

## Zmiany względem źródła (25)

- **Id kości:** `bone-clavicle` → `clavicula`, `bone-scapula` → `scapula`, `bone-humerus` → `humerus`, `bone-radius` → `radius`, `bone-ulna` → `ulna`. Id cech kości bez zmian (zgodne z kluczami hotspotów).
- **Łacina (błąd w źródle):** `Crista musculi supinatorii` → `Crista musculi supinatoris`.
- **EN:** wszystkie 95 struktur miało już EN — **nie było braków do uzupełnienia**. Ujednolicono 19 nazw wg angielskich terminów TA2, dopisując kość tam, gdzie termin bez kontekstu byłby niejednoznaczny jako samodzielna odpowiedź na szpilce (konwencja, którą źródło stosowało już np. dla kości ramiennej):
  `Superior/Medial/Lateral border` → `… of scapula`, `Superior/Lateral/Inferior angle` → `… of scapula`,
  `Anatomical/Surgical neck` → `… of humerus`, `Greater/Lesser tubercle` → `… of humerus`,
  `Lateral/Medial epicondyle` → `… of humerus`, `Articular facet of head` → `… of head of radius`,
  `Trochlear/Radial notch` → `… of ulna`, `Proximal/Middle/Distal phalanx` → `… of hand`,
  `Tuberosity of distal phalanx` → `… of hand`.

## Do decyzji / przeglądu (nic nie zmieniałem)

1. **Niespójna łacina — dopełniacz kości.** Część nazw ma kość (`Tuberculum majus humeri`, `Caput radii`), część nie (`Collum anatomicum`, `Epicondylus lateralis`, `Margo medialis`, `Incisura radialis`, `Margo anterior`…). Na szpilce odpowiedź stoi bez kontekstu, więc `Margo medialis` jest niejednoznaczne. Propozycja: dopisać dopełniacz wszędzie, gdzie TA podaje termin w kontekście kości (np. `Margo medialis humeri`). To samo dotyczy PL (`Szyjka anatomiczna`, `Wcięcie promieniowe`).
2. **Cechy ogólne śródręcza i paliczków** (`Basis ossis metacarpi`, `Phalanx proximalis`…) nie wskazują konkretnej kości (I–V, palec). Wystarczą na start, ale jeśli uczelnie pytają „podstawa III kości śródręcza”, trzeba będzie dodać kości I–V jako osobne struktury.
3. **`ossa-sesamoidea-manus` (Trzeszczki ręki)** to liczba mnoga — pojedyncza szpilka wskaże jedną trzeszczkę. Rozważyć `Os sesamoideum` / „Trzeszczka”.
4. **`tuberositas-pronatoria`** nie jest terminem TA (nazwa zwyczajowa) — zostaje, ale bez odwołania do TA2.
5. **`refs.ta2` / `refs.fma` nie są wypełnione** — nie wpisuję numerów identyfikatorów TA2/FMA z pamięci; do uzupełnienia z oficjalnej listy, gdy będzie potrzebne (np. do mapowania meshy Z-Anatomy).
6. Wszystkie struktury mają `paired: true` (kończyna górna jest parzysta).

## Model testowy kości ramiennej

`public/models/humerus-test.glb` — BodyParts3D, prawa kość ramienna: 3 734 trójkąty, 91 KB, bez tekstur,
metry, Y w górę, wyśrodkowana (długość 30,7 cm). Mesh `humerus_R`. Oznaczony `approximate: true` (geometria
uproszczona) — służy do budowy viewera (M1.4) i edytora (M2); docelowy model działu powstanie w pipeline (M1.3).
