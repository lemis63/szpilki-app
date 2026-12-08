// `npm run pipeline -- <modelId> [--compression=draco|meshopt|none] [--keep-temp]`
//
// configs/<modelId>.json → Blender (import, skala, decymacja, nazwy) → gltf-transform (Draco/Meshopt)
// → walidacja (nazwy meshy, budżet) → public/models/<modelId>.glb + content/models/<modelId>.json.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkBuiltModel, pipelineConfig, type PipelineConfig } from './config';
import { createIO, optimizeGlb, readMeshStats } from './optimize';

const ROOT = resolve(import.meta.dirname, '../..');
const SOURCES = resolve(process.env.PIPELINE_SOURCES ?? join(ROOT, 'tools/pipeline/sources'));

function die(msg: string): never {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const modelId = args.find((a) => !a.startsWith('--'));
  if (!modelId) die('Użycie: npm run pipeline -- <modelId> [--compression=draco|meshopt|none] [--keep-temp]');
  const compression = args.find((a) => a.startsWith('--compression='))?.split('=')[1];
  return { modelId, compression, keepTemp: args.includes('--keep-temp') };
}

function loadConfig(modelId: string, compression?: string): PipelineConfig {
  const file = join(ROOT, 'tools/pipeline/configs', `${modelId}.json`);
  if (!existsSync(file)) die(`Brak konfiguracji ${file}`);
  const raw = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  if (compression) raw.compression = compression;
  const parsed = pipelineConfig.safeParse(raw);
  if (!parsed.success)
    die(
      `Niepoprawna konfiguracja ${modelId}:\n  ` +
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n  '),
    );
  if (parsed.data.modelId !== modelId)
    die(`modelId w pliku („${parsed.data.modelId}”) ≠ nazwa pliku („${modelId}”)`);
  return parsed.data;
}

function checkStructures(cfg: PipelineConfig) {
  const dir = join(ROOT, 'content/structures');
  const known = new Map<string, { deprecated?: unknown }>();
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json')))
    for (const s of JSON.parse(readFileSync(join(dir, f), 'utf8')) as { id: string; deprecated?: unknown }[])
      known.set(s.id, s);
  for (const m of cfg.meshes) {
    const s = known.get(m.structureId);
    if (!s) die(`${m.name}: nieznana struktura „${m.structureId}” (content/structures)`);
    if (s.deprecated) die(`${m.name}: struktura „${m.structureId}” jest wycofana`);
  }
}

function findBlender(): string {
  if (process.env.BLENDER_PATH) return process.env.BLENDER_PATH;
  const candidates: string[] = [];
  const winRoot = 'C:/Program Files/Blender Foundation';
  if (existsSync(winRoot)) {
    const versions = readdirSync(winRoot)
      .filter((d) => /^Blender \d/.test(d))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    candidates.push(...versions.map((v) => `${winRoot}/${v}/blender.exe`));
  }
  candidates.push('/Applications/Blender.app/Contents/MacOS/Blender');
  return candidates.find((c) => existsSync(c)) ?? 'blender';
}

function runBlender(blender: string, jobPath: string) {
  const res = spawnSync(
    blender,
    ['-b', '--factory-startup', '-P', join(ROOT, 'tools/pipeline/blender_build.py'), '--', jobPath],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  if (res.error)
    die(`Nie udało się uruchomić Blendera (${blender}): ${res.error.message}. Ustaw BLENDER_PATH.`);
  const out = `${res.stdout}\n${res.stderr}`;
  for (const line of out.split('\n')) if (line.includes('[blender_build]')) console.log(`  ${line.trim()}`);
  if (res.status !== 0) {
    console.error(out.split('\n').slice(-30).join('\n'));
    die(`Blender zakończył się kodem ${res.status}`);
  }
}

function pinsUsingModel(modelId: string): number {
  const dir = join(ROOT, 'content/pins');
  if (!existsSync(dir)) return 0;
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as { modelId?: string }[])
    .filter((p) => p.modelId === modelId).length;
}

