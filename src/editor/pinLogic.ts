/** Logika edytora szpilek (bez UI) — testowana w pinLogic.test.ts. */
import type { CameraView, Vec3 } from '@/core/camera';
import type { Model3D, Pin, Pin3D, Side, Structure } from '@/core/content/schemas';

/** Kolejne id szpilki w dziale: p3d.<dział>.<NNNN> (najwyższy numer + 1). */
export function nextPinId(pins: readonly Pin[], sectionId: string, kind: '3d' | '2d' = '3d'): string {
  const prefix = `p${kind}.${sectionId}.`;
  const max = pins
    .filter((p) => p.id.startsWith(prefix))
    .reduce((m, p) => Math.max(m, Number(p.id.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

/** Małe litery, bez polskich znaków i diakrytyków — do wyszukiwania. */
export function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ł/g, 'l');
}

/**
 * Struktury do wyboru dla szpilki: pasujące do zapytania (wszystkie słowa w PL/LA/EN),
 * najpierw kość trafionego mesha i jej części. Pusta fraza = tylko kość i jej części.
 */
export function rankStructures(
  structures: readonly Structure[],
  query: string,
  boneId: string | null,
  limit = 15,
): Structure[] {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const onBone = (s: Structure) => boneId !== null && (s.id === boneId || s.partOf === boneId);
  const matches = structures.filter((s) => {
    if (s.deprecated) return false;
    if (!words.length) return onBone(s);
    const hay = normalizeSearch(`${s.names.pl} ${s.names.la} ${s.names.en ?? ''} ${s.id}`);
    return words.every((w) => hay.includes(w));
  });
  return matches
    .map((s, i) => ({ s, i, rank: s.id === boneId ? 0 : onBone(s) ? 1 : 2 }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.s);
}

/** Szkic szpilki w edytorze: jak Pin3D, ale bez id (nadawane przy zapisie) i z opcjonalnymi polami. */
export interface PinDraft {
  id?: string;
  structureId: string | null;
  modelId: string;
  sectionId: string;
  side?: Side;
  anchor: Pin3D['anchor'];
  camera: CameraView | null;
  createdAt?: string;
  /** Skąd pochodzi szkic (do podpowiedzi w UI). */
  origin: 'click' | 'hotspot' | 'existing';
}

export function draftFromHit(
  hit: { mesh: string; point: Vec3; normal: Vec3 },
  model: Model3D,
  sectionId: string,
): PinDraft {
  const ref = model.meshes[hit.mesh];
  return {
    structureId: null,
    modelId: model.id,
    sectionId,
    ...(ref?.side ? { side: ref.side } : {}),
    anchor: { mesh: hit.mesh, point: hit.point, normal: hit.normal },
    camera: null,
    origin: 'click',
  };
}

export function draftFromPin(pin: Pin3D): PinDraft {
  return {
    id: pin.id,
    structureId: pin.structureId,
    modelId: pin.modelId,
    sectionId: pin.sectionId,
    ...(pin.side ? { side: pin.side } : {}),
    anchor: pin.anchor,
    camera: pin.camera,
    createdAt: pin.createdAt,
    origin: 'existing',
  };
}

export type DraftProblem = 'structure' | 'camera';

export function draftProblems(d: PinDraft): DraftProblem[] {
  const out: DraftProblem[] = [];
  if (!d.structureId) out.push('structure');
  if (!d.camera) out.push('camera');
  return out;
}

/** Zamienia kompletny szkic na Pin3D (nowe id, gdy go nie ma). */
export function finalizeDraft(d: PinDraft, pins: readonly Pin[], today: string): Pin3D {
  if (!d.structureId || !d.camera) throw new Error('Szkic niekompletny');
  return {
    id: d.id ?? nextPinId(pins, d.sectionId, '3d'),
    kind: '3d',
    structureId: d.structureId,
    sectionId: d.sectionId,
    ...(d.side ? { side: d.side } : {}),
    createdAt: d.createdAt ?? today,
    modelId: d.modelId,
    anchor: d.anchor,
    camera: d.camera,
  };
}

/** Wstawia lub podmienia szpilkę (po id). */
export function upsertPin(pins: readonly Pin[], pin: Pin): Pin[] {
  const i = pins.findIndex((p) => p.id === pin.id);
  return i === -1 ? [...pins, pin] : pins.map((p, j) => (j === i ? pin : p));
}

export interface LegacyHotspots {
  modelId: string;
  mesh: string;
  hotspots: Record<string, { position: Vec3; normal: Vec3 }>;
}

/**
 * Pierwsze ujęcie z listy kandydatów, z którego punkt jest widoczny; gdy żadne — pierwszy kandydat
 * z flagą visible=false (autor poprawia ręcznie).
 */
export function chooseVisibleView(
  candidates: readonly CameraView[],
  isVisible: (view: CameraView) => boolean,
): { view: CameraView; visible: boolean } | null {
  const visible = candidates.find(isVisible);
  if (visible) return { view: visible, visible: true };
  return candidates[0] ? { view: candidates[0], visible: false } : null;
}

/**
 * Szkice z hotspotów starego projektu: struktura z klucza, ujęcie z `viewFor` (automatyczne, widoczne).
 * Pomija struktury, które mają już szpilkę na tym meshu.
 */
export function draftsFromHotspots(
  legacy: LegacyHotspots,
  model: Model3D,
  sectionId: string,
  existing: readonly Pin[],
  knownStructure: (id: string) => boolean,
  viewFor: (point: Vec3, normal: Vec3, mesh: string) => CameraView | null,
): PinDraft[] {
  if (legacy.modelId !== model.id || !(legacy.mesh in model.meshes)) return [];
  const taken = new Set(
    existing
      .filter((p): p is Pin3D => p.kind === '3d' && p.anchor.mesh === legacy.mesh)
      .map((p) => p.structureId),
  );
  const side = model.meshes[legacy.mesh]?.side;
  return Object.entries(legacy.hotspots)
    .filter(([id]) => knownStructure(id) && !taken.has(id))
    .map(([id, h]) => ({
      structureId: id,
      modelId: model.id,
      sectionId,
      ...(side ? { side } : {}),
      anchor: { mesh: legacy.mesh, point: h.position, normal: h.normal },
      camera: viewFor(h.position, h.normal, legacy.mesh),
      origin: 'hotspot' as const,
    }));
}
