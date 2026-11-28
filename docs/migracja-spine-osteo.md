# Migracja: osteologia kręgosłupa (2026-11-28)

**Źródło:** `C:\anatomia\content\anatomia\kregoslup\kosci-kregoslupa\` (stary projekt).
**Decyzje:** `tools/migrate/chapters/spine-osteo.ts` · uruchomienie: `npx tsx tools/migrate/run.ts spine-osteo`.
**Wynik:** `content/structures/spine-osteo.json` — 83 struktury (PL/LA/EN), wszystkie **nieparzyste** (`paired: false`).

## Co zmieniono względem źródła

- **Pojedyncze kręgi jako struktury:** C3–C6, Th1–Th12, L1–L5 (nowe, z `refs.fma`) + kość krzyżowa (nowa).
  Atlas (C1), obrotnik (C2) i „Kręg wystający (C7)” są ze starego słownika. PL: „Kręg piersiowy Th5”, LA: „Vertebra thoracica V”,
  EN: „Fifth thoracic vertebra (T5)”.
- **Cechy ogólne** (trzon kręgu, otwór kręgowy, wyrostki: kolczysty, poprzeczny, stawowe; otwór wyrostka poprzecznego)
  nie są przypisane do jednej kości — występują na wielu kręgach. Edytor pokazuje je przy każdym kręgu.
  Cechy specyficzne mają kość: atlas (łuki, guzki, dołek zęba…), obrotnik (ząb…), kość krzyżowa (grzebienie, otwory, przylądek).
- **Pominięte (39):** krzywizny (lordozy/kifozy — nie do wskazania szpilką), krążek międzykręgowy i jego części,
  16 więzadeł i 7 ruchów (warstwy/teoria — później), kość potyliczna i otwór wielki (czaszka), żebra i ich cechy (klatka),
  3 struktury grupowe (kręgi szyjne/piersiowe/lędźwiowe — kręgi są osobno).
- **EN:** „Promontory” → „Sacral promontory”, „Pedicle” → „Pedicle of vertebral arch”.

## Model i szpilki

- `spine-osteo.glb` — 24 kręgi (C1–L5) + kość krzyżowa, BodyParts3D 4.0, 66 tys. trójkątów, 241 KB (Draco).
  Meshe kości nieparzystych nazywają się jak struktura, bez przyrostka strony (np. `os-sacrum`).
- **Brak kości guzicznej w BodyParts3D 4.0** — struktura `os-coccygis` (z cechami) jest w słowniku, ale bez modelu
  nie ma na niej szpilek (do uzupełnienia np. z Z-Anatomy).
- 25 szpilek „na całej kości” (ujęcia automatyczne) — do przejrzenia; szpilki na cechach stawia autor w `/editor`.

## Do przeglądu

1. Zapis PL: „Th” dla kręgów piersiowych (część podręczników używa „T”).
2. Krążki międzykręgowe są w BodyParts3D — mogą wejść do modelu razem z warstwami.
