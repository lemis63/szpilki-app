// Decyzje migracji: „Mięśnie kończyny dolnej” (stary projekt) → dział ll-muscles.
// Uruchomienie: npx tsx tools/migrate/run.ts ll-muscles · raport: docs/migracja-ll-muscles.md
import type { ChapterMigration } from '../migrateChapter';

const ROMAN = ['I', 'II', 'III', 'IV'];
const ORD = ['First', 'Second', 'Third', 'Fourth'];

/** FMA mięśni prawej kończyny dolnej z BodyParts3D 4.0 (klucz: NOWE id struktury). */
const FMA: Record<string, string> = {
  sartorius: 'FMA22354',
  'rectus-femoris': 'FMA38928',
  'vastus-lateralis': 'FMA38930',
  'vastus-intermedius': 'FMA38934',
  'vastus-medialis': 'FMA38932',
  pectineus: 'FMA22450',
  'adductor-longus': 'FMA22456',
  gracilis: 'FMA43883',
  'adductor-brevis': 'FMA22452',
  'adductor-magnus': 'FMA22459',
  'obturator-externus': 'FMA22326',
  semitendinosus: 'FMA22358',
  semimembranosus: 'FMA22448',
  'gluteus-maximus': 'FMA22328',
  'tensor-fasciae-latae': 'FMA22425',
  'gluteus-medius': 'FMA22330',
  'gluteus-minimus': 'FMA22332',
  piriformis: 'FMA22340',
  'obturator-internus': 'FMA22324',
  'gemellus-superior': 'FMA22334',
  'gemellus-inferior': 'FMA22336',
  'quadratus-femoris': 'FMA22338',
  'tibialis-anterior': 'FMA22544',
  'extensor-digitorum-longus': 'FMA22548',
  'extensor-hallucis-longus': 'FMA22546',
  'fibularis-longus': 'FMA22552',
  'fibularis-brevis': 'FMA22554',
  'caput-mediale-musculi-gastrocnemii': 'FMA45957',
  'caput-laterale-musculi-gastrocnemii': 'FMA45960',
  soleus: 'FMA22558',
  plantaris: 'FMA22560',
  popliteus: 'FMA22591',
  'flexor-digitorum-longus': 'FMA65016',
  'tibialis-posterior': 'FMA65018',
  'flexor-hallucis-longus': 'FMA65014',
  'extensor-hallucis-brevis': 'FMA51144',
  'abductor-hallucis': 'FMA37459',
  'abductor-digiti-minimi-pedis': 'FMA37463',
  'flexor-digiti-minimi-brevis-pedis': 'FMA37471',
  'flexor-digitorum-brevis': 'FMA37461',
};

