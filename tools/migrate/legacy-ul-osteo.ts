// Migracja słownika „Kości kończyny górnej” ze starego projektu do nowego schematu.
// Użycie: npx tsx tools/migrate/legacy-ul-osteo.ts [katalog-źródłowy]
// Wynik: content/structures/ul-osteo.json (nadpisywany). Raport decyzji: docs/migracja-ul-osteo.md.
//
// Ze starego formatu bierzemy WYŁĄCZNIE id + nazwy PL/LA/EN. Notatki, „facts”, ryciny i todo
// są pomijane (aplikacja nie zawiera teorii — zob. CLAUDE.md).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { structuresFile, type Structure } from '../../src/core/content/schemas';

const SRC = process.argv[2] ?? 'C:/anatomia/content/anatomia/konczyna-gorna/kosci-konczyny-gornej';
const OUT = 'content/structures/ul-osteo.json';
const SECTION = 'ul-osteo';

interface LegacyStructure {
  id: string;
  names: { pl: string; la?: string; en?: string };
  type: 'bone' | 'bone-part';
}
interface LegacyEntity {
  id: string;
  names: { pl: string; la?: string; en?: string };
  facts: { landmarks: string[] };
}

// ── Decyzje migracji ───────────────────────────────────────────────────

/** Struktury pomijane: grupowe (zakazane w nowym schemacie) albo spoza działu. */
const DROP: Record<string, string> = {
  'bone-sternum': 'poza działem (był tylko celem połączeń stawowych)',
  'bone-carpals-proximal': 'struktura grupowa — pojedyncze kości nadgarstka są osobno',
  'bone-carpals-distal': 'struktura grupowa — pojedyncze kości nadgarstka są osobno',
  'bone-metacarpals': 'struktura grupowa',
  'bone-proximal-phalanges-hand': 'struktura grupowa — jest phalanx-proximalis-manus',
};

/** Nowe, stałe id kości (łacińskie slugi, spójne z id cech kości). */
const BONE_ID: Record<string, string> = {
  'bone-clavicle': 'clavicula',
  'bone-scapula': 'scapula',
  'bone-humerus': 'humerus',
  'bone-radius': 'radius',
  'bone-ulna': 'ulna',
};

/** Encja (lekcja) starego projektu → id kości, do której należą jej cechy. */
const ENTITY_BONE: Record<string, string | undefined> = {
  clavicle: 'clavicula',
  scapula: 'scapula',
  humerus: 'humerus',
  radius: 'radius',
  ulna: 'ulna',
  carpals: undefined, // kości nadgarstka są samodzielnymi kośćmi
  metacarpals: undefined, // cechy ogólne (dowolna kość śródręcza)
  'phalanges-hand': undefined,
};

/** Cechy należące do konkretnej kości ręki (zamiast całej grupy). */
const PART_OF_EXTRA: Record<string, string> = {
  'tuberculum-ossis-scaphoidei': 'os-scaphoideum',
  'tuberculum-ossis-trapezii': 'os-trapezium',
  'hamulus-ossis-hamati': 'os-hamatum',
  'tuberositas-phalangis-distalis-manus': 'phalanx-distalis-manus',
};

/**
 * Identyfikatory FMA (pojęcia niezależne od strony) z BodyParts3D 4.0 isa_parts_list_e.txt.
 * Kości ręki I–V i paliczki poszczególnych palców są w content/structures/ul-osteo-hand-bones.json.
 */
const FMA: Record<string, string> = {
  clavicula: 'FMA13321',
  scapula: 'FMA13394',
  humerus: 'FMA13303',
  radius: 'FMA23463',
  ulna: 'FMA23466',
  'os-scaphoideum': 'FMA23709',
  'os-lunatum': 'FMA23712',
  'os-triquetrum': 'FMA23715',
  'os-pisiforme': 'FMA23718',
  'os-trapezium': 'FMA23721',
  'os-trapezoideum': 'FMA23724',
  'os-capitatum': 'FMA23727',
  'os-hamatum': 'FMA23730',
};

/** Poprawki łaciny (błędy w źródle). */
const LA_FIX: Record<string, string> = {
  'crista-musculi-supinatoris': 'Crista musculi supinatoris', // było „supinatorii” (supinator → supinatoris)
};

/**
 * EN wg angielskich odpowiedników TA2, uzupełnione o kość tam, gdzie termin TA2 bez kontekstu
 * byłby niejednoznaczny jako samodzielna odpowiedź na szpilce (np. „Superior border” → czego?).
 */
