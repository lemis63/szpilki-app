// Decyzje migracji: „Kości kończyny górnej” (stary projekt) → dział ul-osteo.
// Uruchomienie: npx tsx tools/migrate/run.ts ul-osteo · raport: docs/migracja-ul-osteo.md
import type { ChapterMigration } from '../migrateChapter';

/** Nowe, stałe id kości (łacińskie slugi, spójne z id cech kości). */
const BONE_ID: Record<string, string> = {
  'bone-clavicle': 'clavicula',
  'bone-scapula': 'scapula',
  'bone-humerus': 'humerus',
  'bone-radius': 'radius',
  'bone-ulna': 'ulna',
};

export const ulOsteo: ChapterMigration = {
  section: 'ul-osteo',
  src: 'C:/anatomia/content/anatomia/konczyna-gorna/kosci-konczyny-gornej',
  out: 'content/structures/ul-osteo.json',

  /** Struktury pomijane: grupowe (zakazane w nowym schemacie) albo spoza działu. */
  drop: {
    'bone-sternum': 'poza działem (był tylko celem połączeń stawowych)',
    'bone-carpals-proximal': 'struktura grupowa — pojedyncze kości nadgarstka są osobno',
    'bone-carpals-distal': 'struktura grupowa — pojedyncze kości nadgarstka są osobno',
    'bone-metacarpals': 'struktura grupowa',
    'bone-proximal-phalanges-hand': 'struktura grupowa — jest phalanx-proximalis-manus',
  },
  rename: BONE_ID,
  first: Object.keys(BONE_ID),

  /** Encja (lekcja) starego projektu → id kości, do której należą jej cechy. */
  entityBone: {
    clavicle: 'clavicula',
    scapula: 'scapula',
    humerus: 'humerus',
    radius: 'radius',
    ulna: 'ulna',
    carpals: undefined, // kości nadgarstka są samodzielnymi kośćmi
    metacarpals: undefined, // cechy ogólne (dowolna kość śródręcza)
    'phalanges-hand': undefined,
  },

  /** Cechy należące do konkretnej kości ręki (zamiast całej grupy). */
  partOfExtra: {
    'tuberculum-ossis-scaphoidei': 'os-scaphoideum',
    'tuberculum-ossis-trapezii': 'os-trapezium',
    'hamulus-ossis-hamati': 'os-hamatum',
    'tuberositas-phalangis-distalis-manus': 'phalanx-distalis-manus',
  },

  /** Poprawki łaciny (błędy w źródle). */
  laFix: {
    'crista-musculi-supinatoris': 'Crista musculi supinatoris', // było „supinatorii” (supinator → supinatoris)
  },

  /** EN wg TA2, z kością tam, gdzie termin bez kontekstu byłby niejednoznaczny na szpilce. */
  enFix: {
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
  },

  /** FMA (pojęcia niezależne od strony) z BodyParts3D 4.0; kości ręki I–V/paliczki: ul-osteo-hand-bones.json. */
  fma: {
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
  },
};
