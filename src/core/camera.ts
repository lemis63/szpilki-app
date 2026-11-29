/**
 * Ujęcia kamery szpilek (czysta matematyka, bez three.js).
 * Układ modelu: metry, Y w górę, przód ciała → +Z (docs/pipeline.md).
 */
export type Vec3 = [number, number, number];

export interface CameraView {
  position: Vec3;
  target: Vec3;
  fov: number;
}

const round = (v: number) => Math.round(v * 10000) / 10000;
export const roundVec = (v: readonly number[]): Vec3 => [round(v[0]!), round(v[1]!), round(v[2]!)];

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len < 1e-9) return [0, 0, 1];
  return [v[0] / len, v[1] / len, v[2] / len];
}

/**
 * Ujęcie „na wprost” punktu: kamera na przedłużeniu normalnej powierzchni, w odległości `distance`.
 * Gdy normalna jest prawie pionowa, kamerę lekko pochylamy ku przodowi (+Z), żeby uniknąć patrzenia
 * idealnie z góry/dołu (OrbitControls z osią Y źle się wtedy obraca).
 */
export function autoView(point: Vec3, normal: Vec3, distance: number, fov: number): CameraView {
  let dir = normalize(normal);
  if (Math.abs(dir[1]) > 0.95) dir = normalize([dir[0], dir[1], dir[2] + 0.4]);
  return {
    position: roundVec([
      point[0] + dir[0] * distance,
      point[1] + dir[1] * distance,
      point[2] + dir[2] * distance,
    ]),
    target: roundVec(point),
    fov,
  };
}

/**
 * Kandydaci ujęcia automatycznego, od najlepszego: wzdłuż normalnej, potem normalna odchylona
 * ku przodowi/tyłowi/bokom/górze, na końcu czyste osie. Wybiera się pierwszego, z którego punkt
 * jest widoczny (inne kości mogą go zasłaniać — np. łopatka głowę kości ramiennej od strony przyśrodkowej).
 */
export function autoViewCandidates(point: Vec3, normal: Vec3, distance: number, fov: number): CameraView[] {
  const n = normalize(normal);
  const nudges: Vec3[] = [
    [0, 0, 1],
    [0, 0, -1],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
  ];
  const dirs: Vec3[] = [
    n,
    ...nudges.map((a) => normalize([n[0] + a[0] * 0.9, n[1] + a[1] * 0.9, n[2] + a[2] * 0.9])),
    ...nudges,
  ];
  const seen = new Set<string>();
  return dirs
    .map((d) => autoView(point, d, distance, fov))
    .filter((v) => {
      const key = v.position.join(',');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/**
 * Kandydaci ujęcia „z kontekstem” (szpilka na całej kości, którą rozpoznaje się po sąsiadach — np. które to żebro):
 * te same kierunki co w `autoViewCandidates`, ale kamera patrzy w punkt pośrodku między szpilką a środkiem modelu
 * i stoi dalej, żeby było widać sąsiednie kości.
 */
export function contextViewCandidates(
  point: Vec3,
  normal: Vec3,
  modelCenter: Vec3,
  distance: number,
  fov: number,
): CameraView[] {
  // Przesunięcie celu ku środkowi modelu, ale najwyżej o MAX_CONTEXT_SHIFT × odległość: na wąskim pionowym
  // ekranie telefonu poziomy kąt widzenia to ~16°, więc szpilka musi zostać blisko środka kadru.
  const half: Vec3 = [
    (modelCenter[0] - point[0]) / 2,
    (modelCenter[1] - point[1]) / 2,
    (modelCenter[2] - point[2]) / 2,
  ];
  const len = Math.hypot(half[0], half[1], half[2]);
  const k = len > 0 ? Math.min(1, (MAX_CONTEXT_SHIFT * distance) / len) : 0;
  const off: Vec3 = [half[0] * k, half[1] * k, half[2] * k];
  const lookAt: Vec3 = [point[0] + off[0], point[1] + off[1], point[2] + off[2]];
  return autoViewCandidates(point, normal, distance, fov).map((v) => ({
    position: roundVec([v.position[0] + off[0], v.position[1] + off[1], v.position[2] + off[2]]),
    target: roundVec(lookAt),
    fov,
  }));
}

/** Maks. przesunięcie celu ujęcia „z kontekstem” względem szpilki, jako ułamek odległości kamery (≈ 5,7°). */
export const MAX_CONTEXT_SHIFT = 0.1;

/** Odległość ujęcia „z kontekstem” dla modelu o promieniu `modelRadius` (cała klatka / cała kończyna w kadrze). */
export function contextDistanceFor(modelRadius: number): number {
  return Math.min(0.9, Math.max(0.2, modelRadius * 2.4));
}

/**
 * Szerokość wolnego „okna” wokół szpilki przy sprawdzaniu widoczności (≈ 0,7° — kilka średnic znacznika szpilki):
 * odrzuca ujęcia, w których szpilka wystaje tylko przez szczelinę między kośćmi.
 */
export function clearanceFor(distance: number): number {
  return distance * 0.012;
}

/** Odległość ujęcia dla obiektu o promieniu `radius` (kości ręki bliżej, łopatka dalej). */
export function viewDistanceFor(radius: number): number {
  return Math.min(0.6, Math.max(0.09, radius * 3));
}

/** Interpolacja ujęć (animacja kamery), t ∈ [0,1] z wygładzeniem. */
export function lerpView(from: CameraView, to: CameraView, t: number): CameraView {
  const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; // easeInOutCubic
  const mix = (a: Vec3, b: Vec3): Vec3 => [
    a[0] + (b[0] - a[0]) * e,
    a[1] + (b[1] - a[1]) * e,
    a[2] + (b[2] - a[2]) * e,
  ];
  return {
    position: mix(from.position, to.position),
    target: mix(from.target, to.target),
    fov: from.fov + (to.fov - from.fov) * e,
  };
}
