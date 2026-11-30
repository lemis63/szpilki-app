# Edytor szpilek (`/editor`, tylko lokalnie)

```powershell
npm run dev
```
Otwórz http://localhost:5173/editor (na produkcji ta trasa nie istnieje).

## Stawianie szpilki

1. **Klik w kość** — punkt szpilki (dokładnie tam, gdzie kliknięto; bez tolerancji palca). Kolejny klik przesuwa punkt.
2. **Struktura** — lista pokazuje najpierw trafioną kość i jej części na każdym poziomie (np. kość miedniczna → kość biodrowa →
   grzebień biodrowy); wyszukiwarka działa po PL/LA/EN, bez polskich znaków.
3. **Ujęcie**:
   - **C** — zapisz bieżący widok kamery (ustaw go myszą: obrót, kółko = przybliżenie do kursora, prawy przycisk = przesunięcie),
   - **A** — ujęcie automatyczne: wzdłuż normalnej powierzchni, a gdy punkt zasłania inna kość — pierwszy widoczny z kilku kierunków.
4. **P** — „Podgląd jak student”: przelot do ujęcia, tylko ta szpilka, bez podświetlenia kości. P ponownie = powrót.
5. **Zapisz szpilkę** — walidacja jak `npm run content:check` (cała treść), zapis do `content/pins/<dział>.json`
   (posortowane po id). Błędy walidacji widać w panelu; plik nie jest wtedy zmieniany.

**Esc** zamyka szkic. Istniejącą szpilkę otwierasz z listy „Szpilki działu” (przelot do jej ujęcia); można ją przesunąć,
zmienić strukturę/ujęcie albo usunąć.

## Wybór działu i szkice automatyczne

Dział wybierasz listą u góry panelu (adres `/editor?section=<dział>`).
**„Szkice: całe kości”** tworzy kolejkę szpilek „na całej kości” dla każdej kości modelu, która jeszcze takiej nie ma:
punkt = pierwsze trafienie promienia w środek kości z kilku kierunków, ujęcie automatyczne (bez zasłonięcia, z wolnym
„oknem” wokół szpilki). Gdy tak się nie da (żebro, kość w głębi czaszki), punkt na samej kości albo próbki z całej
powierzchni. Jedna szpilka na kość — przy kościach z obu stron prawa.
Mięśnie: szpilka musi leżeć na brzuścu (całe okno wokół punktu na tym mięśniu). Mięsień głęboki dostaje ujęcie, w którym
trzeba schować najmniej mięśni powierzchownych — zapisują się w szpilce (`hiddenMeshes`); podgląd (P) chowa je jak egzamin.
W dużym dziale mięśni liczenie trwa do ~1 min (karta w tym czasie nie odpowiada).
„Ujęcia od: dowolnie / z tyłu / z przodu” — ogranicza ujęcia automatyczne (szkice i ujęcia z kontekstem) do jednej strony
ciała; mięśnie grzbietu: „z tyłu”; modele z samą prawą połową bez narządów (szyja): „z przodu lub z prawej”.
**„Zapisz wszystkie”** zapisuje bieżący szkic i całą kolejkę naraz (tylko kompletne szkice).

**„Ujęcia z kontekstem”** przelicza ujęcia istniejących szpilek „na całej kości”: kamera dalej (skala całego modelu),
cel lekko przesunięty ku środkowi modelu (szpilka zostaje blisko środka kadru także na wąskim ekranie telefonu) — w kadrze są sąsiednie kości (np. żeby policzyć żebra). Szpilka,
dla której żadne takie ujęcie nie pokazuje punktu, zostaje bez zmian. Szkice idą do kolejki: sprawdź (P) i „Zapisz wszystkie”.

## Import hotspotów

„Importuj hotspoty” tworzy szkice z `content/legacy/*.hotspots.json` (punkty ze starego projektu) z ujęciem automatycznym
i pomija struktury, które mają już szpilkę na tej kości. Po każdym „Zapisz” wczytuje się następny szkic z kolejki.

## Po pracy

`content/pins/*.json` to zwykłe pliki w repo — przejrzyj diff i zrób commit. Model ma się nie zmieniać pod szpilkami:
pipeline ostrzega, gdy przebudowany model wskazują istniejące szpilki.

## Pod spodem

- UI: `src/editor/` (logika z testami: `pinLogic.ts`), zapis: `tools/editor-plugin.ts` (plugin Vite, `apply: 'serve'`).
- Szpilka 3D: `src/three/PinMarker.tsx` (stały rozmiar na ekranie), ujęcia: `src/core/camera.ts`.
- Współrzędne punktu i kamery są w układzie modelu (metry, Y w górę, przód → +Z, prawa strona ciała → −X).
