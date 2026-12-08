# Dział: serce i śródpiersie (2026-12-08)

**Słownik:** `content/structures/heart-mediastinum.json` — 44 struktury od zera, nazwy PL / LA (TA2) / EN. Plik edytowany
ręcznie (generator jednorazowy).

- Jamy serca: przedsionki prawy i lewy, komory prawa i lewa.
- Zastawki: płatki przegrodowy i tylny zastawki trójdzielnej, tylny zastawki mitralnej (przedniego brak w Z-Anatomy),
  trzy płatki półksiężycowate zastawki pnia płucnego, trzy płatki zastawki aorty (wieńcowe prawy i lewy, niewieńcowy).
- Mięśnie brodawkowate: przedni, tylny i przegrodowy komory prawej, tylny komory lewej.
- Naczynia serca: tętnice wieńcowe prawa i lewa, gałęzie międzykomorowa przednia i okalająca; zatoka wieńcowa,
  żyły sercowe wielka i średnia, żyła tylna komory lewej.
- Wielkie naczynia: aorta wstępująca, łuk aorty, aorta piersiowa, pień ramienno-głowowy, tętnice szyjne wspólne
  i podobojczykowe (obie strony), pień płucny, tętnice płucne, żyły płucne górne i dolne, żyły główne górna i dolna,
  ramienno-głowowe, podobojczykowe, nieparzysta, nieparzysta krótka.
- Tchawica, oskrzela główne, grasica.
- Pominięte: przełyk (w Z-Anatomy krzywa z modyfikatorem w cyklu zależności — po konwersji 0 trójkątów), płuca
  (osobny dział), worek osierdziowy (brak bryły).

## Model i szpilki — w całości z Z-Anatomy

- **Pipeline:** krzywe Z-Anatomy (naczynia, oskrzela) są teraz zamieniane na mesh (`blender_build.py`).
- **Nowe tkanki:** `artery`, `vein`, `organ` (tokeny `--color-artery`, `--color-vein`, `--color-organ`). Ściany serca
  jako `organ` (kontrast z czerwonymi tętnicami wieńcowymi). Krążenie płucne w konwencji atlasów: pień i tętnice płucne
  niebieskie, żyły płucne czerwone.
- **Edytor:** dla tętnic i żył nie wymagamy „okna” wokół punktu w całości na naczyniu (cienkie rurki) — inaczej szkice
  naczyń wieńcowych nie znajdowały punktu.
- Konfiguracja: `tools/pipeline/configs/heart-mediastinum.json`. Wygładzenie naczyń i małych brył, **wypalone cienie**
  (zasięg 1,5 cm). 253 tys. trójkątów, 1,07 MB.
- 44 szpilki „cała struktura”; wszystkie widoczne z własnych ujęć (zastawki i mięśnie brodawkowate z ukrytymi ścianami).

## Do przeglądu

1. Ujęcia zastawek i mięśni brodawkowatych (P w `/editor`) — czy widok po ukryciu ściany jest czytelny.
2. Licencja CC BY-SA: także ten `.glb` do publikacji w repozytorium modeli pochodnych.
