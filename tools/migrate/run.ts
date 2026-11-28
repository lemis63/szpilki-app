// Migracja rozdziału słownika: npx tsx tools/migrate/run.ts <dział>   (np. ul-osteo, ll-osteo)
import type { ChapterMigration } from './migrateChapter';
import { writeMigration } from './migrateChapter';
import { llOsteo } from './chapters/ll-osteo';
import { ulOsteo } from './chapters/ul-osteo';

const CHAPTERS: Record<string, ChapterMigration> = { 'ul-osteo': ulOsteo, 'll-osteo': llOsteo };

const name = process.argv[2];
const cfg = name ? CHAPTERS[name] : undefined;
if (!cfg) {
  console.error(`Użycie: npx tsx tools/migrate/run.ts <${Object.keys(CHAPTERS).join(' | ')}>`);
  process.exit(1);
}
writeMigration(cfg);
