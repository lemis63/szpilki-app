# Dział: staw biodrowy i więzadła miednicy (2026-12-07)

**Słownik:** `content/structures/hip-joint.json` — 14 struktur od zera (stary rozdział „Stawy kończyny dolnej” obejmował
tylko kolano); nazwy PL / LA (TA2) / EN. Plik edytowany ręcznie.

- Staw biodrowy: torebka stawowa, obrąbek panewki, więzadła biodrowo-udowe (część zstępująca + poprzeczna jako jeden
  mesh), łonowo-udowe, kulszowo-udowe, głowy kości udowej, poprzeczne panewki.
- Połączenia miednicy: błona zasłonowa, więzadła krzyżowo-guzowe, krzyżowo-kolcowe, biodrowo-lędźwiowe; spojenie
  łonowe — krążek międzyłonowy, więzadła łonowe górne i dolne (nieparzyste).
- Pominięte: strefa okrężna (w Z-Anatomy pusty obiekt), więzadło pachwinowe (jest w dziale mięśni brzucha),
  więzadła krzyżowo-biodrowe (brak w Z-Anatomy).

## Model i szpilki — w całości z Z-Anatomy

- Konfiguracja: `tools/pipeline/configs/hip-joint.json`. Tło: obie kości miedniczne i udowe, kość krzyżowa i guziczna, L5.
  Więzadła po prawej.
- Więzadła: siatki źródła z modyfikatorami (pogrubienie) bez decymacji + wygładzenie; **wypalone cienie** (zasięg 2 cm).
  140 tys. trójkątów, 624 KB.
- 14 szpilek „cała struktura”, ujęcia z dowolnej strony (więzadła krzyżowo-guzowe i -kolcowe są z tyłu); wszystkie
  widoczne z własnych ujęć. Obrąbek panewki po ukryciu torebki stawowej.

## Do przeglądu

1. Ujęcia — klawiszem P w `/editor` (szczególnie więzadło głowy kości udowej i więzadło poprzeczne panewki).
2. Licencja CC BY-SA: także ten `.glb` do publikacji w repozytorium modeli pochodnych.