async function main() {
  const started = Date.now();
  const { modelId, compression, keepTemp } = parseArgs();
  const cfg = loadConfig(modelId, compression);
  checkStructures(cfg);

  const meshes = cfg.meshes.map((m) => {
    const file = join(SOURCES, m.source.file);
    if (!existsSync(file))
      die(
        `${m.name}: brak pliku źródłowego ${file}\n  Źródła: docs/pipeline.md (ustaw PIPELINE_SOURCES, jeśli trzymasz je gdzie indziej).`,
      );
    return {
      name: m.name,
      file,
      objects: m.source.objects ?? null,
      half: m.source.half ?? null,
      targetTriangles: m.targetTriangles,
      mirrorX: m.mirrorX,
      subdivide: m.subdivide,
      soft: Boolean(m.tissue && m.tissue !== 'bone'),
    };
  });

  const tmp = mkdtempSync(join(tmpdir(), `szpilki-pipeline-${modelId}-`));
  const job = {
    import: cfg.import,
    center: cfg.center,
    bakeAO: cfg.bakeAO,
    aoDistance: cfg.aoDistance,
    meshes,
    output: join(tmp, 'raw.glb'),
    report: join(tmp, 'report.json'),
  };
  writeFileSync(join(tmp, 'job.json'), JSON.stringify(job, null, 2));

  const blender = findBlender();
  console.log(`▶ ${modelId}: ${cfg.meshes.length} mesh(y), Blender: ${blender}`);
  runBlender(blender, join(tmp, 'job.json'));
  const report = JSON.parse(readFileSync(job.report, 'utf8')) as {
    meshes: { name: string; trianglesSource: number }[];
  };

  const optimized = join(tmp, `${modelId}.glb`);
  console.log(`▶ gltf-transform: dedup, prune, weld, ${cfg.compression}`);
  await optimizeGlb(job.output, optimized, cfg.compression);

  const io = await createIO();
  const built = { meshes: readMeshStats(await io.read(optimized)), bytes: statSync(optimized).size };
  const problems = checkBuiltModel(cfg, built);
  if (problems.length)
    die(`Walidacja wyniku nie przeszła:\n  ${problems.join('\n  ')}\n  (pliki tymczasowe: ${tmp})`);

  // Zapis wyników dopiero po udanej walidacji.
  const publicPath = `/models/${modelId}.glb`;
  copyFileSync(optimized, join(ROOT, 'public', publicPath));
  const contentHash = `sha256-${createHash('sha256').update(readFileSync(optimized)).digest('hex')}`;
  const modelFile = join(ROOT, 'content/models', `${modelId}.json`);
  const previousHash = existsSync(modelFile)
    ? (JSON.parse(readFileSync(modelFile, 'utf8')) as { contentHash?: string }).contentHash
    : undefined;
  const model = {
    id: modelId,
    src: publicPath,
    contentHash,
    meshes: Object.fromEntries(
      cfg.meshes.map((m) => [
        m.name,
        {
          structureId: m.structureId,
          ...(m.side ? { side: m.side } : {}),
          ...(m.tissue && m.tissue !== 'bone' ? { tissue: m.tissue } : {}),
          ...(m.thin ? { thin: true } : {}),
        },
      ]),
    ),
    sourceIds: cfg.sourceIds,
    ...(cfg.approximate ? { approximate: true } : {}),
  };
  writeFileSync(modelFile, JSON.stringify(model, null, 2) + '\n');

  // Podsumowanie
  const rawBytes = statSync(job.output).size;
  const kb = (b: number) => `${(b / 1024).toFixed(1)} KB`;
  console.log(`\n✓ ${modelId} gotowy w ${((Date.now() - started) / 1000).toFixed(1)} s`);
  for (const m of built.meshes) {
    const src = report.meshes.find((r) => r.name === m.name)?.trianglesSource;
    console.log(
      `  ${m.name.padEnd(40)} ${String(src ?? '?').padStart(8)} → ${String(m.triangles).padStart(7)} trójkątów`,
    );
  }
  const tris = built.meshes.reduce((s, m) => s + m.triangles, 0);
  console.log(`  Razem: ${tris} / ${cfg.budget.maxTriangles} trójkątów`);
  console.log(
    `  Rozmiar: ${kb(rawBytes)} (Blender) → ${kb(built.bytes)} (${cfg.compression}), budżet ${kb(cfg.budget.maxBytes)}`,
  );
  console.log(`  → public${publicPath}\n  → content/models/${modelId}.json`);

  if (previousHash && previousHash !== contentHash) {
    const pins = pinsUsingModel(modelId);
    if (pins > 0) console.warn(`⚠ Model się zmienił, a wskazuje go ${pins} szpilek — sprawdź je w /editor.`);
  }
  if (keepTemp) console.log(`  (pliki tymczasowe: ${tmp})`);
  else rmSync(tmp, { recursive: true, force: true });
}

await main();