const EN_TA2: Record<string, string> = {
  'margo-superior-scapulae': 'Superior border of scapula',
  'margo-medialis-scapulae': 'Medial border of scapula',
  'margo-lateralis-scapulae': 'Lateral border of scapula',
  'angulus-superior-scapulae': 'Superior angle of scapula',
  'angulus-lateralis-scapulae': 'Lateral angle of scapula',
  'angulus-inferior-scapulae': 'Inferior angle of scapula',
  'collum-anatomicum-humeri': 'Anatomical neck of humerus',
  'tuberculum-majus-humeri': 'Greater tubercle of humerus',
  'tuberculum-minus-humeri': 'Lesser tubercle of humerus',
  'collum-chirurgicum-humeri': 'Surgical neck of humerus',
  'epicondylus-lateralis-humeri': 'Lateral epicondyle of humerus',
  'epicondylus-medialis-humeri': 'Medial epicondyle of humerus',
  'fovea-articularis-capitis-radii': 'Articular facet of head of radius',
  'incisura-trochlearis': 'Trochlear notch of ulna',
  'incisura-radialis-ulnae': 'Radial notch of ulna',
  'phalanx-proximalis-manus': 'Proximal phalanx of hand',
  'phalanx-media-manus': 'Middle phalanx of hand',
  'phalanx-distalis-manus': 'Distal phalanx of hand',
  'tuberositas-phalangis-distalis-manus': 'Tuberosity of distal phalanx of hand',
};

// ── Migracja ───────────────────────────────────────────────────────────

const legacy = JSON.parse(readFileSync(join(SRC, 'structures.json'), 'utf8')) as LegacyStructure[];
const entities = JSON.parse(readFileSync(join(SRC, 'entities.json'), 'utf8')) as LegacyEntity[];
const legacyById = new Map(legacy.map((s) => [s.id, s]));

const partOf = new Map<string, string>(Object.entries(PART_OF_EXTRA));
const order: string[] = Object.keys(BONE_ID); // najpierw kości, potem cechy w kolejności lekcji
for (const e of entities) {
  if (!(e.id in ENTITY_BONE)) throw new Error(`Nieznana encja „${e.id}” — dopisz ją do ENTITY_BONE`);
  const bone = ENTITY_BONE[e.id];
  for (const id of e.facts.landmarks) {
    order.push(id);
    if (bone && !partOf.has(id)) partOf.set(id, bone);
  }
}
for (const s of legacy) if (!order.includes(s.id) && !(s.id in DROP)) order.push(s.id);

const changes: string[] = [];
const out: Structure[] = [];
for (const legacyId of order) {
  if (legacyId in DROP) continue;
  const src = legacyById.get(legacyId);
  if (!src) throw new Error(`Brak struktury „${legacyId}” w structures.json`);

  const id = BONE_ID[legacyId] ?? legacyId;
  const la = LA_FIX[legacyId] ?? src.names.la;
  const en = EN_TA2[legacyId] ?? src.names.en;
  if (!la) throw new Error(`Brak łaciny dla „${legacyId}” — dodaj do LA_FIX albo DROP`);
  if (la !== src.names.la) changes.push(`LA  ${id}: „${src.names.la}” → „${la}”`);
  if (en !== src.names.en) changes.push(`EN  ${id}: „${src.names.en ?? '—'}” → „${en}”`);
  if (id !== legacyId) changes.push(`ID  ${legacyId} → ${id}`);

  const parent = partOf.get(legacyId);
  out.push({
    id,
    names: { pl: src.names.pl, la, ...(en ? { en } : {}) },
    sectionIds: [SECTION],
    ...(parent ? { partOf: parent } : {}),
    paired: true,
    ...(FMA[id] ? { refs: { fma: FMA[id] } } : {}),
  });
}

const parsed = structuresFile.parse(out); // twarda walidacja przed zapisem
writeFileSync(OUT, JSON.stringify(parsed, null, 2) + '\n');

console.log(`✓ Zapisano ${parsed.length} struktur → ${OUT}`);
console.log(`  Pominięto ${Object.keys(DROP).length}: ${Object.keys(DROP).join(', ')}`);
console.log(`  Bez EN: ${parsed.filter((s) => !s.names.en).length}`);
console.log(`  Zmiany względem źródła (${changes.length}):\n    ${changes.join('\n    ')}`);
