# Migracja: mięśnie szyi (2026-11-30)

**Źródło:** stary projekt, `szyja/okolica-przednia` (główny) + `szyja/okolica-boczna` (pochyłe, tylny brzeg m. MOS).
**Decyzje:** `tools/migrate/chapters/neck-muscles.ts` · uruchomienie: `npx tsx tools/migrate/run.ts neck-muscles`.
**Wynik:** `content/structures/neck-muscles.json` — 27 struktur (PL/LA/EN), wszystkie parzyste.

## Co zmieniono względem źródła

- **Tylko mięśnie i ich części** (`keepTypes: ['muscle', 'muscle-part']`). Pominięto trójkąty szyi (encje), nerwy,
  naczynia, narządy, gruczoły i węzły chłonne.
- Pominięte, bo są w innych działach: m. czworoboczny (i jego przedni brzeg), m. płatowaty głowy, m. dźwigacz łopatki,
  m. półkolcowy głowy (dział grzbietu), pierwszy ząb m. zębatego przedniego (klatka).
- Id po łacinie (`sternocleidomastoideus`, `digastricus`…), brzuśce i brzegi jako części (`partOf`).
- **Uzupełniona łacina** (brak w starym słowniku): m. dwubrzuścowy, łopatkowo-gnykowy, rylcowo-gnykowy, gnykowo-językowy,
  mostkowo-tarczowy, zwieracze gardła, brzegi mięśni.
- **Nowe (6):** zwieracz górny gardła, m. bródkowo-gnykowy, m. szeroki szyi (platysma), m. długi głowy, m. prosty przedni
  i boczny głowy — osobne meshe w BodyParts3D.

## Model i szpilki

- `neck-muscles.glb` — 21 mięśni prawej strony (pełna siatka) + kości tła uproszczone: żuchwa, kość gnykowa, potyliczna,
  skroniowa, klinowa, szczęka, kręgi C1–Th2, rękojeść mostka, żebra I–II, obojczyk, łopatka. 123 tys. trójkątów, 428 KB.
- BodyParts3D: dwa pliki „right digastric” to brzuśce (FJ1556 przedni, FJ1579 tylny); „right middle pharyngeal
  constrictor” wskazuje plik po lewej (+X) — wzięty plik prawy z pojęcia ogólnego. M. długi szyi pominięty (części tylko
  w wersji lewej). Brzegi mięśni nie mają meshy — szpilki na nich ręcznie.
- 21 szpilek, **ujęcia z przodu lub z prawej** (nowa opcja edytora: model ma tylko prawą połowę szyi bez krtani
  i tchawicy — od strony przyśrodkowej widać by mięśnie „od środka”). 4 szpilki z ukrytymi mięśniami (m.in. m. szeroki szyi).

## Do przeglądu

1. Szpilki na brzegach m. MOS i m. żuchwowo-gnykowego oraz na trójkątach szyi — ręcznie w `/editor`.
2. Ujęcia — klawiszem P w `/editor`.
