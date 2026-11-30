// Migracja rozdziału słownika ze starego projektu (C:\anatomia\content\...) do nowego schematu struktur.
// Decyzje (co pominąć, zmiany id, poprawki nazw, przynależność cech do kości) są w tools/migrate/chapters/<dział>.ts.
//
// Ze starego formatu bierzemy WYŁĄCZNIE id + nazwy PL/LA/EN. Notatki, „facts”, ryciny i todo są pomijane
// (aplikacja nie zawiera teorii — zob. CLAUDE.md).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { structuresFile, type Structure, type StructureNames } from '../../src/core/content/schemas';

interface LegacyStructure {
  id: string;
  names: { pl: string; la?: string; en?: string };
  type: string;
}
interface LegacyEntity {
  id: string;
  facts?: { landmarks?: string[] };
}

export interface ChapterMigration {
  /** Id działu w nowej aplikacji (sectionIds struktur). */
  section: string;
  /** Katalog rozdziału w starym projekcie (structures.json + entities.json). */
  src: string;
  /** Plik wynikowy, np. content/structures/ll-osteo.json. */
  out: string;
  /** Pomijane struktury starego projektu (klucz: stare id) z powodem. */
  drop: Record<string, string>;
  /** Zmiana id: stare → nowe (kości `bone-*` → łacińskie slugi, ujednoznacznienie ogólnych id). */
  rename: Record<string, string>;
  /** Stare id, które idą na początek pliku (zwykle kości), w tej kolejności. */
  first?: string[];
  /** Encja (lekcja) starego projektu → NOWE id kości, do której należą jej cechy (undefined = brak). */
  entityBone: Record<string, string | undefined>;
  /** Dodatkowe przynależności: stare id → NOWE id struktury nadrzędnej (pierwszeństwo przed entityBone). */
  partOfExtra?: Record<string, string>;
  /** Poprawki nazw (klucz: stare id). */
  laFix?: Record<string, string>;
  enFix?: Record<string, string>;
  /** Identyfikatory FMA (klucz: NOWE id). */
  fma?: Record<string, string>;
  /** Struktury dodane od zera (brakujące w starym słowniku), wstawiane na początek. */
  extra?: { id: string; names: StructureNames; partOf?: string; fma?: string }[];
  /** Cechy ogólne (stare id) występujące na wielu kościach — nie dostają partOf z encji (np. wyrostek kolczysty). */
  generic?: string[];
  /** Czy struktury działu są parzyste (mają stronę L/P). Kręgosłup: false. Domyślnie true. */
  paired?: boolean;
  /** Wyjątki od `paired`: NOWE id struktur nieparzystych w dziale parzystym (np. mostek wśród żeber). */
  unpaired?: string[];
  /**
   * Inne rozdziały starego projektu (katalogi ze structures.json), z których bierzemy struktury wskazane przez encje
   * tego rozdziału, a zdefiniowane gdzie indziej (np. głowa żebra opisana w rozdziale o kręgosłupie).
   */
  borrowFrom?: string[];
  /**
   * Bierzemy tylko struktury tych typów starego słownika (np. ['muscle']); reszta pominięta z powodem „typ …”
   * (przyczepy, ruchy, nerwy — teoria albo inne działy).
   */
  keepTypes?: string[];
  /** Stare id z innych rozdziałów (`borrowFrom`) dołączane jawnie, gdy encje ich nie wskazują (np. m. czworoboczny z szyi). */
  include?: string[];
}

export interface MigrationResult {
  structures: Structure[];
  changes: string[];
  dropped: number;
}

