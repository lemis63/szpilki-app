/**
 * Wybór mesha stuknięciem z tolerancją palca: najpierw promień dokładnie w punkcie stuknięcia,
 * potem kolejne pierścienie punktów wokół (cienkie kości mają na telefonie kilka pikseli szerokości,
 * a opuszek palca ~40 px). Wygrywa pierwszy pierścień z trafieniem, w nim — najbliższe kamerze.
 */
import { Raycaster, Vector2, type Camera, type Object3D } from 'three';

/** Promienie pierścieni w pikselach CSS (0 = sam punkt stuknięcia). */
export const TAP_RINGS_PX = [0, 7, 14] as const;
const DIRECTIONS = 8;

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

export function pickMeshAt(
  root: Object3D,
  camera: Camera,
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
  accept: (name: string) => boolean,
): string | null {
  for (const ring of tapSampleRings()) {
    let best: { name: string; distance: number } | null = null;
    for (const [dx, dy] of ring) {
      ndc.set(
        ((clientX + dx - rect.left) / rect.width) * 2 - 1,
        -((clientY + dy - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObject(root, true).find((h) => accept(h.object.name));
      if (hit && (!best || hit.distance < best.distance))
        best = { name: hit.object.name, distance: hit.distance };
    }
    if (best) return best.name;
  }
  return null;
}
