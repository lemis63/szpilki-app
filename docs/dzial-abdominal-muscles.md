# Dział: mięśnie brzucha (2026-11-30)

**Słownik:** `content/structures/abdominal-muscles.json` — 10 struktur od zera (brak rozdziału w starym projekcie);
nazwy PL / LA (TA2) / EN. Plik edytowany ręcznie.

- Mięśnie: prosty brzucha (+ smugi ścięgniste), skośny zewnętrzny i wewnętrzny, poprzeczny, piramidowy, czworoboczny lędźwi.
- Pasma: kresa biała (nieparzysta), więzadło pachwinowe, pochewka m. prostego brzucha (bez meshu — w Z-Anatomy brak).

## Model i szpilki — w całości z Z-Anatomy

- BodyParts3D 4.0 ma z tych mięśni tylko skośny zewnętrzny, więc model pochodzi z Z-Anatomy (kości też — źródła są
  przesunięte). Konfiguracja: `tools/pipeline/configs/abdominal-muscles.json`.
- Tło: trzon mostka i wyrostek mieczykowaty, prawe żebra V–XII z chrząstkami V–VII, kręgi Th10–L5, kość krzyżowa,
  **kość guziczna** (pierwszy raz w aplikacji — BodyParts3D jej nie ma), prawa kość miedniczna.
- Wygładzenie (`subdivide`) dla małych siatek, gęste mięśnie z limitem 12–15 tys. trójkątów, **wypalone cienie**
  (`bakeAO`, zasięg 3 cm). 167 tys. trójkątów, 911 KB.
- 8 szpilek, ujęcia „z przodu lub z prawej” (model ma prawą połowę bez narządów). Skośny wewnętrzny po ukryciu
  zewnętrznego, poprzeczny po ukryciu obu skośnych.

## Do przeglądu

1. Ujęcia — klawiszem P w `/editor`; smugi ścięgniste i pochewka m. prostego — szpilki ręcznie.
2. Licencja CC BY-SA: także ten `.glb` do publikacji w repozytorium modeli pochodnych.
