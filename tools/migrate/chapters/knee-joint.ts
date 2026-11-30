// Decyzje migracji: „Stawy kończyny dolnej” (stary projekt; rozdział obejmuje staw kolanowy) → dział knee-joint.
// Uruchomienie: npx tsx tools/migrate/run.ts knee-joint · raport: docs/migracja-knee-joint.md
import type { ChapterMigration } from '../migrateChapter';

export const kneeJoint: ChapterMigration = {
  section: 'knee-joint',
  src: 'C:/anatomia/content/anatomia/konczyna-dolna/stawy-konczyny-dolnej',
  out: 'content/structures/knee-joint.json',
  paired: true,
  drop: {},
  rename: {},
  /** Z-Anatomy ma je jako osobne obiekty; stary słownik nie. */
  extra: [
    {
      id: 'capsula-articularis-genus',
      names: {
        pl: 'Torebka stawowa stawu kolanowego',
        la: 'Capsula articularis genus',
        en: 'Joint capsule of knee',
      },
    },
    {
      id: 'ligamentum-popliteofibulare',
      names: {
        pl: 'Więzadło podkolanowo-strzałkowe',
        la: 'Ligamentum popliteofibulare',
        en: 'Popliteofibular ligament',
      },
    },
  ],
  entityBone: { 'knee-joint': undefined },
};
