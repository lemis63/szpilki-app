# Dział: staw skokowy i więzadła stopy (2026-12-07)

**Słownik:** `content/structures/ankle-foot-joints.json` — 24 struktury od zera, nazwy PL / LA (TA2) / EN. Plik edytowany
ręcznie (generator jednorazowy).

- Więzozrost piszczelowo-strzałkowy: błona międzykostna goleni, więzadła piszczelowo-strzałkowe przednie i tylne
  (tylne razem z więzadłem poprzecznym jako jeden mesh).
- Staw skokowo-goleniowy: więzadło przyśrodkowe (trójgraniaste) jako trzy osobne części — piszczelowo-łódkowa,
  piszczelowo-piętowa, piszczelowo-skokowa tylna; więzadła skokowo-strzałkowe przednie i tylne, piętowo-strzałkowe.
- Staw skokowy dolny i skokowo-piętowo-łódkowy: więzadła skokowo-piętowe międzykostne, boczne, przyśrodkowe;
  skokowo-łódkowe; piętowo-łódkowe podeszwowe.
- Staw poprzeczny stępu i podeszwa: więzadło rozdwojone (obie części jako jeden mesh), piętowo-sześcienne grzbietowe
  i podeszwowe, podeszwowe długie, rozcięgno podeszwowe.
- Troczki: górny i dolny prostowników, zginaczy, górny i dolny mięśni strzałkowych.
- Pominięte: część piszczelowo-skokowa przednia więzadła trójgraniastego (brak w Z-Anatomy), torebka stawowa
  (brak w Z-Anatomy), więzadła skokowo-piętowe przednie/tylne (poza TA), ścięgno piętowe (to mięsień).

## Model i szpilki — w całości z Z-Anatomy

- Konfiguracja: `tools/pipeline/configs/ankle-foot-joints.json`. Tło: prawa piszczel, strzałka i wszystkie kości stopy
  (bez trzeszczek). Więzadła po prawej, z modyfikatorami + wygładzenie; **wypalone cienie** (zasięg 1,5 cm).
  183 tys. trójkątów, 1 MB.
- 24 szpilki „cała struktura”, ujęcia z dowolnej strony; wszystkie widoczne z własnych ujęć.

## Do przeglądu

1. Ujęcia — klawiszem P w `/editor` (małe więzadła stawu skokowego są pokazane z bliska).
2. Licencja CC BY-SA: także ten `.glb` do publikacji w repozytorium modeli pochodnych.
