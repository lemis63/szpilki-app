# Dział: mięśnie głowy (2026-11-30)

**Słownik:** `content/structures/head-muscles.json` — 27 struktur od zera (brak rozdziału w starym projekcie);
nazwy PL / LA (TA2) / EN. Plik edytowany ręcznie.

- Mięśnie żucia: żwacz (część powierzchowna + głęboka jako jeden mesh), skroniowy, skrzydłowy boczny (obie głowy),
  skrzydłowy przyśrodkowy.
- Mięśnie wyrazowe: brzuśce czołowy i potyliczny m. potyliczno-czołowego, czepiec ścięgnisty (nieparzysty), skroniowo-
  ciemieniowy, podłużny nosa, marszczący brwi, okrężny oka (część oczodołowa i powiekowa osobno), nosowy, obniżacz
  przegrody nosa, dźwigacze wargi górnej (+ skrzydła nosa), jarzmowe większy i mniejszy, dźwigacz kąta ust, śmiechowy,
  obniżacze kąta ust i wargi dolnej, bródkowy, okrężny ust.
- Staw skroniowo-żuchwowy: krążek stawowy, więzadła klinowo-żuchwowe i rylcowo-żuchwowe.
- **Brak m. policzkowego** — Z-Anatomy go nie ma (do uzupełnienia, jeśli znajdzie się źródło). Platysma jest w dziale szyi.

## Model i szpilki — w całości z Z-Anatomy

- Konfiguracja: `tools/pipeline/configs/head-muscles.json` (generator jednorazowy, obiekty `.blend` po nazwach).
- Tło: pełna czaszka bez zębów (obie strony), mięśnie i więzadła tylko po prawej.
- Wygładzenie (`subdivide`) małych siatek, limity dla gęstych (skroniowy, czepiec), **wypalone cienie** (`bakeAO`,
  zasięg 1,5 cm — twarz ma drobniejszą rzeźbę niż brzuch). 226 tys. trójkątów, 1,3 MB.
- 26 szpilek „cała struktura”, ujęcia „z przodu lub z prawej”; wszystkie widoczne z własnych ujęć. Warstwy:
  skrzydłowy boczny po ukryciu śmiechowego, skrzydłowy przyśrodkowy po ukryciu skroniowego, marszczący brwi po ukryciu
  części oczodołowej m. okrężnego oka, obniżacz przegrody nosa po ukryciu m. okrężnego ust.

## Do przeglądu

1. Ujęcia — klawiszem P w `/editor` (szczególnie mięśnie skrzydłowe i więzadła stawu).
2. Więzadło klinowo-żuchwowe — bez szpilki (automat nie znalazł widocznego punktu), postawić ręcznie.
3. Licencja CC BY-SA: także ten `.glb` do publikacji w repozytorium modeli pochodnych.
