# Migracja: szkielet klatki piersiowej (2026-11-29)

**Źródło:** `C:\anatomia\content\anatomia\klatka-piersiowa\szkielet-klatki-piersiowej\` (stary projekt).
**Decyzje:** `tools/migrate/chapters/thorax-osteo.ts` · uruchomienie: `npx tsx tools/migrate/run.ts thorax-osteo`.
**Wynik:** `content/structures/thorax-osteo.json` — 43 struktury (PL/LA/EN). Żebra, chrząstki i ich cechy są **parzyste**,
mostek z częściami i otwory klatki — **nieparzyste** (nowa opcja migracji `unpaired`).

## Co zmieniono względem źródła

- **Pojedyncze żebra I–XII i chrząstki żebrowe I–VII** (nowe, z `refs.fma`) zamiast struktur grupowych
  „żebra prawdziwe / rzekome / wolne” i „chrząstki żebrowe”. PL: „Żebro VII”, LA: „Costa VII”, EN: „Seventh rib”.
- **Mostek** (`sternum`, nowy) jako całość; rękojeść, trzon i wyrostek mieczykowaty mają `partOf: sternum`
  i są osobnymi meshami (BodyParts3D ma trzy osobne części).
- **Struktury z innych rozdziałów** (nowa opcja migracji `borrowFrom`): głowa, guzek i kąt żebra (z rozdziału o kręgosłupie,
  gdzie pominięto je jako „klatka piersiowa”) oraz wcięcie szyjne mostka (z rozdziału o szyi; id `jugular-notch` →
  `incisura-jugularis-sterni`).
- **Cechy ogólne żebra** (głowa, szyjka, guzek, trzon, bruzda, kąt, grzebienie…) bez przypisania do jednej kości.
  Cechy żebra I (guzek m. pochyłego przedniego, bruzdy tętnicy i żyły podobojczykowej) mają `partOf: costa-i`.
  Wcięcia szyjne i obojczykowe należą do rękojeści, wcięcia żebrowe i kąt mostka — do mostka.
- **Pominięte (14):** 4 struktury grupowe, 8 więzadeł i błona mostka (warstwy — później), 1 ruch.
- **LA:** „Incisura clavicularis” → „Incisura clavicularis sterni”, „Incisurae costales” → „Incisurae costales sterni”.
  **EN:** „Manubrium” → „Manubrium of sternum”.

## Model i szpilki

- `thorax-osteo.glb` — prawe żebra I–XII, prawe chrząstki żebrowe I–VII, trzy części mostka oraz kręgi piersiowe Th1–Th12
  jako oparcie (struktury działu kręgosłupa — bez szpilek w tym dziale). BodyParts3D 4.0, 98 tys. trójkątów, 329 KB (Draco).
- BodyParts3D ma osobne chrząstki tylko dla żeber I–VII (VIII–X łączą się z chrząstką VII).
- 22 szpilki „na całej kości” (ujęcia automatyczne). Żebro jest łukiem — środek bryły otaczającej leży w pustce,
  więc szkice „cała kość” mają drugi zapas: celowanie w wierzchołek kości najbliższy środka ciężkości (`getMeshSurfacePoint`).

## Do przeglądu

1. Ujęcia szpilek na żebrach są bliskie — żeby policzyć żebra, student musi oddalić widok. Ewentualnie poprawić ujęcia
   klawiszem C w `/editor`.
2. Otwory klatki, łuk żebrowy i kąt mostka są w słowniku, ale szpilki na nich stawia autor (styk kilku kości).
3. Lewa połowa klatki (odbicie) — jeśli przyda się widok całej klatki.
