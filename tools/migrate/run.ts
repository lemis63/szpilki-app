// Migracja rozdziału słownika: npx tsx tools/migrate/run.ts <dział>   (np. ul-osteo, ll-osteo)
import type { ChapterMigration } from './migrateChapter';
import { writeMigration } from './migrateChapter';
import { llOsteo } from './chapters/ll-osteo';
import { spineOsteo } from './chapters/spine-osteo';
import { thoraxOsteo } from './chapters/thorax-osteo';
import { ulOsteo } from './chapters/ul-osteo';

const CHAPTERS: Record<string, ChapterMigration> = {
  'ul-osteo': ulOsteo,
  'll-osteo': llOsteo,
  'spine-osteo': spineOsteo,
  'thorax-osteo': thoraxOsteo,
};

const name = process.argv[2];
const cfg = name ? CHAPTERS[name] : undefined;
if (!cfg) {
  console.error(`Użycie: npx tsx tools/migrate/run.ts <${Object.keys(CHAPTERS).join(' | ')}>`);
  process.exit(1);
}
writeMigration(cfg);
