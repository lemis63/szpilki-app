// Generuje tools/pipeline/configs/<modelId>.json z tabeli kości (tools/pipeline/bp3d/tables.ts) i plików BodyParts3D 4.0,
// wypakowując z archiwum tylko potrzebne pliki OBJ.
//
// Użycie: npx tsx tools/pipeline/bp3d-config.ts <modelId>     (np. ul-osteo, ll-osteo)
// Wymaga w <PIPELINE_SOURCES>/bodyparts3d/4.0/: isa_element_parts.txt, isa_BP3D_4.0_obj_99.zip (docs/pipeline.md).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { unzipSync } from 'fflate';
import { BP3D_MODELS } from './bp3d/tables';

const ROOT = resolve(import.meta.dirname, '../..');
const SOURCES = resolve(process.env.PIPELINE_SOURCES ?? join(ROOT, 'tools/pipeline/sources'));
const BP3D = join(SOURCES, 'bodyparts3d/4.0');
const ZIP = join(BP3D, 'isa_BP3D_4.0_obj_99.zip');
const OBJ_DIR = join(BP3D, 'obj');

/** structureId → nazwa pojęcia FMA w BodyParts3D (prawa strona, jeśli istnieje) + docelowe trójkąty. */

function die(msg: string): never {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

const modelId = process.argv[2] ?? '';
const table = BP3D_MODELS[modelId];
if (!table) die(`Użycie: npx tsx tools/pipeline/bp3d-config.ts <${Object.keys(BP3D_MODELS).join(' | ')}>`);

for (const f of ['isa_element_parts.txt', 'isa_BP3D_4.0_obj_99.zip'])
  if (!existsSync(join(BP3D, f))) die(`Brak ${join(BP3D, f)} — zob. docs/pipeline.md (Źródła danych)`);

// nazwa pojęcia (małe litery) → pliki FJ
const filesByName = new Map<string, string[]>();
for (const line of readFileSync(join(BP3D, 'isa_element_parts.txt'), 'utf8').split('\n').slice(1)) {
  const [, name, file] = line.trim().split('\t');
  if (!name || !file) continue;
  const key = name.toLowerCase();
  filesByName.set(key, [...(filesByName.get(key) ?? []), file]);
}

let zipBytes: Uint8Array | null = null;

/** Wypakowuje wskazane pliki FJ*.obj z archiwum do OBJ_DIR (tylko te, których jeszcze nie ma). */
function extract(fileIds: string[]) {
  mkdirSync(OBJ_DIR, { recursive: true });
  const wanted = new Set(
    fileIds
      .filter((id) => !existsSync(join(OBJ_DIR, `${id}.obj`)))
      .map((id) => `isa_BP3D_4.0_obj_99/${id}.obj`),
  );
  if (!wanted.size) return;
  zipBytes ??= new Uint8Array(readFileSync(ZIP));
  const files = unzipSync(zipBytes, { filter: (f) => wanted.has(f.name) });
  for (const name of wanted) {
    const data = files[name];
    if (!data) die(`W archiwum brak ${name}`);
    writeFileSync(join(OBJ_DIR, name.split('/').pop()!), data);
  }
}

/** Liczba trójkątów w pliku OBJ (BodyParts3D: same trójkąty). */
function facesOf(fileId: string): number {
  return readFileSync(join(OBJ_DIR, `${fileId}.obj`), 'utf8')
    .split('\n')
    .filter((l) => l.startsWith('f ')).length;
}

/**
 * Bez dodatkowej decymacji: obj_99 to już 99% redukcji (jedyny poziom w BodyParts3D 4.0), więc bierzemy pełną siatkę.
 * Liczba z tabeli działa jako minimum (budżet sceny pilnuje pipeline: ≤ 300 tys. trójkątów).
 */
const fullDetail = (fileId: string, target: number) => Math.max(target, facesOf(fileId));

function centroidX(fileId: string): number {
  let sum = 0;
  let n = 0;
  for (const line of readFileSync(join(OBJ_DIR, `${fileId}.obj`), 'utf8').split('\n')) {
    if (line.startsWith('v ')) {
      sum += Number(line.split(/\s+/)[1]);
      n++;
    }
  }
  return sum / n;
}

type Mesh = {
  tissue?: 'muscle';
  name: string;
  structureId: string;
  side?: 'L' | 'R';
  source: { file: string };
  targetTriangles: number;
};

const meshes: Mesh[] = table.bones.flatMap(([structureId, fmaName, targetTriangles, opts]) => {
  const files = filesByName.get(fmaName);
  if (!files?.length) die(`Brak pojęcia „${fmaName}” w isa_element_parts.txt`);
  extract(files);
  let file: string;
  let side: 'R' | undefined = 'R';
  if (opts?.file) {
    if (!files.includes(opts.file)) die(`„${fmaName}”: nie ma pliku ${opts.file} (${files.join(', ')})`);
    file = opts.file;
    side = /\bright\b/.test(fmaName) ? 'R' : undefined;
  } else if (/\bright\b/.test(fmaName)) {
    if (files.length !== 1) die(`„${fmaName}”: oczekiwano 1 pliku, jest ${files.length}`);
    file = files[0]!;
    if (centroidX(file) >= 0) die(`„${fmaName}” (${file}) leży po +X — sprzeczne z konwencją (prawa = −X)`);
  } else if (files.length === 1) {
    // Kość nieparzysta (kręg, kość krzyżowa): jeden plik, środek przy płaszczyźnie pośrodkowej, bez strony.
    file = files[0]!;
    side = undefined;
    if (Math.abs(centroidX(file)) > 15)
      die(`„${fmaName}” (${file}) leży z dala od linii pośrodkowej — to na pewno kość nieparzysta?`);
  } else {
    const right = files.filter((f) => centroidX(f) < 0);
    if (files.length !== 2 || right.length !== 1)
      die(`„${fmaName}”: nie da się jednoznacznie wybrać prawej strony (${files.join(', ')})`);
    file = right[0]!;
  }
  const out: Mesh[] = [
    {
      name: side ? `${structureId}_${side}` : structureId,
      structureId,
      ...(side ? { side } : {}),
      source: { file: `bodyparts3d/4.0/obj/${file}.obj` },
      ...(opts?.tissue ? { tissue: opts.tissue } : {}),
      targetTriangles: opts?.reduce ? targetTriangles : fullDetail(file, targetTriangles),
    },
  ];
  if (opts?.left) {
    const left = filesByName.get(opts.left);
    if (left?.length !== 1) die(`„${opts.left}”: oczekiwano 1 pliku, jest ${left?.length ?? 0}`);
    extract(left);
    if (centroidX(left[0]!) <= 0)
      die(`„${opts.left}” (${left[0]}) leży po −X — sprzeczne z konwencją (lewa = +X)`);
    out.push({
      name: `${structureId}_L`,
      structureId,
      side: 'L',
      source: { file: `bodyparts3d/4.0/obj/${left[0]}.obj` },
      targetTriangles: opts?.reduce ? targetTriangles : fullDetail(left[0]!, targetTriangles),
    });
  }
  return out;
});

const config = {
  modelId,
  sourceIds: ['bodyparts3d'],
  compression: 'draco',
  import: { scale: 0.001, upAxis: 'Z', forwardAxis: 'Y' },
  center: 'bounds',
  budget: { maxTriangles: 300000, maxBytes: 10485760 },
  meshes,
};
writeFileSync(join(ROOT, `tools/pipeline/configs/${modelId}.json`), JSON.stringify(config, null, 2) + '\n');
console.log(`✓ configs/${modelId}.json — ${meshes.length} ${table.label} (BodyParts3D 4.0)`);
for (const m of meshes) console.log(`  ${m.name.padEnd(40)} ← ${m.source.file}`);
