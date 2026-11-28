// Decyzje migracji: „Kości kręgosłupa” (stary projekt) → dział spine-osteo.
// Uruchomienie: npx tsx tools/migrate/run.ts spine-osteo · raport: docs/migracja-spine-osteo.md
import type { ChapterMigration } from '../migrateChapter';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const ORD = [
  'First',
  'Second',
  'Third',
  'Fourth',
  'Fifth',
  'Sixth',
  'Seventh',
  'Eighth',
  'Ninth',
  'Tenth',
  'Eleventh',
  'Twelfth',
];

/** FMA kręgów z BodyParts3D 4.0 (isa_element_parts.txt). */
const FMA_CERVICAL: Record<number, string> = { 3: 'FMA12521', 4: 'FMA12522', 5: 'FMA12523', 6: 'FMA12524' };
const FMA_THORACIC = [
  'FMA9165',
  'FMA9187',
  'FMA9209',
  'FMA9248',
  'FMA9922',
  'FMA9945',
  'FMA9968',
  'FMA9991',
  'FMA10014',
  'FMA10037',
  'FMA10059',
  'FMA10081',
];
const FMA_LUMBAR = ['FMA13072', 'FMA13073', 'FMA13074', 'FMA13075', 'FMA13076'];

/** Pojedyncze kręgi jako osobne struktury (atlas, obrotnik i C7 = „kręg wystający” są w starym słowniku). */
const VERTEBRAE: NonNullable<ChapterMigration['extra']> = [
  { id: 'os-sacrum', names: { pl: 'Kość krzyżowa', la: 'Os sacrum', en: 'Sacrum' }, fma: 'FMA16202' },
  ...[3, 4, 5, 6].map((n) => ({
    id: `vertebra-cervicalis-${ROMAN[n - 1]!.toLowerCase()}`,
    names: {
      pl: `Kręg szyjny C${n}`,
      la: `Vertebra cervicalis ${ROMAN[n - 1]}`,
      en: `${ORD[n - 1]} cervical vertebra (C${n})`,
    },
    fma: FMA_CERVICAL[n]!,
  })),
  ...FMA_THORACIC.map((fma, i) => ({
    id: `vertebra-thoracica-${ROMAN[i]!.toLowerCase()}`,
    names: {
      pl: `Kręg piersiowy Th${i + 1}`,
      la: `Vertebra thoracica ${ROMAN[i]}`,
      en: `${ORD[i]} thoracic vertebra (T${i + 1})`,
    },
    fma,
  })),
  ...FMA_LUMBAR.map((fma, i) => ({
    id: `vertebra-lumbalis-${ROMAN[i]!.toLowerCase()}`,
    names: {
      pl: `Kręg lędźwiowy L${i + 1}`,
      la: `Vertebra lumbalis ${ROMAN[i]}`,
      en: `${ORD[i]} lumbar vertebra (L${i + 1})`,
    },
    fma,
  })),
];

export const spineOsteo: ChapterMigration = {
  section: 'spine-osteo',
  src: 'C:/anatomia/content/anatomia/kregoslup/kosci-kregoslupa',
  out: 'content/structures/spine-osteo.json',
  paired: false, // kręgi i ich cechy nie mają strony ciała

  drop: {
    'lordosis-cervicalis': 'krzywizna — nie do wskazania szpilką na kości',
    'kyphosis-thoracica': 'krzywizna',
    'lordosis-lumbalis': 'krzywizna',
    'kyphosis-sacralis': 'krzywizna',
    'discus-intervertebralis': 'brak w modelu kości (krążki — przy warstwach)',
    'anulus-fibrosus': 'część krążka — przy warstwach',
    'nucleus-pulposus': 'część krążka — przy warstwach',
    'bone-occipital': 'czaszka — inny dział',
    'foramen-magnum': 'czaszka — inny dział',
    'bone-ribs': 'klatka piersiowa — inny dział',
    'caput-costae': 'klatka piersiowa — inny dział',
    'tuberculum-costae': 'klatka piersiowa — inny dział',
    'angulus-costae': 'klatka piersiowa — inny dział',
    'bone-cervical-vertebrae': 'struktura grupowa — kręgi osobno',
    'bone-thoracic-vertebrae': 'struktura grupowa — kręgi osobno',
    'bone-lumbar-vertebrae': 'struktura grupowa — kręgi osobno',
    'ligamenta-flava': 'więzadło — przy warstwach',
    'ligamenta-intertransversaria': 'więzadło',
    'ligamenta-interspinalia': 'więzadło',
    'ligamentum-longitudinale-anterius': 'więzadło',
    'ligamentum-longitudinale-posterius': 'więzadło',
    'ligamentum-sacrococcygeum-ventrale': 'więzadło',
    'ligamentum-sacrococcygeum-dorsale-profundum': 'więzadło',
    'ligamentum-sacrococcygeum-dorsale-superficiale': 'więzadło',
    'ligamentum-sacrococcygeum-laterale': 'więzadło',
    'membrana-atlantooccipitalis-anterior': 'więzadło',
    'membrana-atlantooccipitalis-posterior': 'więzadło',
    'ligamenta-alaria': 'więzadło',
    'ligamentum-cruciforme-atlantis': 'więzadło',
    'ligamentum-transversum-atlantis': 'więzadło',
    'ligamentum-apicis-dentis': 'więzadło',
    'membrana-tectoria': 'więzadło',
    'mv-spine-flexion-extension-cervical': 'ruch — nie struktura',
    'mv-spine-rotation-thoracic': 'ruch',
    'mv-coccyx-dorsal-flexion': 'ruch',
    'mv-head-flexion-forward': 'ruch',
    'mv-head-extension-joint': 'ruch',
    'mv-head-lateral-flexion-slight': 'ruch',
    'mv-head-rotation-atlantoaxial': 'ruch',
  },
  rename: { 'bone-atlas': 'atlas', 'bone-axis': 'axis', 'bone-coccyx': 'os-coccygis' },
  first: ['bone-atlas', 'bone-axis', 'vertebra-prominens', 'bone-coccyx'],
  extra: VERTEBRAE,

  entityBone: {
    'vertebral-column': undefined,
    'vertebra-typical': undefined, // cechy ogólne każdego kręgu
    'cervical-vertebra': undefined, // cechy kręgów C3–C7 (nie jednej kości)
    atlas: 'atlas',
    axis: 'axis',
    'thoracic-vertebra': undefined,
    'lumbar-vertebra': undefined,
    sacrum: 'os-sacrum',
    coccyx: 'os-coccygis',
    'intervertebral-body-joints': undefined,
    'zygapophysial-joints': undefined,
    'atlanto-occipital-joint': undefined,
    'atlanto-axial-joints': undefined,
    'sacrococcygeal-joint': undefined,
  },

  /** Cechy ogólne — występują na wielu kręgach, nie przypisujemy do jednej kości (np. w atlasie i w kości krzyżowej). */
  generic: [
    'corpus-vertebrae',
    'foramen-vertebrale',
    'processus-spinosus',
    'processus-transversus',
    'processus-articularis-superior',
    'processus-articularis-inferior',
    'foramen-transversarium',
  ],
  partOfExtra: { promontorium: 'os-sacrum' },

  enFix: {
    promontorium: 'Sacral promontory',
    'pediculus-arcus-vertebrae': 'Pedicle of vertebral arch',
  },

  fma: { atlas: 'FMA12519', axis: 'FMA12520', 'vertebra-prominens': 'FMA12525' },
};
