// Decyzje migracji: „Szyja – okolica przednia” + „Szyja – okolica boczna” (stary projekt) → dział neck-muscles.
// Uruchomienie: npx tsx tools/migrate/run.ts neck-muscles · raport: docs/migracja-neck-muscles.md
import type { ChapterMigration } from '../migrateChapter';

const LEGACY = 'C:/anatomia/content/anatomia/szyja';

/** Mięśnie, które BodyParts3D ma jako osobne meshe, a stare słowniki szyi nie. */
const EXTRA: NonNullable<ChapterMigration['extra']> = [
  {
    id: 'constrictor-pharyngis-superior',
    names: {
      pl: 'Zwieracz górny gardła',
      la: 'Musculus constrictor pharyngis superior',
      en: 'Superior pharyngeal constrictor',
    },
    fma: 'FMA46631',
  },
  {
    id: 'geniohyoideus',
    names: { pl: 'M. bródkowo-gnykowy', la: 'Musculus geniohyoideus', en: 'Geniohyoid' },
    fma: 'FMA46326',
  },
  { id: 'platysma', names: { pl: 'M. szeroki szyi', la: 'Platysma', en: 'Platysma' }, fma: 'FMA45739' },
  {
    id: 'longus-capitis',
    names: { pl: 'M. długi głowy', la: 'Musculus longus capitis', en: 'Longus capitis' },
    fma: 'FMA46309',
  },
  {
    id: 'rectus-capitis-anterior',
    names: {
      pl: 'M. prosty przedni głowy',
      la: 'Musculus rectus capitis anterior',
      en: 'Rectus capitis anterior',
    },
    fma: 'FMA46313',
  },
  {
    id: 'rectus-capitis-lateralis',
    names: {
      pl: 'M. prosty boczny głowy',
      la: 'Musculus rectus capitis lateralis',
      en: 'Rectus capitis lateralis',
    },
    fma: 'FMA46317',
  },
];

export const neckMuscles: ChapterMigration = {
  section: 'neck-muscles',
  src: `${LEGACY}/okolica-przednia`,
  out: 'content/structures/neck-muscles.json',
  paired: true,
  keepTypes: ['muscle', 'muscle-part'],
  borrowFrom: [`${LEGACY}/okolica-boczna`],
  include: ['scalenus-anterior', 'scalenus-medius', 'scalenus-posterior', 'scm-posterior-border'],
  drop: {
    trapezius: 'już w dziale back-muscles',
    'trapezius-anterior-border': 'brzeg m. czworobocznego — mięsień w dziale back-muscles',
  },
  rename: {
    digastric: 'digastricus',
    'digastric-anterior-belly': 'venter-anterior-musculi-digastrici',
    'digastric-posterior-belly': 'venter-posterior-musculi-digastrici',
    omohyoid: 'omohyoideus',
    'omohyoid-superior-belly': 'venter-superior-musculi-omohyoidei',
    'omohyoid-inferior-belly': 'venter-inferior-musculi-omohyoidei',
    sternocleidomastoid: 'sternocleidomastoideus',
    'scm-anterior-border': 'margo-anterior-musculi-sternocleidomastoidei',
    'scm-posterior-border': 'margo-posterior-musculi-sternocleidomastoidei',
    mylohyoid: 'mylohyoideus',
    'mylohyoid-posterior-border': 'margo-posterior-musculi-mylohyoidei',
    stylohyoid: 'stylohyoideus',
    sternohyoid: 'sternohyoideus',
    sternothyroid: 'sternothyroideus',
    thyrohyoid: 'thyrohyoideus',
    'middle-pharyngeal-constrictor': 'constrictor-pharyngis-medius',
    'inferior-pharyngeal-constrictor': 'constrictor-pharyngis-inferior',
  },
  extra: EXTRA,
  entityBone: {
    'submandibular-triangle': undefined,
    'submental-triangle': undefined,
    'carotid-triangle': undefined,
    'muscular-triangle': undefined,
    'pirogov-triangle': undefined,
  },
  partOfExtra: {
    'digastric-anterior-belly': 'digastricus',
    'digastric-posterior-belly': 'digastricus',
    'omohyoid-superior-belly': 'omohyoideus',
    'omohyoid-inferior-belly': 'omohyoideus',
    'scm-anterior-border': 'sternocleidomastoideus',
    'scm-posterior-border': 'sternocleidomastoideus',
    'mylohyoid-posterior-border': 'mylohyoideus',
  },
  laFix: {
    digastric: 'Musculus digastricus',
    omohyoid: 'Musculus omohyoideus',
    stylohyoid: 'Musculus stylohyoideus',
    hyoglossus: 'Musculus hyoglossus',
    sternothyroid: 'Musculus sternothyroideus',
    'middle-pharyngeal-constrictor': 'Musculus constrictor pharyngis medius',
    'inferior-pharyngeal-constrictor': 'Musculus constrictor pharyngis inferior',
    'scm-anterior-border': 'Margo anterior musculi sternocleidomastoidei',
    'scm-posterior-border': 'Margo posterior musculi sternocleidomastoidei',
    'mylohyoid-posterior-border': 'Margo posterior musculi mylohyoidei',
  },
  fma: {
    sternocleidomastoideus: 'FMA13408',
    'scalenus-anterior': 'FMA13392',
    'scalenus-medius': 'FMA13390',
    'scalenus-posterior': 'FMA13388',
    digastricus: 'FMA46292',
    mylohyoideus: 'FMA46321',
    stylohyoideus: 'FMA45826',
    omohyoideus: 'FMA13348',
    sternohyoideus: 'FMA13346',
    sternothyroideus: 'FMA13350',
    thyrohyoideus: 'FMA13352',
    hyoglossus: 'FMA46703',
    'constrictor-pharyngis-medius': 'FMA46633',
    'constrictor-pharyngis-inferior': 'FMA46635',
  },
};
