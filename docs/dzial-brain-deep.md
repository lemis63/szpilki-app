# Dział: mózgowie — pień, móżdżek, międzymózgowie i komory (2026-12-08)

**Słownik:** `content/structures/brain-deep.json` — 51 struktur od zera, nazwy PL / LA (TA2) / EN. Plik edytowany
ręcznie (generator jednorazowy).

- Pień mózgu: rdzeń przedłużony, piramida, oliwka, most, śródmózgowie, podstawa konaru mózgu, wzgórki górny i dolny,
  jądro czerwienne.
- Móżdżek — robak: języczek, płacik środkowy, szczyt, spadzistość, liść, guz, piramida, czopek, grudka.
- Móżdżek — półkula: skrzydło płacika środkowego, płaciki czworokątne przedni i tylny, półksiężycowate górny i dolny,
  smukły, dwubrzuścowy, migdałek, kłaczek, konar móżdżku górny.
- Międzymózgowie: wzgórze, podwzgórze, ciało suteczkowate, ciała kolankowate boczne i przyśrodkowe, skrzyżowanie
  i pasmo wzrokowe, szyszynka, uzdeczka, prążek rdzenny wzgórza, spoidło tylne.
- Kresomózgowie (głębokie): jądro ogoniaste, skorupa, gałka blada, ciało migdałowate, hipokamp, sklepienie, przegroda
  przezroczysta, spoidło przednie.
- Komory: boczna, trzecia, wodociąg śródmózgowia, czwarta.
- Brak w Z-Anatomy jako brył: konary móżdżku środkowy i dolny, istota czarna, zrost międzywzgórzowy.

## Model i szpilki — w całości z Z-Anatomy

- Konfiguracja: `tools/pipeline/configs/brain-deep.json`. Prawa połowa (przekrój pośrodkowy) — struktury nieparzyste
  (pień, robak, komory III i IV) jako prawa połowa albo cała bryła środkowa; ciało modzelowate z działu `brain-cortex`
  jako tło. Tkanka `nerve`, wygładzenie małych brył, **wypalone cienie** (zasięg 8 mm). 194 tys. trójkątów, 0,76 MB.
- 51 szpilek „cała struktura”; wszystkie widoczne z własnych ujęć (głębokie struktury z ukrytymi sąsiadami).

## Do przeglądu

1. Wszystko w jednym kolorze tkanki nerwowej — komory i jądra rozróżnia tylko szpilka; ewentualnie osobny token
   dla komór (płyn).
2. Ujęcia głębokich struktur (P w `/editor`).
3. Licencja CC BY-SA: także ten `.glb` do publikacji w repozytorium modeli pochodnych.
