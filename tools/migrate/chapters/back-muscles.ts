// Decyzje migracji: „Mięśnie grzbietu” (stary projekt) → dział back-muscles.
// Uruchomienie: npx tsx tools/migrate/run.ts back-muscles · raport: docs/migracja-back-muscles.md
import type { ChapterMigration } from '../migrateChapter';

const LEGACY = 'C:/anatomia/content/anatomia';

/** FMA mięśni prawej strony z BodyParts3D 4.0 (klucz: NOWE id struktury). */
const FMA: Record<string, string> = {
  'levator-scapulae': 'FMA32540',
  'rhomboideus-major': 'FMA13381',
  'rhomboideus-minor': 'FMA13383',
  'serratus-posterior-superior': 'FMA13403',
  'serratus-posterior-inferior': 'FMA13405',
  'splenius-capitis': 'FMA22728',
  'splenius-cervicis': 'FMA22726',
  'iliocostalis-cervicis': 'FMA22744',
  'iliocostalis-thoracis': 'FMA22742',
  'iliocostalis-lumborum': 'FMA22740',
  'longissimus-capitis': 'FMA22754',
  'longissimus-cervicis': 'FMA22757',
  'longissimus-thoracis': 'FMA22751',
  'spinalis-thoracis': 'FMA22779',
  'semispinalis-capitis': 'FMA22876',
  'semispinalis-thoracis': 'FMA22872',
  'rectus-capitis-posterior-major': 'FMA32530',
  'rectus-capitis-posterior-minor': 'FMA32532',
  'obliquus-capitis-superior': 'FMA32534',
  'obliquus-capitis-inferior': 'FMA32536',
  'levatores-costarum-breves': 'FMA74077',
  'levatores-costarum-longi': 'FMA74075',
};

/** Części i mięśnie, które BodyParts3D ma jako osobne meshe, a stary słownik nie. */
const EXTRA: NonNullable<ChapterMigration['extra']> = [
  {
    id: 'erector-spinae',
    names: { pl: 'M. prostownik grzbietu', la: 'Musculus erector spinae', en: 'Erector spinae' },
  },
  {
    id: 'pars-descendens-musculi-trapezii',
    names: {
      pl: 'M. czworoboczny – część zstępująca',
      la: 'Pars descendens musculi trapezii',
      en: 'Trapezius, descending part',
    },
    partOf: 'trapezius',
    fma: 'FMA33586',
  },
  {
    id: 'pars-transversa-musculi-trapezii',
    names: {
      pl: 'M. czworoboczny – część poprzeczna',
      la: 'Pars transversa musculi trapezii',
      en: 'Trapezius, transverse part',
    },
    partOf: 'trapezius',
    fma: 'FMA33584',
  },
  {
    id: 'pars-ascendens-musculi-trapezii',
    names: {
      pl: 'M. czworoboczny – część wstępująca',
      la: 'Pars ascendens musculi trapezii',
      en: 'Trapezius, ascending part',
    },
    partOf: 'trapezius',
    fma: 'FMA33581',
  },
  {
    id: 'semispinalis-cervicis',
    names: { pl: 'M. półkolcowy szyi', la: 'Musculus semispinalis cervicis', en: 'Semispinalis cervicis' },
    fma: 'FMA22874',
  },
  {
    id: 'rotatores-cervicis',
    names: { pl: 'Mm. skręcające szyi', la: 'Musculi rotatores cervicis', en: 'Rotatores cervicis' },
    fma: 'FMA81752',
  },
  {
    id: 'rotatores-lumborum',
    names: { pl: 'Mm. skręcające lędźwi', la: 'Musculi rotatores lumborum', en: 'Rotatores lumborum' },
    fma: 'FMA23089',
  },
  {
    id: 'interspinales-thoracis',
    names: {
      pl: 'Mm. międzykolcowe klatki piersiowej',
      la: 'Musculi interspinales thoracis',
      en: 'Interspinales thoracis',
    },
    fma: 'FMA22890',
  },
  {
    id: 'intertransversarii-laterales-lumborum',
    names: {
      pl: 'Mm. międzypoprzeczne boczne lędźwi',
      la: 'Musculi intertransversarii laterales lumborum',
      en: 'Lateral lumbar intertransversarii',
    },
    fma: 'FMA22850',
  },
  {
    id: 'intertransversarii-mediales-lumborum',
    names: {
      pl: 'Mm. międzypoprzeczne przyśrodkowe lędźwi',
      la: 'Musculi intertransversarii mediales lumborum',
      en: 'Medial lumbar intertransversarii',
    },
    fma: 'FMA22851',
  },
];

/** Mięśnie prostownika grzbietu (stare id). */
const ERECTOR = [
  'iliocostalis-cervicis',
  'iliocostalis-thoracis',
  'iliocostalis-lumborum',
  'longissimus-capitis',
  'longissimus-cervicis',
  'longissimus-thoracis',
  'spinalis-cervicis',
  'spinalis-thoracis',
];

export const backMuscles: ChapterMigration = {
  section: 'back-muscles',
  src: `${LEGACY}/kregoslup/miesnie-grzbietu`,
  out: 'content/structures/back-muscles.json',
  paired: true,
  // Tylko mięśnie: przyczepy (typ „bone-part”), więzadła, ruchy, nerwy i tętnice pominięte.
  keepTypes: ['muscle'],
  // Mięśnie grzbietu opisane w starym projekcie w rozdziałach o szyi.
  borrowFrom: [`${LEGACY}/szyja/okolica-boczna`, `${LEGACY}/szyja/okolica-przednia`],
  include: ['trapezius', 'levator-scapulae', 'splenius-capitis', 'semispinalis-capitis'],
  drop: {},
  rename: {},
  extra: EXTRA,

  entityBone: Object.fromEntries(
    [
      'back-trapezius',
      'back-latissimus',
      'back-rhomboids',
      'back-levator-scapulae',
      'back-serratus-posterior-superior',
      'back-serratus-posterior-inferior',
      'back-splenius',
      'back-erector-spinae',
      'back-spinalis',
      'back-transversospinalis',
      'back-interspinales',
      'back-suboccipitals',
      'back-intertransversarii',
      'back-levatores-costarum',
    ].map((id) => [id, undefined]),
  ),
  partOfExtra: Object.fromEntries(ERECTOR.map((id) => [id, 'erector-spinae'])),
  fma: FMA,
};
