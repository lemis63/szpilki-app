// Decyzje migracji: „Kończyna dolna i miednica” (stary projekt) → dział ll-osteo.
// Uruchomienie: npx tsx tools/migrate/run.ts ll-osteo · raport: docs/migracja-ll-osteo.md
import type { ChapterMigration } from '../migrateChapter';

/** Kości: stare id → nowe łacińskie slugi. */
const BONE_ID: Record<string, string> = {
  'bone-ilium': 'os-ilium',
  'bone-ischium': 'os-ischii',
  'bone-pubis': 'os-pubis',
  'bone-femur': 'femur',
  'bone-patella': 'patella',
  'bone-tibia': 'tibia',
  'bone-fibula': 'fibula',
  'bone-talus': 'talus',
  'bone-calcaneus': 'calcaneus',
  'bone-navicular': 'os-naviculare',
  'bone-cuboid': 'os-cuboideum',
};

/**
 * Ogólne id, które w innych działach znaczą co innego (np. powierzchnia uchowata jest też na kości krzyżowej) —
 * dostają kość w identyfikatorze, żeby id były unikalne w całej aplikacji.
 */
const DISAMBIGUATE: Record<string, string> = {
  'facies-auricularis': 'facies-auricularis-ossis-ilii',
  'labium-externum': 'labium-externum-cristae-iliacae',
  'linea-intermedia': 'linea-intermedia-cristae-iliacae',
  'labium-internum': 'labium-internum-cristae-iliacae',
  'linea-arcuata': 'linea-arcuata-ossis-ilii',
  'facies-lunata': 'facies-lunata-acetabuli',
  'facies-symphysialis': 'facies-symphysialis-ossis-pubis',
  'facies-poplitea': 'facies-poplitea-femoris',
  'facies-patellaris': 'facies-patellaris-femoris',
  'linea-intercondylaris': 'linea-intercondylaris-femoris',
  'fossa-intercondylaris': 'fossa-intercondylaris-femoris',
  'linea-pectinea': 'linea-pectinea-femoris',
  'linea-spiralis': 'linea-spiralis-femoris',
  'eminentia-intercondylaris': 'eminentia-intercondylaris-tibiae',
  'sulcus-malleolaris': 'sulcus-malleolaris-tibiae',
  'incisura-fibularis': 'incisura-fibularis-tibiae',
  'facies-malleolaris-lateralis': 'facies-malleolaris-lateralis-tali',
  'facies-malleolaris-medialis': 'facies-malleolaris-medialis-tali',
};

export const llOsteo: ChapterMigration = {
  section: 'll-osteo',
  src: 'C:/anatomia/content/anatomia/konczyna-dolna/konczyna-dolna-i-miednica',
  out: 'content/structures/ll-osteo.json',

  drop: {
    'bone-hip-contralateral': 'pomocnicza (cel połączenia stawowego), nie struktura do wskazania',
    'bone-cuneiforms': 'struktura grupowa — trzy kości klinowate są osobno',
    'bone-cuneiform-lateral': 'duplikat os-cuneiforme-laterale',
    'bone-metatarsals': 'struktura grupowa — kości śródstopia I–V są osobno (ll-osteo-foot-bones.json)',
    'bone-metatarsals-4-5': 'struktura grupowa',
    'bone-proximal-phalanges': 'struktura grupowa — paliczki poszczególnych palców są osobno',
  },
  rename: { ...BONE_ID, ...DISAMBIGUATE },
  first: Object.keys(BONE_ID),

  /** Brak w starym słowniku: cała kość miedniczna (BodyParts3D ma ją jako jeden mesh). */
  extra: [
    { id: 'os-coxae', names: { pl: 'Kość miedniczna', la: 'Os coxae', en: 'Hip bone' }, fma: 'FMA16585' },
  ],

  entityBone: {
    'hip-bone': 'os-coxae',
    ilium: 'os-ilium',
    pubis: 'os-pubis',
    ischium: 'os-ischii',
    femur: 'femur',
    patella: 'patella',
    tibia: 'tibia',
    fibula: 'fibula',
    talus: 'talus',
    calcaneus: 'calcaneus',
    navicular: 'os-naviculare',
    cuneiforms: undefined, // kości klinowate są samodzielnymi kośćmi
    cuboid: 'os-cuboideum',
    metatarsals: undefined, // cechy ogólne (dowolna kość śródstopia)
    phalanges: undefined,
  },

  partOfExtra: {
    'bone-ilium': 'os-coxae',
    'bone-pubis': 'os-coxae',
    'bone-ischium': 'os-coxae',
    'linea-spiralis': 'femur', // w źródle nieprzypisana
    'tuberositas-ossis-metatarsi-quinti': 'os-metatarsi-v',
    'tuberositas-phalangis-distalis-pedis': 'phalanx-distalis-pedis',
  },

  /** Brakująca łacina (konstrukcje opisowe — do przeglądu; TA nie podaje osobnych terminów). */
  laFix: {
    'facies-articularis-posterior-navicularis': 'Facies articularis posterior ossis navicularis',
    'facies-articularis-anterior-navicularis': 'Facies articularis anterior ossis navicularis',
  },

  /** EN z kością tam, gdzie termin bez kontekstu byłby niejednoznaczny na szpilce. */
  enFix: {
    'facies-lunata': 'Lunate surface of acetabulum',
    'facies-auricularis': 'Auricular surface of ilium',
    'linea-arcuata': 'Arcuate line of ilium',
    'facies-symphysialis': 'Symphysial surface of pubis',
    'facies-poplitea': 'Popliteal surface of femur',
    'facies-patellaris': 'Patellar surface of femur',
    'linea-intercondylaris': 'Intercondylar line of femur',
    'fossa-intercondylaris': 'Intercondylar fossa of femur',
    'linea-pectinea': 'Pectineal line of femur',
    'linea-spiralis': 'Spiral line of femur',
    'eminentia-intercondylaris': 'Intercondylar eminence of tibia',
    'facies-articularis-fibularis-tibiae': 'Fibular articular facet of tibia',
    'sulcus-malleolaris': 'Malleolar groove of tibia',
    'incisura-fibularis': 'Fibular notch of tibia',
    'facies-malleolaris-lateralis': 'Lateral malleolar facet of talus',
    'facies-malleolaris-medialis': 'Medial malleolar facet of talus',
    'facies-superior-trochleae-tali': 'Superior facet of trochlea of talus',
  },

  /** FMA (pojęcia niezależne od strony) z BodyParts3D 4.0; śródstopie I–V/paliczki: ll-osteo-foot-bones.json. */
  fma: {
    femur: 'FMA9611',
    patella: 'FMA24485',
    tibia: 'FMA24476',
    fibula: 'FMA24479',
    talus: 'FMA9708',
    calcaneus: 'FMA24496',
    'os-naviculare': 'FMA24499',
    'os-cuboideum': 'FMA24527',
    'os-cuneiforme-mediale': 'FMA24518',
    'os-cuneiforme-intermedium': 'FMA24519',
    'os-cuneiforme-laterale': 'FMA24520',
  },
};
