/** Logika edytora szpilek (bez UI) — testowana w pinLogic.test.ts. */
import type { CameraView, Vec3 } from '@/core/camera';
import type { Model3D, Pin, Pin3D, Side, Structure } from '@/core/content/schemas';
import { normalizeSearch } from '@/core/names';

/** Kolejne id szpilki w dziale: p3d.<dział>.<NNNN> (najwyższy numer + 1). */
export function nextPinId(pins: readonly Pin[], sectionId: string, kind: '3d' | '2d' = '3d'): string {
  const prefix = `p${kind}.${sectionId}.`;
  const max = pins
    .filter((p) => p.id.startsWith(prefix))
    .reduce((m, p) => Math.max(m, Number(p.id.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

/** Małe litery, bez polskich znaków i diakrytyków — do wyszukiwania. */
export { normalizeSearch };

/** Struktura i wszystkie jej podrzędne (np. kość miedniczna → kość biodrowa → grzebień biodrowy). */
export function descendantsOf(structures: readonly Structure[], rootId: string): Set<string> {
  const children = new Map<string, string[]>();
  for (const s of structures) if (s.partOf) children.set(s.partOf, [...(children.get(s.partOf) ?? []), s.id]);
  const out = new Set<string>([rootId]);
  const stack = [rootId];
  while (stack.length) {
    for (const c of children.get(stack.pop()!) ?? []) {
      if (out.has(c)) continue;
      out.add(c);
      stack.push(c);
    }
  }
  return out;
}

export interface RankOptions {
  /** Dział edytowanego modelu — bez frazy pokazujemy też jego cechy ogólne (bez kości nadrzędnej). */
  sectionId?: string;
  /** Struktury mające własny mesh (całe kości) — nie są „cechami ogólnymi”. */
  meshStructures?: ReadonlySet<string>;
  limit?: number;
}

/**
 * Struktury do wyboru dla szpilki: pasujące do zapytania (wszystkie słowa w PL/LA/EN).
 * Kolejność: kość trafionego mesha → jej części (wszystkie poziomy) → cechy ogólne działu (np. wyrostek kolczysty,
 * wspólny dla wielu kręgów) → reszta. Pusta fraza = tylko trzy pierwsze grupy.
 */
export function rankStructures(
  structures: readonly Structure[],
  query: string,
  boneId: string | null,
  opts: RankOptions = {},
): Structure[] {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const onBoneIds = boneId ? descendantsOf(structures, boneId) : new Set<string>();
  const isGeneric = (s: Structure) =>
    opts.sectionId !== undefined &&
    s.sectionIds.includes(opts.sectionId) &&
    !s.partOf &&
    !opts.meshStructures?.has(s.id);
  const rank = (s: Structure) => (s.id === boneId ? 0 : onBoneIds.has(s.id) ? 1 : isGeneric(s) ? 2 : 3);
  const matches = structures.filter((s) => {
    if (s.deprecated) return false;
    if (!words.length) return rank(s) < 3;
    const hay = normalizeSearch(`${s.names.pl} ${s.names.la} ${s.names.en ?? ''} ${s.id}`);
    return words.every((w) => hay.includes(w));
  });
  return matches
    .map((s, i) => ({ s, i, r: rank(s) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, opts.limit ?? (words.length ? 15 : 80))
    .map((x) => x.s);
}

/**
 * Meshe modelu, których kość nie ma jeszcze szpilki „na całej kości” (szpilka ze structureId = kość mesha).
 * Kolejność jak w modelu.
 */
export function wholeBoneTargets(
  model: Model3D,
  pins: readonly Pin[],
  /** Czy kość należy do działu — meshe-oparcia z innych działów (np. kręgi przy żebrach) nie dostają szpilek. */
  inSection: (structureId: string) => boolean = () => true,
): string[] {
  const pinned = new Set(
    pins.filter((p): p is Pin3D => p.kind === '3d' && p.modelId === model.id).map((p) => p.structureId),
  );
  // Jedna szpilka na kość: przy kościach z obu stron (czaszka) bierzemy pierwszy mesh (prawy — kolejność z pipeline).
  const out: string[] = [];
  for (const [mesh, ref] of Object.entries(model.meshes)) {
    if (pinned.has(ref.structureId) || !inSection(ref.structureId)) continue;
    pinned.add(ref.structureId);
    out.push(mesh);
  }
  return out;
}

/** Z której strony ciała mają być ujęcia automatyczne (mięśnie grzbietu ogląda się od tyłu). */
export type ViewSide = 'any' | 'posterior' | 'anterior' | 'right-front';

/**
 * Czy kamera ujęcia stoi po wybranej stronie punktu (przód ciała = +Z, prawa strona = −X; próg ≈ 17°).
 * right-front: z przodu albo z prawej (nie od tyłu), nigdy od strony przyśrodkowej (+X) — modele z prawą połową (szyja):
 * od środka widać by mięśnie „od wewnątrz”, przez miejsce po narządach, których w modelu nie ma.
 */
export function viewOnSide(view: CameraView, point: Vec3, side: ViewSide): boolean {
  if (side === 'any') return true;
  const d = [view.position[0] - point[0], view.position[1] - point[1], view.position[2] - point[2]];
  const z = d[2]! / (Math.hypot(d[0]!, d[1]!, d[2]!) || 1);
  const x = d[0]! / (Math.hypot(d[0]!, d[1]!, d[2]!) || 1);
  const y = d[1]! / (Math.hypot(d[0]!, d[1]!, d[2]!) || 1);
  // right-front: bez ujęć prawie pionowych (z góry / od dołu przez miednicę lub klatkę).
  if (side === 'right-front') return x < 0.2 && z > -0.2 && Math.abs(y) < 0.8 && (z > 0.2 || x < -0.3);
  return side === 'posterior' ? z < -0.3 : z > 0.3;
}

/** Szpilki „na całej kości” w modelu: struktura szpilki = struktura mesha, na którym stoi. */
export function wholeBonePins(model: Model3D, pins: readonly Pin[]): Pin3D[] {
  return pins.filter(
    (p): p is Pin3D =>
      p.kind === '3d' && p.modelId === model.id && model.meshes[p.anchor.mesh]?.structureId === p.structureId,
  );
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
  /** Meshe ukryte przy tej szpilce (mięśnie powierzchowne nad mięśniem głębokim). */
  hiddenMeshes?: string[];
  /** Skąd pochodzi szkic (do podpowiedzi w UI). */
  origin: 'click' | 'hotspot' | 'existing' | 'auto';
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
    ...(pin.hiddenMeshes?.length ? { hiddenMeshes: pin.hiddenMeshes } : {}),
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
    ...(d.hiddenMeshes?.length ? { hiddenMeshes: [...d.hiddenMeshes].sort() } : {}),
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
