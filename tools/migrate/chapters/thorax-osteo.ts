// Decyzje migracji: „Szkielet klatki piersiowej” (stary projekt) → dział thorax-osteo.
// Uruchomienie: npx tsx tools/migrate/run.ts thorax-osteo · raport: docs/migracja-thorax-osteo.md
import type { ChapterMigration } from '../migrateChapter';

const LEGACY = 'C:/anatomia/content/anatomia';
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

/** FMA prawych żeber I–XII i chrząstek żebrowych I–VII z BodyParts3D 4.0 (isa_element_parts.txt). */
const FMA_RIB = [
  'FMA7857',
  'FMA7882',
  'FMA7909',
  'FMA7957',
  'FMA8066',
  'FMA8175',
  'FMA8229',
  'FMA8283',
  'FMA8364',
  'FMA8445',
  'FMA8531',
  'FMA8533',
];
const FMA_CARTILAGE = ['FMA7875', 'FMA7886', 'FMA7913', 'FMA7976', 'FMA8070', 'FMA8194', 'FMA8248'];

/** Mostek (całość) + pojedyncze żebra i chrząstki zamiast struktur grupowych starego słownika. */
const EXTRA: NonNullable<ChapterMigration['extra']> = [
  { id: 'sternum', names: { pl: 'Mostek', la: 'Sternum', en: 'Sternum' }, fma: 'FMA7485' },
  ...FMA_RIB.map((fma, i) => ({
    id: `costa-${ROMAN[i]!.toLowerCase()}`,
    names: { pl: `Żebro ${ROMAN[i]}`, la: `Costa ${ROMAN[i]}`, en: `${ORD[i]} rib` },
    fma,
  })),
  ...FMA_CARTILAGE.map((fma, i) => ({
    id: `cartilago-costalis-${ROMAN[i]!.toLowerCase()}`,
    names: {
      pl: `Chrząstka żebrowa ${ROMAN[i]}`,
      la: `Cartilago costalis ${ROMAN[i]}`,
      en: `${ORD[i]} costal cartilage`,
    },
    fma,
  })),
];

export const thoraxOsteo: ChapterMigration = {
  section: 'thorax-osteo',
  src: `${LEGACY}/klatka-piersiowa/szkielet-klatki-piersiowej`,
  out: 'content/structures/thorax-osteo.json',
  // Głowa, guzek i kąt żebra są opisane w rozdziale o kręgosłupie (tam pominięte jako „inny dział”),
  // wcięcie szyjne mostka — w rozdziale o szyi.
  borrowFrom: [`${LEGACY}/kregoslup/kosci-kregoslupa`, `${LEGACY}/szyja/okolica-przednia`],
  paired: true, // żebra, chrząstki i ich cechy mają stronę
  unpaired: [
    'sternum',
    'manubrium-sterni',
    'corpus-sterni',
    'processus-xiphoideus',
    'incisura-jugularis-sterni',
    'angulus-sternalis',
    'apertura-thoracis-superior',
    'apertura-thoracis-inferior',
  ],

  drop: {
    'costae-verae': 'struktura grupowa — żebra I–XII są osobno',
    'costae-spuriae': 'struktura grupowa',
    'costae-fluctuantes': 'struktura grupowa',
    'cartilagines-costales': 'struktura grupowa — chrząstki żebrowe I–VII są osobno',
    'ligamentum-capitis-costae-radiatum': 'więzadło — przy warstwach',
    'ligamentum-capitis-costae-intraarticulare': 'więzadło',
    'ligamentum-costotransversarium': 'więzadło',
    'ligamentum-costotransversarium-superius': 'więzadło',
    'ligamentum-costotransversarium-laterale': 'więzadło',
    'ligamentum-tuberculi-costae': 'więzadło',
    'ligamenta-sternocostalia-radiata': 'więzadło',
    'ligamenta-sternocostalia-intraarticularia': 'więzadło',
    'membrana-sterni': 'błona — przy warstwach',
    'mv-rib-neck-axis': 'ruch — nie struktura',
  },
  rename: { 'jugular-notch': 'incisura-jugularis-sterni' },
  first: ['manubrium-sterni', 'corpus-sterni', 'processus-xiphoideus'],
  extra: EXTRA,

  entityBone: {
    'thoracic-cage': undefined, // otwory i łuk żebrowy tworzy wiele kości
    sternum: 'sternum',
    'rib-typical': undefined, // cechy każdego żebra
    'rib-first': 'costa-i',
    'costal-head-joint': undefined,
    'costotransverse-joint': undefined,
    'sternocostal-joints': undefined,
  },
  /** Cechy żebra wymienione też przy żebrze I — ogólne, bez przypisania do jednej kości. */
  generic: ['caput-costae', 'tuberculum-costae'],
  partOfExtra: {
    'incisura-clavicularis-sterni': 'manubrium-sterni',
    'jugular-notch': 'manubrium-sterni',
  },

  laFix: {
    'incisura-clavicularis-sterni': 'Incisura clavicularis sterni',
    'incisurae-costales-sterni': 'Incisurae costales sterni',
  },
  enFix: { 'manubrium-sterni': 'Manubrium of sternum' },

  fma: {
    'manubrium-sterni': 'FMA7486',
    'corpus-sterni': 'FMA7487',
    'processus-xiphoideus': 'FMA7488',
  },
};
