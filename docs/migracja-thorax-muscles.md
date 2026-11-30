# Migracja: mięśnie klatki piersiowej i przepona (2026-11-30)

**Źródło:** stary projekt, `klatka-piersiowa/` — rozdziały „Mięśnie powierzchowne klatki” (4 mięśnie) i „Przepona”
(części przepony). Rozdział „Mięśnie ściany klatki” ma tylko opisy (bez struktur) — mięśnie ściany dodane od zera.
**Decyzje:** `tools/migrate/chapters/thorax-muscles.ts` · uruchomienie: `npx tsx tools/migrate/run.ts thorax-muscles`.
**Wynik:** `content/structures/thorax-muscles.json` — 19 struktur (PL/LA/EN).

## Co zmieniono względem źródła

- Id bez przedrostka `m-` (`pectoralis-major`…); części przepony z sufiksem `-diaphragmatis`, łacina z dopełniaczem.
- **Nowe:** trzy części m. piersiowego większego, mm. międzyżebrowe zewnętrzne / wewnętrzne / najgłębsze, mm. podżebrowe,
  m. poprzeczny klatki piersiowej, przepona (całość, rodzic części).
- Przepona i jej części są **nieparzyste**; odnogi należą do części lędźwiowej.

## Model i szpilki

- `thorax-muscles.glb` — 11 mięśni (prawa strona) + przepona (całość) + kości tła: mostek, żebra i chrząstki **z obu stron**
  (oparcie przepony), Th1–L3, prawy obojczyk, łopatka i kość ramienna. BodyParts3D 4.0, 194 tys. trójkątów, 665 KB.
- Bardzo gęste siatki źródła (międzyżebrowe 90–100 tys., przepona 69 tys., zębaty przedni 49 tys.) zdecymowane do 20–25 tys.
  (opcja `reduce`) — reszta w pełnym detalu.
- **Brak w BodyParts3D:** mm. podżebrowe. Części przepony nie mają osobnych meshy — w słowniku, szpilki na nich ręcznie.
- 11 szpilek: przepona (od dołu), mięśnie piersiowe i zębaty przedni, międzyżebrowe (najgłębsze po ukryciu wewnętrznych),
  poprzeczny klatki piersiowej od środka klatki; m. piersiowy mniejszy od przodu po ukryciu części mostkowo-żebrowej
  m. piersiowego większego (edytor: „Ujęcia od: z przodu”).

## Do przeglądu

1. Szpilki na częściach przepony (mostkowa, żebrowa, lędźwiowa, odnogi, środek ścięgnisty) — ręcznie w `/editor`.
2. Ujęcia — klawiszem P w `/editor`.
