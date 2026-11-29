/**
 * Wybór mesha stuknięciem z tolerancją palca: najpierw promień dokładnie w punkcie stuknięcia,
 * potem kolejne pierścienie punktów wokół (cienkie kości mają na telefonie kilka pikseli szerokości,
 * a opuszek palca ~40 px). Wygrywa pierwszy pierścień z trafieniem, w nim — najbliższe kamerze.
 */
import { Mesh, Raycaster, Sphere, Vector2, type Camera, type Intersection, type Object3D } from 'three';
import { roundVec, type Vec3 } from '@/core/camera';

/** Promienie pierścieni w pikselach CSS (0 = sam punkt stuknięcia). */
export const TAP_RINGS_PX = [0, 7, 14] as const;
const DIRECTIONS = 8;

export interface PickHit {
  /** Nazwa mesha (np. "humerus_R"). */
  mesh: string;
  /** Punkt trafienia w układzie modelu (= świat; scena modelu nie ma transformacji). */
  point: Vec3;
  /** Normalna powierzchni w punkcie (świat, jednostkowa). */
  normal: Vec3;
  /** Promień sfery otaczającej trafiony mesh — do doboru odległości ujęcia. */
  objectRadius: number;
}

/** Przesunięcia (px) do sprawdzenia, pogrupowane w pierścienie od środka. */
export function tapSampleRings(
  rings: readonly number[] = TAP_RINGS_PX,
  directions = DIRECTIONS,
): [number, number][][] {
  return rings.map((r) =>
    r === 0
      ? [[0, 0]]
      : Array.from({ length: directions }, (_, i) => {
          const a = (i / directions) * Math.PI * 2;
          return [Math.round(Math.cos(a) * r * 100) / 100, Math.round(Math.sin(a) * r * 100) / 100];
        }),
  );
}

const raycaster = new Raycaster();
const ndc = new Vector2();

function toHit(hit: Intersection): PickHit {
  const obj = hit.object;
  const normal = hit.face ? hit.face.normal.clone().transformDirection(obj.matrixWorld) : null;
  let radius = 0;
  if (obj instanceof Mesh) {
    if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
    radius = (obj.geometry.boundingSphere ?? new Sphere()).radius;
  }
  return {
    mesh: obj.name,
    point: roundVec(hit.point.toArray()),
    normal: roundVec(normal ? normal.toArray() : [0, 0, 1]),
    objectRadius: radius,
  };
}

export function pickAt(
  root: Object3D,
  camera: Camera,
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
  accept: (name: string) => boolean,
  /** false = tylko dokładny punkt (edytor: punkt szpilki musi być tam, gdzie kliknięto). */
  tolerance = true,
): PickHit | null {
  const rings = tolerance ? tapSampleRings() : tapSampleRings([0]);
  for (const ring of rings) {
    let best: Intersection | null = null;
    for (const [dx, dy] of ring) {
      ndc.set(
        ((clientX + dx - rect.left) / rect.width) * 2 - 1,
        -((clientY + dy - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster
        .intersectObject(root, true)
        .find((h) => h.object.visible && accept(h.object.name)); // ukryte meshe (warstwy) nie łapią stuknięć
      if (hit && (!best || hit.distance < best.distance)) best = hit;
    }
    if (best) return toHit(best);
  }
  return null;
}

/** Skrót dla viewera: tylko nazwa mesha. */
export function pickMeshAt(...args: Parameters<typeof pickAt>): string | null {
  return pickAt(...args)?.mesh ?? null;
}
