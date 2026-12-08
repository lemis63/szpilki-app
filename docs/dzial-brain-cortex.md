# Dział: mózgowie — płaty, zakręty i bruzdy (2026-12-08)

**Słownik:** `content/structures/brain-cortex.json` — 50 struktur od zera, nazwy PL / LA (TA2) / EN. Plik edytowany
ręcznie (generator jednorazowy). Kora prawej półkuli wg podziału Z-Anatomy (zakręty i bruzdy jako osobne bryły).

- Płat czołowy: zakręty czołowe górny i środkowy, trzy części zakrętu czołowego dolnego (wieczkowa, trójkątna,
  oczodołowa), przedśrodkowy, płacik okołośrodkowy, zakręt prosty, zakręty oczodołowe; bruzdy czołowe górna i dolna,
  przedśrodkowa, węchowa, oczodołowe.
- Bruzdy międzypłatowe: środkowa, boczna (z gałęziami przednimi), ciemieniowo-potyliczna, poboczna.
- Płat ciemieniowy: zakręt zaśrodkowy, płacik ciemieniowy górny, zakręty nadbrzeżny i kątowy, przedklinek; bruzdy
  zaśrodkowa, śródciemieniowa, podciemieniowa.
- Płat potyliczny: klinek, zakręt językowaty, zakręty potyliczne górne / boczny / dolny, biegun potyliczny; bruzdy
  ostrogowa, potyliczna poprzeczna, księżycowata.
- Płat skroniowy: zakręty skroniowe górny (z płaszczyzną skroniową), poprzeczne, środkowy, dolny, biegun skroniowy,
  zakręty potyliczno-skroniowy boczny i przyhipokampowy; bruzdy skroniowe górna i dolna, potyliczno-skroniowa.
- Płat limbiczny i wyspa: zakręt obręczy, bruzda obręczy (część brzeżna), wyspa, bruzda okólna wyspy; ciało modzelowate.
- Pominięte drobne bruzdy bez nazw w TA (np. bruzda Jensena, potyliczna przednia).

## Model i szpilki — w całości z Z-Anatomy

- Nowa tkanka `nerve` (schemat treści, pipeline, viewer) z kolorem `--color-nerve` w `tokens.css`.
- Konfiguracja: `tools/pipeline/configs/brain-cortex.json`. Tylko prawa półkula (widać też powierzchnię przyśrodkową),
  bez istoty białej; wygładzenie + **wypalone cienie** (zasięg 1 cm). 294 tys. trójkątów (blisko budżetu 300 tys.),
  1,6 MB.
- 50 szpilek „cała struktura”, ujęcia z dowolnej strony; wszystkie widoczne z własnych ujęć. Bruzdy (dno bruzdy jako
  osobna bryła) pokazywane z ukrytymi sąsiednimi zakrętami.

## Do przeglądu

1. Ujęcia bruzd — klawiszem P w `/editor`: czy pokazanie dna bruzdy po ukryciu zakrętów jest czytelne, czy lepiej
   szpilka na krawędzi bruzdy bez chowania.
2. Licencja CC BY-SA: także ten `.glb` do publikacji w repozytorium modeli pochodnych.
3. Kolejne części OUN (pień, móżdżek, międzymózgowie, komory) — osobny dział.
