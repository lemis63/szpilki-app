// `npm run content:check` — walidacja całego content/ (schematy Zod + spójność referencji + hashe modeli).
// Logika: src/core/content/validate.ts, odczyt dysku: tools/content-io.ts.
import { validateContent } from '../src/core/content/validate';
import { ContentReadError, diskAssets, readContentInput } from './content-io';

const ROOT = process.cwd();

let input;
try {
  input = readContentInput(ROOT);
} catch (err) {
  if (err instanceof ContentReadError) {
    console.error(`✗ ${err.message}`);
    process.exit(1);
  }
  throw err;
}

const { issues, bundle } = validateContent(input, diskAssets(ROOT));

if (issues.length > 0) {
  console.error(`✗ content:check — ${issues.length} problem(ów):`);
  for (const i of issues) console.error(`  ${i.file} › ${i.path}: ${i.message}`);
  process.exit(1);
}

const noEn = bundle.structures.filter((s) => !s.names.en).length;
console.log(
  `✓ content:check — ${bundle.structures.length} struktur, ${bundle.sections.length} dział(y), ` +
    `${bundle.models.length} model(e), ${bundle.plates.length} plansz, ${bundle.pins.length} szpilek, ` +
    `${bundle.sources.length} źródeł.` +
    (noEn ? ` Uwaga: ${noEn} struktur bez EN (fallback na LA).` : ''),
);
