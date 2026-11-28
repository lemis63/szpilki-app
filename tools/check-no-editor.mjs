// Sprawdza, że kod ukrytego /editor NIE trafił do buildu produkcyjnego (zob. CLAUDE.md).
// Uruchamiane po `npm run build`: `npm run check:no-editor`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const FORBIDDEN = ['__SZPILKI_EDITOR__', 'EditorPage', 'Edytor szpilek', '__editor/save'];
const TEXT_EXT = /\.(js|mjs|css|html|json|map|txt|webmanifest)$/;

if (!existsSync(DIST)) {
  console.error(`✗ Brak katalogu ${DIST}/ — najpierw uruchom \`npm run build\`.`);
  process.exit(1);
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

const hits = [];
let scanned = 0;
for (const file of walk(DIST)) {
  if (!TEXT_EXT.test(file)) continue;
  scanned++;
  const text = readFileSync(file, 'utf8');
  for (const needle of FORBIDDEN) {
    if (text.includes(needle)) hits.push(`${relative('.', file)}: zawiera „${needle}”`);
  }
}

if (hits.length > 0) {
  console.error('✗ Kod edytora wyciekł do buildu produkcyjnego:\n  ' + hits.join('\n  '));
  process.exit(1);
}
console.log(`✓ Build bez kodu edytora (sprawdzono ${scanned} plików).`);
