/**
 * Schematy treści (content/). Źródło prawdy dla typów — zob. docs/ARCHITEKTURA.md.
 * Czysty TS + Zod: bez React/three/dexie (zasada z CLAUDE.md).
 * strictObject: nieznany klucz = błąd (łapie literówki w ręcznie edytowanych JSON-ach).
 */
import { z } from 'zod';

/** kebab-case ASCII, np. "tuberculum-majus-humeri". Stały na zawsze. */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Nazwa mesha w .glb: <structureId>_<L|R> dla kości parzystych (np. "humerus_R"), samo <structureId> dla nieparzystych (np. "os-sacrum"). */
export const MESH_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:_(L|R))?$/;

/** Oczekiwana nazwa mesha dla struktury i strony. */
export function meshNameFor(structureId: string, side?: 'L' | 'R'): string {
  return side ? `${structureId}_${side}` : structureId;
}
/** Id szpilki: p3d.<sekcja>.<numer> / p2d.<sekcja>.<numer>, np. "p3d.ul-osteo.0001". */
export const PIN_ID_RE = /^p(2d|3d)\.[a-z0-9-]+\.\d{4,}$/;

const text = z
  .string()
  .min(1)
  .refine((s) => s === s.trim() && !/\s{2,}/.test(s), 'bez spacji na brzegach i podwójnych spacji');

export const slug = z.string().regex(SLUG_RE, 'id musi być kebab-case ASCII');
export const answerLang = z.enum(['pl', 'la', 'en']);
export const side = z.enum(['L', 'R']);
const vec3 = z.tuple([z.number(), z.number(), z.number()]);
const unit = z.number().min(0).max(1);

export const structureNames = z.strictObject({ pl: text, la: text, en: text.optional() });

export const structure = z.strictObject({
  id: slug,
  names: structureNames,
  synonyms: z.partialRecord(answerLang, z.array(text)).optional(),
  sectionIds: z.array(slug).min(1),
  /** Struktura nadrzędna (np. guzek → kość). Hierarchia, nie grupa. */
  partOf: slug.optional(),
  /** Parzysta (ma stronę L/P). */
  paired: z.boolean().optional(),
  refs: z.strictObject({ fma: z.string().optional(), ta2: z.string().optional() }).optional(),
  deprecated: z.strictObject({ replacedBy: slug }).optional(),
});

export const section = z.strictObject({
  id: slug,
  names: z.strictObject({ pl: text, en: text }),
  modelIds: z.array(slug),
  plateIds: z.array(slug),
  order: z.number().int(),
});

export const source = z.strictObject({
  id: slug,
  title: text,
  author: text.optional(),
  license: text,
  licenseUrl: z.url().optional(),
  url: z.url(),
  modified: z.boolean(),
  derivativeUrl: z.url().optional(),
  note: z.strictObject({ pl: text, en: text }).optional(),
});

export const model3d = z.strictObject({
  id: slug,
  /** Ścieżka względem public/, np. "/models/ul-osteo.glb". */
  src: z.string().regex(/^\/models\/[a-z0-9-]+\.glb$/),
  /** sha256 pliku .glb — content:check wykrywa podmianę modelu bez aktualizacji szpilek. */
  contentHash: z.string().regex(/^sha256-[0-9a-f]{64}$/),
  meshes: z.record(
    z.string().regex(MESH_NAME_RE),
    z.strictObject({
      structureId: slug,
      side: side.optional(),
      /** Tkanka mesha (kolor w viewerze); brak = kość. Mięśnie: --color-muscle, więzadła i chrząstki: --color-ligament. */
      tissue: z.enum(['bone', 'muscle', 'ligament', 'nerve', 'artery', 'vein', 'organ']).optional(),
      /** Cienka rurka (oskrzele, naczynie) — edytor stawia szpilkę bez wymogu otoczenia tym samym meshem. */
      thin: z.boolean().optional(),
    }),
  ),
  sourceIds: z.array(slug).min(1),
  /** Przybliżona geometria (np. model testowy) — nie do szpilek produkcyjnych. */
  approximate: z.boolean().optional(),
});

export const plate2d = z.strictObject({
  id: slug,
  src: z.string().regex(/^\/plates\/[a-z0-9-]+\.(webp|png|jpg)$/),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  sectionIds: z.array(slug).min(1),
  sourceIds: z.array(slug).min(1),
});

const pinBase = {
  id: z.string().regex(PIN_ID_RE),
  structureId: slug,
  sectionId: slug,
  side: side.optional(),
  createdAt: z.iso.date(),
};

export const pin3d = z.strictObject({
  ...pinBase,
  kind: z.literal('3d'),
  modelId: slug,
  anchor: z.strictObject({ mesh: z.string().regex(MESH_NAME_RE), point: vec3, normal: vec3 }),
  camera: z.strictObject({ position: vec3, target: vec3, fov: z.number().min(5).max(120) }),
  hiddenMeshes: z.array(z.string()).optional(),
});

export const pin2d = z.strictObject({
  ...pinBase,
  kind: z.literal('2d'),
  plateId: slug,
  point: z.strictObject({ x: unit, y: unit }),
  zoom: z.strictObject({ x: unit, y: unit, w: unit, h: unit }).optional(),
});

export const pin = z.discriminatedUnion('kind', [pin3d, pin2d]);

export const structuresFile = z.array(structure);
export const sectionsFile = z.array(section);
export const sourcesFile = z.array(source);
export const pinsFile = z.array(pin);

export type AnswerLang = z.infer<typeof answerLang>;
export type Side = z.infer<typeof side>;
export type StructureNames = z.infer<typeof structureNames>;
export type Structure = z.infer<typeof structure>;
export type Section = z.infer<typeof section>;
export type Source = z.infer<typeof source>;
export type Model3D = z.infer<typeof model3d>;
export type Plate2D = z.infer<typeof plate2d>;
export type Pin3D = z.infer<typeof pin3d>;
export type Pin2D = z.infer<typeof pin2d>;
export type Pin = z.infer<typeof pin>;
