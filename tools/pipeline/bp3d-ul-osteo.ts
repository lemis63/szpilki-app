// Generuje tools/pipeline/configs/ul-osteo.json z tabel BodyParts3D 4.0 (prawa kończyna górna, same kości)
// i wypakowuje potrzebne pliki OBJ z archiwum.
//
// Użycie: npx tsx tools/pipeline/bp3d-ul-osteo.ts
// Wymaga w <PIPELINE_SOURCES>/bodyparts3d/4.0/: isa_element_parts.txt, isa_BP3D_4.0_obj_99.zip (docs/pipeline.md).
//
// Strona: dla kości z pojęciem „right …” bierzemy jego jedyny plik; dla paliczków (tylko pojęcie ogólne, 2 pliki)
// wybieramy plik, którego środek leży po −X (BodyParts3D: prawa strona ciała = −X, docs/pipeline.md).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { unzipSync } from 'fflate';

const ROOT = resolve(import.meta.dirname, '../..');
const SOURCES = resolve(process.env.PIPELINE_SOURCES ?? join(ROOT, 'tools/pipeline/sources'));
const BP3D = join(SOURCES, 'bodyparts3d/4.0');
const ZIP = join(BP3D, 'isa_BP3D_4.0_obj_99.zip');
const OBJ_DIR = join(BP3D, 'obj');

/** structureId → nazwa pojęcia FMA w BodyParts3D (prawa strona, jeśli istnieje) + docelowe trójkąty. */
const BONES: [structureId: string, fmaName: string, targetTriangles: number][] = [
  ['clavicula', 'right clavicle', 6000],
  ['scapula', 'right scapula', 12000],
  ['humerus', 'right humerus', 12000],
  ['radius', 'right radius', 8000],
  ['ulna', 'right ulna', 8000],
  ['os-scaphoideum', 'right scaphoid', 3000],
  ['os-lunatum', 'right lunate', 3000],
  ['os-triquetrum', 'right triquetral', 3000],
  ['os-pisiforme', 'right pisiform', 3000],
  ['os-trapezium', 'right trapezium', 3000],
  ['os-trapezoideum', 'right trapezoid', 3000],
  ['os-capitatum', 'right capitate', 3000],
  ['os-hamatum', 'right hamate', 3000],
  ['os-metacarpi-i', 'right first metacarpal bone', 3000],
  ['os-metacarpi-ii', 'right second metacarpal bone', 3000],
  ['os-metacarpi-iii', 'right third metacarpal bone', 3000],
  ['os-metacarpi-iv', 'right fourth metacarpal bone', 3000],
  ['os-metacarpi-v', 'right fifth metacarpal bone', 3000],
  ['phalanx-proximalis-pollicis', 'proximal phalanx of thumb', 2000],
  ['phalanx-proximalis-digiti-ii-manus', 'proximal phalanx of index finger', 2000],
  ['phalanx-proximalis-digiti-iii-manus', 'proximal phalanx of middle finger', 2000],
  ['phalanx-proximalis-digiti-iv-manus', 'proximal phalanx of ring finger', 2000],
  ['phalanx-proximalis-digiti-v-manus', 'proximal phalanx of little finger', 2000],
  ['phalanx-media-digiti-ii-manus', 'middle phalanx of index finger', 2000],
  ['phalanx-media-digiti-iii-manus', 'middle phalanx of middle finger', 2000],
  ['phalanx-media-digiti-iv-manus', 'middle phalanx of ring finger', 2000],
  ['phalanx-media-digiti-v-manus', 'middle phalanx of little finger', 2000],
  ['phalanx-distalis-pollicis', 'distal phalanx of thumb', 2000],
  ['phalanx-distalis-digiti-ii-manus', 'distal phalanx of index finger', 2000],
  ['phalanx-distalis-digiti-iii-manus', 'distal phalanx of middle finger', 2000],
  ['phalanx-distalis-digiti-iv-manus', 'distal phalanx of ring finger', 2000],
  ['phalanx-distalis-digiti-v-manus', 'distal phalanx of little finger', 2000],
];

function die(msg: string): never {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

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

const meshes = BONES.map(([structureId, fmaName, targetTriangles]) => {
  const files = filesByName.get(fmaName);
  if (!files?.length) die(`Brak pojęcia „${fmaName}” w isa_element_parts.txt`);
  extract(files);
  let file: string;
  if (fmaName.startsWith('right ')) {
    if (files.length !== 1) die(`„${fmaName}”: oczekiwano 1 pliku, jest ${files.length}`);
    file = files[0]!;
    if (centroidX(file) >= 0) die(`„${fmaName}” (${file}) leży po +X — sprzeczne z konwencją (prawa = −X)`);
  } else {
    const right = files.filter((f) => centroidX(f) < 0);
    if (files.length !== 2 || right.length !== 1)
      die(`„${fmaName}”: nie da się jednoznacznie wybrać prawej strony (${files.join(', ')})`);
    file = right[0]!;
  }
  return {
    name: `${structureId}_R`,
    structureId,
    side: 'R',
    source: { file: `bodyparts3d/4.0/obj/${file}.obj` },
    targetTriangles,
  };
});

const config = {
  modelId: 'ul-osteo',
  sourceIds: ['bodyparts3d'],
  compression: 'draco',
  import: { scale: 0.001, upAxis: 'Z', forwardAxis: 'Y' },
  center: 'bounds',
  budget: { maxTriangles: 300000, maxBytes: 10485760 },
  meshes,
};
writeFileSync(join(ROOT, 'tools/pipeline/configs/ul-osteo.json'), JSON.stringify(config, null, 2) + '\n');
console.log(`✓ configs/ul-osteo.json — ${meshes.length} kości prawej kończyny górnej (BodyParts3D 4.0)`);
for (const m of meshes) console.log(`  ${m.name.padEnd(40)} ← ${m.source.file}`);