export function migrateChapter(cfg: ChapterMigration): MigrationResult {
  const legacy = JSON.parse(readFileSync(join(cfg.src, 'structures.json'), 'utf8')) as LegacyStructure[];
  const entities = JSON.parse(readFileSync(join(cfg.src, 'entities.json'), 'utf8')) as LegacyEntity[];
  const legacyById = new Map(legacy.map((s) => [s.id, s]));
  for (const dir of cfg.borrowFrom ?? [])
    for (const s of JSON.parse(readFileSync(join(dir, 'structures.json'), 'utf8')) as LegacyStructure[])
      if (!legacyById.has(s.id)) legacyById.set(s.id, s);
  const pairedFor = (id: string) => (cfg.unpaired?.includes(id) ? false : (cfg.paired ?? true));

  const partOf = new Map<string, string>(Object.entries(cfg.partOfExtra ?? {}));
  const order: string[] = [...(cfg.first ?? [])];
  for (const e of entities) {
    if (!(e.id in cfg.entityBone)) throw new Error(`Nieznana encja „${e.id}” — dopisz ją do entityBone`);
    const bone = cfg.entityBone[e.id];
    for (const id of e.facts?.landmarks ?? []) {
      if (!order.includes(id)) order.push(id);
      if (bone && !partOf.has(id) && !cfg.generic?.includes(id)) partOf.set(id, bone);
    }
  }
  const drop: Record<string, string> = { ...cfg.drop };
  if (cfg.keepTypes)
    for (const s of legacy) if (!cfg.keepTypes.includes(s.type)) drop[s.id] ??= `typ „${s.type}”`;
  for (const s of legacy) if (!order.includes(s.id) && !(s.id in drop)) order.push(s.id);
  for (const id of cfg.include ?? []) if (!order.includes(id)) order.push(id);

  const changes: string[] = [];
  const out: Structure[] = (cfg.extra ?? []).map((x) => {
    changes.push(`NOWA ${x.id}: „${x.names.pl}” / „${x.names.la}”`);
    return {
      id: x.id,
      names: x.names,
      sectionIds: [cfg.section],
      ...(x.partOf ? { partOf: x.partOf } : {}),
      paired: pairedFor(x.id),
      ...(x.fma ? { refs: { fma: x.fma } } : {}),
    };
  });

  for (const legacyId of order) {
    if (legacyId in drop) continue;
    const src = legacyById.get(legacyId);
    if (!src) throw new Error(`Brak struktury „${legacyId}” w structures.json`);

    const id = cfg.rename[legacyId] ?? legacyId;
    const la = cfg.laFix?.[legacyId] ?? src.names.la;
    const en = cfg.enFix?.[legacyId] ?? src.names.en;
    if (!la) throw new Error(`Brak łaciny dla „${legacyId}” — dodaj do laFix albo drop`);
    if (la !== src.names.la) changes.push(`LA  ${id}: „${src.names.la ?? '—'}” → „${la}”`);
    if (en !== src.names.en) changes.push(`EN  ${id}: „${src.names.en ?? '—'}” → „${en}”`);
    if (id !== legacyId) changes.push(`ID  ${legacyId} → ${id}`);

    const parent = partOf.get(legacyId);
    out.push({
      id,
      names: { pl: src.names.pl, la, ...(en ? { en } : {}) },
      sectionIds: [cfg.section],
      ...(parent ? { partOf: parent } : {}),
      paired: pairedFor(id),
      ...(cfg.fma?.[id] ? { refs: { fma: cfg.fma[id] } } : {}),
    });
  }

  return { structures: structuresFile.parse(out), changes, dropped: Object.keys(drop).length }; // twarda walidacja przed zapisem
}

export function writeMigration(cfg: ChapterMigration): void {
  const { structures, changes, dropped } = migrateChapter(cfg);
  writeFileSync(cfg.out, JSON.stringify(structures, null, 2) + '\n');
  console.log(`✓ Zapisano ${structures.length} struktur → ${cfg.out}`);
  console.log(`  Pominięto ${dropped} (w tym jawnie: ${Object.keys(cfg.drop).join(', ') || '—'})`);
  console.log(`  Bez EN: ${structures.filter((s) => !s.names.en).length}`);
  console.log(`  Zmiany względem źródła (${changes.length}):\n    ${changes.join('\n    ')}`);
}
