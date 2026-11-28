// `npm run content:check` — walidacja całego content/ (schematy Zod + spójność referencji + hashe modeli).
// Logika: src/core/content/validate.ts. Ten plik tylko czyta dysk.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateContent, type RawFile } from '../src/core/content/validate';

const CONTENT = 'content';
const PUBLIC = 'public';

function readJson(file: string): RawFile {
  try {
    return { file, data: JSON.parse(readFileSync(file, 'utf8')) };
  } catch (err) {
    console.error(`✗ ${file}: niepoprawny JSON — ${(err as Error).message}`);
    process.exit(1);
  }
}

function readDir(dir: string): RawFile[] {
  const path = join(CONTENT, dir);
  if (!existsSync(path)) return [];
  return readdirSync(path)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => readJson(`${CONTENT}/${dir}/${f}`));
}

const { issues, bundle } = validateContent(
  {
    structures: readDir('structures'),
    sections: readJson(`${CONTENT}/sections.json`),
    sources: readJson(`${CONTENT}/sources.json`),
    models: readDir('models'),
    plates: readDir('plates'),
    pins: readDir('pins'),
  },
  {
    hashOf: (publicPath) => {
      const file = join(PUBLIC, publicPath);
      if (!existsSync(file)) return null;
      return `sha256-${createHash('sha256').update(readFileSync(file)).digest('hex')}`;
    },
  },
);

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
