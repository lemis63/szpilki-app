# Źródła modeli 3D: Z-Anatomy vs BodyParts3D (sprawdzone 2026-11-28)

| | **BodyParts3D 4.0** (DBCLS) | **Z-Anatomy** |
|---|---|---|
| Licencja | **CC BY 4.0** (od 2025-02-27; wcześniej CC BY-SA 2.1 JP) | **CC BY-SA 4.0** + atrybucja BodyParts3D |
| Konsekwencja | wystarczy atrybucja; nasze `.glb` nie muszą być na tej samej licencji | zmodyfikowane modele muszą być CC BY-SA (planowaliśmy to i tak) |
| Pochodzenie geometrii | oryginał (model dorosłego mężczyzny) | **pochodna BodyParts3D** („derived from BodyParts3D”); zmian w kościach nie opisano |
| Pobranie | `isa_BP3D_4.0_obj_99.zip` — **136 MB** (OBJ, cały organizm) + tabele `isa_element_parts.txt` (1,1 MB), `isa_parts_list_e.txt` | `Z-Anatomy.zip` — **82,7 MB** (szablon Blendera z całym atlasem) z GitHuba; alternatywnie `SkeletalSystem100.fbx` 39,4 MB (repo aplikacji, ostatni commit 2024-12) |
| Format | OBJ, 1 plik = 1 element anatomiczny | `.blend` (Blender) / FBX |
| Kości kończyny górnej | **każda osobno i osobno dla strony**: right/left humerus, radius, ulna, scapula, clavicle; 8 kości nadgarstka, I–V kość śródręcza, paliczki palców | prawdopodobnie osobno (atlas pełny) — **niezweryfikowane** bez pobrania |
| Identyfikatory | **FMA** (np. FMA23130 = right humerus) → pasuje do `refs.fma` w naszym schemacie | nazwy łacińskie **TA2** (repo ma `TA2.csv`) — konwencja nazw obiektów/stron niezweryfikowana |
| Aktywność | stabilne archiwum instytucji (wydanie 4.0) | aktywne: ostatni commit w repo modeli 2026-11-27 |
| Uwagi | `_99` = 99% redukcji wielokątów (jedyny dostępny poziom) | części atlasu mają licencje **NC** (ucho wewnętrzne, nerka) — nie dotyczą kości, ale nie wolno ich brać |

Open3DModel (anatomytool.org, dalsze ulepszenie Z-Anatomy) — **niedostępne**: domena jest zaparkowana.

## Rekomendacja

**Kości (M1–M3): BodyParts3D 4.0.** Oryginalna geometria, prostsza licencja (CC BY 4.0), każda kość i strona w osobnym pliku
z identyfikatorem FMA — pipeline czyta OBJ bez zmian (`half` niepotrzebne, strona wynika z pliku), a `refs.fma` wypełnimy automatycznie.
Nasz obecny STL kości ramiennej (z Wikimedia, starsza wersja, CC BY-SA 2.1 JP) zastąpimy plikiem z wydania 4.0.

**Z-Anatomy: później** — przy mięśniach/więzadłach (spójny atlas w Blenderze, nazwy TA2) albo jeśli porównanie pokaże,
że poprawiono geometrię kości. Do sprawdzenia po pobraniu: konwencja nazw (np. `.r/.l`), czy atlas ma etykiety cech kości
(mogłyby posłużyć jako punkty startowe szpilek).

## Źródła

- BodyParts3D — pobieranie: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- BodyParts3D — licencja: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- BodyParts3D — README: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html
- Z-Anatomy — modele: https://github.com/Z-Anatomy/Models-of-human-anatomy
- Z-Anatomy — aplikacja (FBX): https://github.com/LluisV/Z-Anatomy
- Wymagana atrybucja BodyParts3D: „BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International”
