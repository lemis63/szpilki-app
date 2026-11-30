// Decyzje migracji: „Mięśnie powierzchowne klatki” + „Przepona” (stary projekt) → dział thorax-muscles.
// Mięśnie ściany klatki (międzyżebrowe…) w starym projekcie są tylko opisami — dodane od zera (extra).
// Uruchomienie: npx tsx tools/migrate/run.ts thorax-muscles · raport: docs/migracja-thorax-muscles.md
import type { ChapterMigration } from '../migrateChapter';

const LEGACY = 'C:/anatomia/content/anatomia/klatka-piersiowa';

const EXTRA: NonNullable<ChapterMigration['extra']> = [
  {
    id: 'pars-clavicularis-musculi-pectoralis-majoris',
    names: {
      pl: 'M. piersiowy większy – część obojczykowa',
      la: 'Pars clavicularis musculi pectoralis majoris',
      en: 'Pectoralis major, clavicular head',
    },
    partOf: 'pectoralis-major',
    fma: 'FMA34690',
  },
  {
    id: 'pars-sternocostalis-musculi-pectoralis-majoris',
    names: {
      pl: 'M. piersiowy większy – część mostkowo-żebrowa',
      la: 'Pars sternocostalis musculi pectoralis majoris',
      en: 'Pectoralis major, sternocostal head',
    },
    partOf: 'pectoralis-major',
    fma: 'FMA79979',
  },
  {
    id: 'pars-abdominalis-musculi-pectoralis-majoris',
    names: {
      pl: 'M. piersiowy większy – część brzuszna',
      la: 'Pars abdominalis musculi pectoralis majoris',
      en: 'Pectoralis major, abdominal part',
    },
    partOf: 'pectoralis-major',
    fma: 'FMA45874',
  },
  {
    id: 'intercostales-externi',
    names: {
      pl: 'Mm. międzyżebrowe zewnętrzne',
      la: 'Musculi intercostales externi',
      en: 'External intercostals',
    },
    fma: 'FMA9756',
  },
  {
    id: 'intercostales-interni',
    names: {
      pl: 'Mm. międzyżebrowe wewnętrzne',
      la: 'Musculi intercostales interni',
      en: 'Internal intercostals',
    },
    fma: 'FMA9757',
  },
  {
    id: 'intercostales-intimi',
    names: {
      pl: 'Mm. międzyżebrowe najgłębsze',
      la: 'Musculi intercostales intimi',
      en: 'Innermost intercostals',
    },
    fma: 'FMA9758',
  },
  {
    id: 'subcostales',
    names: { pl: 'Mm. podżebrowe', la: 'Musculi subcostales', en: 'Subcostales' },
  },
  {
    id: 'transversus-thoracis',
    names: {
      pl: 'M. poprzeczny klatki piersiowej',
      la: 'Musculus transversus thoracis',
      en: 'Transversus thoracis',
    },
    fma: 'FMA9761',
  },
  {
    id: 'diaphragma',
    names: { pl: 'Przepona', la: 'Diaphragma', en: 'Diaphragm' },
    fma: 'FMA13295',
  },
];

export const thoraxMuscles: ChapterMigration = {
  section: 'thorax-muscles',
  src: `${LEGACY}/miesnie-powierzchowne-klatki`,
  out: 'content/structures/thorax-muscles.json',
  paired: true,
  keepTypes: ['muscle'],
  // Części przepony z rozdziału „Przepona” (przyczepy, naczynia i nerwy pominięte).
  borrowFrom: [`${LEGACY}/przepona`],
  include: [
    'pars-sternalis-diaphragmatis',
    'pars-costalis-diaphragmatis',
    'pars-lumbalis-diaphragmatis',
    'crus-dextrum',
    'crus-sinistrum',
    'centrum-tendineum',
  ],
  unpaired: [
    'diaphragma',
    'pars-sternalis-diaphragmatis',
    'pars-costalis-diaphragmatis',
    'pars-lumbalis-diaphragmatis',
    'crus-dextrum-diaphragmatis',
    'crus-sinistrum-diaphragmatis',
    'centrum-tendineum-diaphragmatis',
  ],
  drop: {},
  rename: {
    'm-pectoralis-major': 'pectoralis-major',
    'm-pectoralis-minor': 'pectoralis-minor',
    'm-subclavius': 'subclavius',
    'm-serratus-anterior': 'serratus-anterior',
    'crus-dextrum': 'crus-dextrum-diaphragmatis',
    'crus-sinistrum': 'crus-sinistrum-diaphragmatis',
    'centrum-tendineum': 'centrum-tendineum-diaphragmatis',
  },
  extra: EXTRA,
  entityBone: {
    'pec-major': undefined,
    'pec-minor': undefined,
    subclavius: undefined,
    'serratus-anterior': undefined,
  },
  partOfExtra: {
    'pars-sternalis-diaphragmatis': 'diaphragma',
    'pars-costalis-diaphragmatis': 'diaphragma',
    'pars-lumbalis-diaphragmatis': 'diaphragma',
    'crus-dextrum': 'pars-lumbalis-diaphragmatis',
    'crus-sinistrum': 'pars-lumbalis-diaphragmatis',
    'centrum-tendineum': 'diaphragma',
  },
  laFix: {
    'pars-sternalis-diaphragmatis': 'Pars sternalis diaphragmatis',
    'pars-costalis-diaphragmatis': 'Pars costalis diaphragmatis',
    'pars-lumbalis-diaphragmatis': 'Pars lumbalis diaphragmatis',
    'crus-dextrum': 'Crus dextrum diaphragmatis',
    'crus-sinistrum': 'Crus sinistrum diaphragmatis',
    'centrum-tendineum': 'Centrum tendineum diaphragmatis',
  },
  fma: {
    'pectoralis-minor': 'FMA13375',
    subclavius: 'FMA13412',
    'serratus-anterior': 'FMA13398',
  },
};
