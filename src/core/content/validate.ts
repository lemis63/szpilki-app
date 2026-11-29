/**
 * Walidacja spójności całej treści. Czysta funkcja — dostęp do plików wstrzykuje wywołujący
 * (CLI: tools/content-check.ts), dzięki czemu logika jest testowalna i nie zależy od fs.
 */
import type { z } from 'zod';
import {
  meshNameFor,
  model3d,
  pinsFile,
  plate2d,
  sectionsFile,
  sourcesFile,
  structuresFile,
  type Model3D,
  type Pin,
  type Plate2D,
  type Section,
  type Source,
  type Structure,
} from './schemas';

export interface RawFile {
  /** Ścieżka do komunikatów, np. "content/structures/ul-osteo.json". */
  file: string;
  data: unknown;
}

export interface ContentInput {
  structures: RawFile[];
  sections: RawFile;
  sources: RawFile;
  models: RawFile[];
  plates: RawFile[];
  pins: RawFile[];
}

export interface AssetAccess {
  /** sha256 pliku z public/ w formacie "sha256-<hex>" lub null, gdy plik nie istnieje. */
  hashOf: (publicPath: string) => string | null;
}

export interface Issue {
  file: string;
  path: string;
  message: string;
}

export interface ContentBundle {
  structures: Structure[];
  sections: Section[];
  sources: Source[];
  models: Model3D[];
  plates: Plate2D[];
  pins: Pin[];
}

function parse<T>(schema: z.ZodType<T>, raw: RawFile, issues: Issue[]): T | null {
  const result = schema.safeParse(raw.data);
  if (result.success) return result.data;
  for (const err of result.error.issues) {
    issues.push({ file: raw.file, path: err.path.join('.') || '(root)', message: err.message });
  }
  return null;
}