/** Części mięśni, które BodyParts3D ma jako osobne meshe (brak w starym słowniku). */
const EXTRA: NonNullable<ChapterMigration['extra']> = [
  {
    id: 'adductor-minimus',
    names: { pl: 'M. przywodziciel najmniejszy', la: 'Musculus adductor minimus', en: 'Adductor minimus' },
    partOf: 'adductor-magnus',
    fma: 'FMA43886',
  },
  {
    id: 'caput-longum-musculi-bicipitis-femoris',
    names: {
      pl: 'M. dwugłowy uda – głowa długa',
      la: 'Caput longum musculi bicipitis femoris',
      en: 'Biceps femoris, long head',
    },
    partOf: 'biceps-femoris',
    fma: 'FMA45888',
  },
  {
    id: 'caput-breve-musculi-bicipitis-femoris',
    names: {
      pl: 'M. dwugłowy uda – głowa krótka',
      la: 'Caput breve musculi bicipitis femoris',
      en: 'Biceps femoris, short head',
    },
    partOf: 'biceps-femoris',
    fma: 'FMA45891',
  },
  {
    id: 'psoas-major',
    names: { pl: 'M. lędźwiowy większy', la: 'Musculus psoas major', en: 'Psoas major' },
    partOf: 'iliopsoas',
    fma: 'FMA22342',
  },
  {
    id: 'iliacus',
    names: { pl: 'M. biodrowy', la: 'Musculus iliacus', en: 'Iliacus' },
    partOf: 'iliopsoas',
    fma: 'FMA22322',
  },
  {
    id: 'fibularis-tertius',
    names: { pl: 'M. strzałkowy trzeci', la: 'Musculus fibularis tertius', en: 'Fibularis tertius' },
    fma: 'FMA22550',
  },
  {
    id: 'gastrocnemius',
    names: { pl: 'M. brzuchaty łydki', la: 'Musculus gastrocnemius', en: 'Gastrocnemius' },
  },
  {
    id: 'caput-mediale-musculi-flexoris-hallucis-brevis',
    names: {
      pl: 'M. zginacz krótki palucha – głowa przyśrodkowa',
      la: 'Caput mediale musculi flexoris hallucis brevis',
      en: 'Flexor hallucis brevis, medial head',
    },
    partOf: 'flexor-hallucis-brevis',
    fma: 'FMA45971',
  },
  {
    id: 'caput-laterale-musculi-flexoris-hallucis-brevis',
    names: {
      pl: 'M. zginacz krótki palucha – głowa boczna',
      la: 'Caput laterale musculi flexoris hallucis brevis',
      en: 'Flexor hallucis brevis, lateral head',
    },
    partOf: 'flexor-hallucis-brevis',
    fma: 'FMA45973',
  },
  {
    id: 'caput-obliquum-musculi-adductoris-hallucis',
    names: {
      pl: 'M. przywodziciel palucha – głowa skośna',
      la: 'Caput obliquum musculi adductoris hallucis',
      en: 'Adductor hallucis, oblique head',
    },
    partOf: 'adductor-hallucis',
    fma: 'FMA46018',
  },
  {
    id: 'caput-transversum-musculi-adductoris-hallucis',
    names: {
      pl: 'M. przywodziciel palucha – głowa poprzeczna',
      la: 'Caput transversum musculi adductoris hallucis',
      en: 'Adductor hallucis, transverse head',
    },
    partOf: 'adductor-hallucis',
    fma: 'FMA46020',
  },
  ...['FMA37745', 'FMA37743', 'FMA37741'].map((fma, i) => ({
    id: `interosseus-plantaris-${ROMAN[i]!.toLowerCase()}`,
    names: {
      pl: `M. międzykostny podeszwowy ${ROMAN[i]}`,
      la: `Musculus interosseus plantaris ${ROMAN[i]}`,
      en: `${ORD[i]} plantar interosseous`,
    },
    partOf: 'interossei-plantares',
    fma,
  })),
  {
    id: 'lumbricales-pedis',
    names: { pl: 'Mm. glistowate stopy', la: 'Musculi lumbricales pedis', en: 'Lumbricals of foot' },
    fma: 'FMA37453',
  },
  ...['FMA37717', 'FMA37719', 'FMA37485', 'FMA37483'].map((fma, i) => ({
    id: `lumbricalis-pedis-${ROMAN[i]!.toLowerCase()}`,
    names: {
      pl: `M. glistowaty stopy ${ROMAN[i]}`,
      la: `Musculus lumbricalis pedis ${ROMAN[i]}`,
      en: `${ORD[i]} lumbrical of foot`,
    },
    partOf: 'lumbricales-pedis',
    fma,
  })),
];

export const llMuscles: ChapterMigration = {
  section: 'll-muscles',
  src: 'C:/anatomia/content/anatomia/konczyna-dolna/miesnie-konczyny-dolnej',
  out: 'content/structures/ll-muscles.json',
  paired: true,
  // Tylko mięśnie: przyczepy (typ „other”) i ruchy to teoria, nerwy i tętnice — przyszłe działy.
  keepTypes: ['muscle'],
  drop: {},
  rename: {
    'gastrocnemius-medial-head': 'caput-mediale-musculi-gastrocnemii',
    'gastrocnemius-lateral-head': 'caput-laterale-musculi-gastrocnemii',
    // Ujednoznacznienie z mięśniami ręki (przyszły dział kończyny górnej).
    'abductor-digiti-minimi': 'abductor-digiti-minimi-pedis',
    'flexor-digiti-minimi-brevis': 'flexor-digiti-minimi-brevis-pedis',
  },
  extra: EXTRA,

  // Encje starego projektu to grupy mięśni z opisami (przyczepy, unerwienie) — bez list cech.
  entityBone: Object.fromEntries(
    [
      'pelvis-external-superficial',
      'pelvis-external-deep',
      'pelvis-internal',
      'thigh-anterior',
      'thigh-medial',
      'thigh-posterior',
      'leg-anterior',
      'leg-lateral',
      'leg-posterior-superficial',
      'leg-posterior-deep',
      'foot-dorsal',
      'foot-medial',
      'foot-lateral',
      'foot-middle',
    ].map((id) => [id, undefined]),
  ),
  partOfExtra: {
    'rectus-femoris': 'quadriceps-femoris',
    'vastus-lateralis': 'quadriceps-femoris',
    'vastus-intermedius': 'quadriceps-femoris',
    'vastus-medialis': 'quadriceps-femoris',
    'gastrocnemius-medial-head': 'gastrocnemius',
    'gastrocnemius-lateral-head': 'gastrocnemius',
  },
  enFix: {
    'gastrocnemius-medial-head': 'Gastrocnemius, medial head',
    'gastrocnemius-lateral-head': 'Gastrocnemius, lateral head',
  },
  fma: FMA,
};
