# Dział: płuca i drzewo oskrzelowe (2026-12-08)

**Słownik:** `content/structures/lungs.json` — 25 struktur od zera, nazwy PL / LA (TA2) / EN. Plik edytowany ręcznie
(generator jednorazowy).

- Płaty: górny, środkowy i dolny płuca prawego; górny i dolny płuca lewego.
- Oskrzela płatowe: górne i dolne (obie strony), pośrednie i płatowe środkowe (prawe).
- Oskrzela segmentowe B I–B X: szczytowe, tylne (prawe), szczytowo-tylne (lewe), przednie, boczne i przyśrodkowe
  (prawe), języczkowe górne i dolne (lewe), górne, podstawne przyśrodkowe, przednie, boczne i tylne (obie strony).
- Tętnice płatowe prawe: górna, środkowa, dolna (lewe w Z-Anatomy tylko jako etykiety).
- **Wspólne z działem serca** (`heart-mediastinum.json`, dopisany dział `lungs`): tchawica, oskrzela główne, tętnice
  płucne, żyły płucne górne i dolne — 5 szpilek w modelu płuc.
- Pominięte: segmenty płuc, szczeliny, wnęka i powierzchnie płuca (w Z-Anatomy tylko etykiety — do ręcznych szpilek),
  opłucna (powłoka zasłaniająca całość), tętnice i żyły segmentowe, węzły chłonne.

## Model i szpilki — w całości z Z-Anatomy

- **Nowe pole mesha `thin`** (konfiguracja pipeline → `content/models/*.json`): cienkie rurki z krzywych (oskrzela,
  naczynia). Edytor nie wymaga dla nich „okna” wokół punktu w całości na meshu — tak jak dla tętnic i żył.
- Płaty jako `organ`, wygładzone (subdivide 1); przy szpilkach oskrzeli płaty są chowane.
- Konfiguracja: `tools/pipeline/configs/lungs.json`, **wypalone cienie** (zasięg 1,5 cm). 266 tys. trójkątów, 1,03 MB.
- 30 szpilek „cała struktura”; wszystkie widoczne z własnych ujęć.

## Do przeglądu

1. Ujęcia oskrzeli segmentowych (P w `/editor`) — czy po ukryciu płatów widać, które to oskrzele.
2. Licencja CC BY-SA: także ten `.glb` do publikacji w repozytorium modeli pochodnych.