export function validateContent(
  input: ContentInput,
  assets: AssetAccess,
): { issues: Issue[]; bundle: ContentBundle } {
  const issues: Issue[] = [];
  const add = (file: string, path: string, message: string) => issues.push({ file, path, message });

  // ── 1. Schematy ──────────────────────────────────────────────────────
  const structureEntries = input.structures.flatMap((raw) =>
    (parse(structuresFile, raw, issues) ?? []).map((s, i) => ({ s, file: raw.file, i })),
  );
  const sections = parse(sectionsFile, input.sections, issues) ?? [];
  const sources = parse(sourcesFile, input.sources, issues) ?? [];
  const models = input.models.flatMap((raw) => {
    const m = parse(model3d, raw, issues);
    return m ? [{ m, file: raw.file }] : [];
  });
  const plates = input.plates.flatMap((raw) => {
    const p = parse(plate2d, raw, issues);
    return p ? [{ p, file: raw.file }] : [];
  });
  const pinEntries = input.pins.flatMap((raw) =>
    (parse(pinsFile, raw, issues) ?? []).map((p, i) => ({ p, file: raw.file, i })),
  );

  // ── 2. Unikalność ID ─────────────────────────────────────────────────
  function uniq<T>(items: T[], id: (t: T) => string, where: (t: T) => [string, string], what: string) {
    const seen = new Set<string>();
    for (const item of items) {
      const key = id(item);
      if (seen.has(key)) add(...where(item), `zduplikowane id ${what} „${key}”`);
      seen.add(key);
    }
    return seen;
  }
  const structureIds = uniq(
    structureEntries,
    (e) => e.s.id,
    (e) => [e.file, `${e.i}.id`],
    'struktury',
  );
  const sectionIds = uniq(
    sections,
    (s) => s.id,
    () => [input.sections.file, 'id'],
    'działu',
  );
  const sourceIds = uniq(
    sources,
    (s) => s.id,
    () => [input.sources.file, 'id'],
    'źródła',
  );
  const modelIds = uniq(
    models,
    (e) => e.m.id,
    (e) => [e.file, 'id'],
    'modelu',
  );
  const plateIds = uniq(
    plates,
    (e) => e.p.id,
    (e) => [e.file, 'id'],
    'planszy',
  );
  uniq(
    pinEntries,
    (e) => e.p.id,
    (e) => [e.file, `${e.i}.id`],
    'szpilki',
  );

  // ── 3. Referencje struktur ──────────────────────────────────────────
  const byId = new Map(structureEntries.map((e) => [e.s.id, e.s]));
  for (const { s, file, i } of structureEntries) {
    for (const sec of s.sectionIds)
      if (!sectionIds.has(sec)) add(file, `${i}.sectionIds`, `nieznany dział „${sec}”`);
    if (s.partOf) {
      if (!structureIds.has(s.partOf)) add(file, `${i}.partOf`, `nieznana struktura „${s.partOf}”`);
      if (s.partOf === s.id) add(file, `${i}.partOf`, 'struktura nie może być częścią samej siebie');
    }
    if (s.deprecated && !structureIds.has(s.deprecated.replacedBy))
      add(file, `${i}.deprecated.replacedBy`, `nieznana struktura „${s.deprecated.replacedBy}”`);
  }

  // ── 4. Działy ────────────────────────────────────────────────────────
  for (const sec of sections) {
    for (const id of sec.modelIds)
      if (!modelIds.has(id)) add(input.sections.file, `${sec.id}.modelIds`, `nieznany model „${id}”`);
    for (const id of sec.plateIds)
      if (!plateIds.has(id)) add(input.sections.file, `${sec.id}.plateIds`, `nieznana plansza „${id}”`);
  }

  // ── 5. Modele 3D ─────────────────────────────────────────────────────
  const modelById = new Map(models.map((e) => [e.m.id, e.m]));
  for (const { m, file } of models) {
    for (const id of m.sourceIds) if (!sourceIds.has(id)) add(file, 'sourceIds', `nieznane źródło „${id}”`);
    for (const [mesh, ref] of Object.entries(m.meshes)) {
      if (!structureIds.has(ref.structureId))
        add(file, `meshes.${mesh}`, `nieznana struktura „${ref.structureId}”`);
      const expected = meshNameFor(ref.structureId, ref.side);
      if (mesh !== expected)
        add(file, `meshes.${mesh}`, `nazwa mesha powinna brzmieć „${expected}”`);
    }
    const hash = assets.hashOf(m.src);
    if (hash === null) add(file, 'src', `brak pliku public${m.src}`);
    else if (hash !== m.contentHash)
      add(
        file,
        'contentHash',
        `plik public${m.src} zmienił się (aktualny: ${hash}) — sprawdź szpilki i zaktualizuj hash`,
      );
  }

  // ── 6. Plansze 2D ────────────────────────────────────────────────────
  for (const { p, file } of plates) {
    for (const id of p.sourceIds) if (!sourceIds.has(id)) add(file, 'sourceIds', `nieznane źródło „${id}”`);
    for (const id of p.sectionIds) if (!sectionIds.has(id)) add(file, 'sectionIds', `nieznany dział „${id}”`);
    if (assets.hashOf(p.src) === null) add(file, 'src', `brak pliku public${p.src}`);
  }

  // ── 7. Szpilki ───────────────────────────────────────────────────────
  for (const { p, file, i } of pinEntries) {
    const at = (k: string) => `${i}.${k}`;
    const target = byId.get(p.structureId);
    if (!target) add(file, at('structureId'), `nieznana struktura „${p.structureId}”`);
    else if (target.deprecated)
      add(file, at('structureId'), `struktura wycofana — użyj „${target.deprecated.replacedBy}”`);
    if (!sectionIds.has(p.sectionId)) add(file, at('sectionId'), `nieznany dział „${p.sectionId}”`);
    if (p.side && target && target.paired === false)
      add(file, at('side'), 'struktura nieparzysta nie może mieć strony');

    if (p.kind === '3d') {
      const model = modelById.get(p.modelId);
      if (!model) add(file, at('modelId'), `nieznany model „${p.modelId}”`);
      else {
        if (!(p.anchor.mesh in model.meshes))
          add(file, at('anchor.mesh'), `model „${p.modelId}” nie ma mesha „${p.anchor.mesh}”`);
        for (const h of p.hiddenMeshes ?? []) {
          if (!(h in model.meshes)) add(file, at('hiddenMeshes'), `model „${p.modelId}” nie ma mesha „${h}”`);
          if (h === p.anchor.mesh) add(file, at('hiddenMeshes'), 'szpilka nie może ukrywać własnego mesha');
        }
      }
    } else if (!plateIds.has(p.plateId)) {
      add(file, at('plateId'), `nieznana plansza „${p.plateId}”`);
    }
  }

  return {
    issues,
    bundle: {
      structures: structureEntries.map((e) => e.s),
      sections,
      sources,
      models: models.map((e) => e.m),
      plates: plates.map((e) => e.p),
      pins: pinEntries.map((e) => e.p),
    },
  };
}
