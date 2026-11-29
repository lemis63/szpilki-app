# Dział: osteologia czaszki (2026-11-29)

**Słownik:** `content/structures/skull-osteo.json` — 15 kości, napisany od zera (w starym projekcie nie ma rozdziału
o czaszce); nazwy PL / LA (TA2) / EN, `refs.fma` z BodyParts3D. Plik edytowany ręcznie (bez skryptu migracji).

- Nieparzyste: kość czołowa, potyliczna, klinowa, sitowa, lemiesz, żuchwa, kość gnykowa.
- Parzyste: kość ciemieniowa, skroniowa, szczęka, kość jarzmowa, nosowa, łzowa, podniebienna, małżowina nosowa dolna.
- Bez kosteczek słuchowych i zębów. Cechy kości (np. wyrostek sutkowaty, otwór wielki) — do dodania później.

## Model i szpilki

- `skull-osteo.glb` — 23 meshe: kości parzyste **z obu stron** (`_R` i `_L`; nowa opcja `left` w tabeli BodyParts3D),
  BodyParts3D 4.0, 90 tys. trójkątów, 305 KB (Draco). Kość gnykowa ma w BodyParts3D dwa identyczne pliki — wybrany jeden
  (opcja `file`). Kość sitowa to pojęcie „ethmoid”.
- 15 szpilek „na całej kości”, po jednej na kość (przy kościach z obu stron — prawa). 13 z ujęciem „z kontekstem”
  (cała czaszka w kadrze), kość podniebienna i małżowina nosowa dolna — ujęcie bliskie w jamie nosowej.
- Kości w głębi czaszki wymagały zmian w edytorze: test widoczności z „oknem” wokół szpilki (szpilka nie może wystawać
  przez szczelinę ani chować się w dołku) i szukanie punktu na próbkach z całej powierzchni kości (kość klinowa — od dołu).

## Do przeglądu

1. Ujęcia kości w jamie nosowej (sitowa, podniebienna, małżowina dolna) — klawiszem P w `/editor`.
2. Zapis PL „Kość sitowa” / LA „Os ethmoidale”, „Małżowina nosowa dolna” — zgodnie z nazewnictwem uczelni.
3. Cechy kości czaszki — osobny krok (słownik od zera).
