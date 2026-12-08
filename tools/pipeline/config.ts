// Schemat konfiguracji pipeline modeli 3D (tools/pipeline/configs/<modelId>.json).
import { z } from 'zod';
import { MESH_NAME_RE, meshNameFor, SLUG_RE } from '../../src/core/content/schemas';

const axis = z.enum(['X', 'Y', 'Z', '-X', '-Y', '-Z']);

export const meshJob = z.strictObject({
  /** Nazwa mesha w wynikowym .glb: <structureId>_<L|R>. */
  name: z.string().regex(MESH_NAME_RE),
  structureId: z.string().regex(SLUG_RE),
  /** Strona kości parzystej; brak = kość nieparzysta (kręg, kość krzyżowa). */
  side: z.enum(['L', 'R']).optional(),
  source: z.strictObject({
    /** Ścieżka względem katalogu źródeł (PIPELINE_SOURCES, domyślnie tools/pipeline/sources/). */
    file: z.string().regex(/\.(stl|obj|glb|gltf|blend)$/i, 'obsługiwane: .stl .obj .glb .gltf .blend'),
    /** Dla .blend/.glb/.gltf: nazwy obiektów do wzięcia (łączone w jeden mesh). Brak = wszystkie. */
    objects: z.array(z.string().min(1)).optional(),
    /**
     * Zostaw tylko rozłączne części siatki leżące po danej stronie płaszczyzny X=0 źródła
     * (np. plik z parą kości). BodyParts3D: "-X" = prawa strona ciała, "+X" = lewa.
     */
    half: z.enum(['-X', '+X']).optional(),
  }),
  /** Tkanka (kolor w viewerze); brak = kość. */
  tissue: z.enum(['bone', 'muscle', 'ligament', 'nerve', 'artery', 'vein', 'organ']).optional(),
  /** Cienka rurka (np. oskrzele z krzywej Z-Anatomy) — edytor nie wymaga wokół punktu pasa tego samego mesha. */
  thin: z.boolean().optional(),
  /** Docelowa liczba trójkątów po decymacji (jeśli źródło ma mniej — bez zmian). */
  targetTriangles: z.number().int().min(100),
  /** Poziomy wygładzenia (Catmull-Clark) po decymacji — kanciaste siatki źródła (Z-Anatomy); ×4 trójkąty na poziom. */
  subdivide: z.number().int().min(0).max(2).default(0),
  /** Odbicie lustrzane w osi X (np. lewa kość z prawej). */
  mirrorX: z.boolean().default(false),
});

export const pipelineConfig = z
  .strictObject({
    modelId: z.string().regex(SLUG_RE),
    sourceIds: z.array(z.string().regex(SLUG_RE)).min(1),
    approximate: z.boolean().default(false),
    compression: z.enum(['draco', 'meshopt', 'none']).default('draco'),
    import: z.strictObject({
      /** Skala do metrów (BodyParts3D: mm → 0.001). */
      scale: z.number().positive(),
      /** Osie układu źródła (dla .stl/.obj; .glb i .blend mają własną konwencję). */
      upAxis: axis.default('Z'),
      forwardAxis: axis.default('Y'),
    }),
    /** "bounds": środek prostopadłościanu otaczającego całego modelu → (0,0,0). */
    center: z.enum(['bounds', 'none']).default('bounds'),
    /**
     * Wypalenie okluzji otoczenia (Cycles) do kolorów wierzchołków: zagłębienia i szczeliny między strukturami ciemniejsze,
     * bez kosztu w czasie rysowania (iPhone). aoDistance — zasięg cienia w metrach.
     */
    bakeAO: z.boolean().default(false),
    aoDistance: z.number().positive().max(0.2).default(0.02),
    budget: z.strictObject({
      maxTriangles: z.number().int().positive().default(300_000),
      maxBytes: z
        .number()
        .int()
        .positive()
        .default(10 * 1024 * 1024),
    }),
    meshes: z.array(meshJob).min(1),
  })
  .superRefine((cfg, ctx) => {
    const seen = new Set<string>();
    cfg.meshes.forEach((m, i) => {
      if (seen.has(m.name))
        ctx.addIssue({
          code: 'custom',
          path: ['meshes', i, 'name'],
          message: `powtórzona nazwa „${m.name}”`,
        });
      seen.add(m.name);
      if (m.name !== meshNameFor(m.structureId, m.side))
        ctx.addIssue({
          code: 'custom',
          path: ['meshes', i, 'name'],
          message: `nazwa musi brzmieć „${meshNameFor(m.structureId, m.side)}”`,
        });
    });
    const total = cfg.meshes.reduce((s, m) => s + m.targetTriangles, 0);
    if (total > cfg.budget.maxTriangles)
      ctx.addIssue({
        code: 'custom',
        path: ['meshes'],
        message: `suma targetTriangles (${total}) przekracza budżet ${cfg.budget.maxTriangles}`,
      });
  });

export type PipelineConfig = z.infer<typeof pipelineConfig>;
export type MeshJob = z.infer<typeof meshJob>;

export interface BuiltMesh {
  name: string;
  triangles: number;
}

/** Sprawdza wynik pipeline względem konfiguracji. Zwraca listę problemów (pusta = OK). */
export function checkBuiltModel(
  cfg: PipelineConfig,
  built: { meshes: BuiltMesh[]; bytes: number },
): string[] {
  const problems: string[] = [];
  const expected = new Set(cfg.meshes.map((m) => m.name));
  const actual = new Set(built.meshes.map((m) => m.name));
  for (const name of expected) if (!actual.has(name)) problems.push(`brak mesha „${name}” w wyniku`);
  for (const name of actual) if (!expected.has(name)) problems.push(`nieoczekiwany mesh „${name}” w wyniku`);
  if (actual.size !== built.meshes.length) problems.push('zduplikowane nazwy meshy w wyniku');

  const tris = built.meshes.reduce((s, m) => s + m.triangles, 0);
  if (tris > cfg.budget.maxTriangles) problems.push(`trójkątów ${tris} > budżet ${cfg.budget.maxTriangles}`);
  if (built.bytes > cfg.budget.maxBytes)
    problems.push(`rozmiar ${built.bytes} B > budżet ${cfg.budget.maxBytes} B`);
  return problems;
}
