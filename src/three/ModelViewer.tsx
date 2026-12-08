/**
 * Viewer modelu 3D: ładowanie .glb (Draco z /draco/), dopasowanie kamery, obrót dotykiem, wybór stuknięciem,
 * API kamery (odczyt ujęcia, animowany przelot). Używany w Podglądzie, edytorze i (później) w sesji szpilek.
 * Kolory wyłącznie z tokenów (readToken). Render na żądanie (frameloop="demand") — oszczędza baterię.
 */
import { Bvh, OrbitControls, useGLTF, useProgress } from '@react-three/drei';
import { Canvas, useFrame, useThree, type RootState } from '@react-three/fiber';
import {
  Suspense,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Box3,
  Color,
  DirectionalLight,
  DoubleSide,
  NeutralToneMapping,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  Sphere,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { lerpView, roundVec, type CameraView, type Vec3 } from '@/core/camera';
import type { Model3D } from '@/core/content/schemas';
import { readToken } from '@/styles/readToken';
import { buttonClass } from '@/ui/buttonClass';
import { pickAt, type PickHit } from './tapPick';
import { DRACO_DECODER_PATH } from './webgl';

const FOV = 35;
/** Maksymalne przesunięcie palca (px), przy którym gest to „stuknięcie”, a nie obrót. */
const TAP_TOLERANCE_PX = 6;
const FLY_MS = 700;
const visibilityRay = new Raycaster();
const NO_HIDDEN: readonly string[] = [];

export interface ViewerApi {
  /** Aktualne ujęcie kamery (do zapisania w szpilce). */
  getView(): CameraView;
  /** Animowany przelot kamery do ujęcia (instant = bez animacji). */
  flyTo(view: CameraView, instant?: boolean): void;
  /** Promień sfery otaczającej mesh o danej nazwie (0, gdy brak / model niezaładowany). */
  getMeshRadius(name: string): number;
  /** Czy z pozycji ujęcia punkt na meshu jest widoczny (nie zasłania go inny mesh) — opcje: SightOptions. */
  isPointVisible(view: CameraView, point: Vec3, mesh: string, opts?: SightOptions): boolean;
  /** Inne meshe zasłaniające punkt z tego ujęcia (do ukrycia przy szpilce na mięśniu głębokim). */
  blockersOf(view: CameraView, point: Vec3, mesh: string, opts?: SightOptions): string[];
  /** Środek i promień sfery otaczającej mesh (null, gdy brak). */
  getMeshBounds(name: string): { center: Vec3; radius: number } | null;
  /** Środek i promień sfery otaczającej cały model (null, gdy model niezaładowany). */
  getModelBounds(): { center: Vec3; radius: number } | null;
  /**
   * Punkt leżący na samej kości: wierzchołek najbliższy środka ciężkości wierzchołków (null, gdy brak).
   * Dla kości łukowatych (żebro) środek bryły otaczającej leży w pustce — ten punkt zawsze jest na kości.
   */
  getMeshSurfacePoint(name: string): Vec3 | null;
  /** Równomiernie rozłożone wierzchołki mesha (do szukania punktu, który dobrze widać — kości w głębi czaszki). */
  getMeshSamplePoints(name: string, count: number): Vec3[];
  /** Pierwsze trafienie promienia z `origin` w stronę `target` (dowolny mesh modelu albo tylko `onlyMesh`). */
  raycastFrom(
    origin: Vec3,
    target: Vec3,
    onlyMesh?: string,
  ): { mesh: string; point: Vec3; normal: Vec3 } | null;
}

export interface SightOptions {
  /** Szerokość (m) wolnego „okna” wokół punktu — szpilka nie wystaje przez szczelinę ani nie chowa się w dołku. */
  clearance?: number;
  /** Meshe traktowane jak ukryte (Pin3D.hiddenMeshes). */
  ignore?: readonly string[];
  /**
   * Całe okno musi leżeć na TYM meshu (mięśnie: szpilka na brzuścu, nie na granicy dwóch mięśni ani przy krawędzi).
   * Bez tego (kości) wokół punktu może być powietrze.
   */
  surround?: boolean;
}

export interface ModelViewerLabels {
  loading: (percent: number) => string;
  contextLost: string;
  reload: string;
}

export interface ModelViewerProps {
  model: Model3D;
  /** Mesh podświetlony jako wybrany. */
  selectedMesh: string | null;
  /** Stuknięcie: trafienie w mesh modelu albo null (tło). */
  onPick: (hit: PickHit | null) => void;
  labels: ModelViewerLabels;
  /** Tolerancja palca przy wyborze (domyślnie tak; edytor: nie — punkt musi być dokładny). */
  pickTolerance?: boolean;
  /** Zmiana wartości = powrót kamery do widoku początkowego. */
  resetSignal?: number;
  /**
   * Widok początkowy zamiast „cały model w kadrze” (np. ujęcie szpilki w egzaminie). Używany przy załadowaniu
   * i przy resetSignal; jego zmiana sama nie rusza kamery (do płynnych przejść służy apiRef.flyTo).
   */
  homeView?: CameraView | undefined;
  /** Meshe ukryte (np. mięśnie powierzchowne nad szpilką na mięśniu głębokim — Pin3D.hiddenMeshes). */
  hiddenMeshes?: readonly string[] | undefined;
  /** Dodatkowe obiekty sceny (np. szpilki) — w układzie modelu. */
  children?: ReactNode;
  apiRef?: Ref<ViewerApi>;
}

interface ViewerColors {
  background: string;
  bone: string;
  muscle: string;
  ligament: string;
  nerve: string;
  artery: string;
  vein: string;
  organ: string;
  highlight: string;
}

function readColors(): ViewerColors {
  return {
    background: readToken('--color-viewport-bg'),
    bone: readToken('--color-bone'),
    muscle: readToken('--color-muscle'),
    ligament: readToken('--color-ligament'),
    nerve: readToken('--color-nerve'),
    artery: readToken('--color-artery'),
    vein: readToken('--color-vein'),
    organ: readToken('--color-organ'),
    highlight: readToken('--color-bone-highlight'),
  };
}

export function ModelViewer({
  model,
  selectedMesh,
  onPick,
  labels,
  pickTolerance = true,
  resetSignal = 0,
  homeView,
  hiddenMeshes,
  children,
  apiRef,
}: ModelViewerProps) {
  const colors = useMemo(() => readColors(), []);
  const meshNames = useMemo(() => Object.keys(model.meshes), [model]);
  const [canvasKey, setCanvasKey] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  return (
    <div className="relative h-full w-full overflow-hidden bg-viewport-bg">
      {!contextLost && (
        <Canvas
          key={canvasKey}
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ fov: FOV, near: 0.005, far: 20, position: [0, 0, 1] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            // Neutralne mapowanie tonów: ACES (domyślne) spłaszcza jasne kości i przyciemnia czerwień mięśni.
            gl.toneMapping = NeutralToneMapping;
            gl.domElement.addEventListener('webglcontextlost', (event) => {
              event.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <color attach="background" args={[colors.background]} />
          {/* Słabe światło otoczenia + „czołówka” przy kamerze (CameraLights): cienie podkreślają rzeźbę
              kości i mięśni z każdej strony, nie tylko od przodu modelu. */}
          <hemisphereLight intensity={0.35} />
          <CameraLights />
          <Suspense fallback={null}>
            <Bvh firstHitOnly>
              <LoadedModel
                model={model}
                selectedMesh={selectedMesh}
                colors={colors}
                hiddenMeshes={hiddenMeshes ?? NO_HIDDEN}
              />
            </Bvh>
            <CameraFit resetSignal={resetSignal} homeView={homeView} />
            <TapPicker meshes={model.meshes} onPick={onPick} tolerance={pickTolerance} />
            {children}
          </Suspense>
          <CameraRig apiRef={apiRef} meshNames={meshNames} />
          {/* zoomToCursor: szczypanie przybliża tam, gdzie są palce (np. do ręki), a nie do środka modelu. */}
          <OrbitControls makeDefault enableDamping={false} zoomToCursor rotateSpeed={0.8} />
        </Canvas>
      )}

      <LoadingOverlay label={labels.loading} />

      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-viewport-text">
          <p className="max-w-xs text-sm">{labels.contextLost}</p>
          <button
            type="button"
            className={buttonClass('primary')}
            onClick={() => {
              setContextLost(false);
              setCanvasKey((k) => k + 1);
            }}
          >
            {labels.reload}
          </button>
        </div>
      )}
    </div>
  );
}

function LoadedModel({
  model,
  selectedMesh,
  colors,
  hiddenMeshes,
}: {
  model: Model3D;
  selectedMesh: string | null;
  colors: ViewerColors;
  hiddenMeshes: readonly string[];
}) {
  const { scene } = useGLTF(model.src, DRACO_DECODER_PATH);
  const invalidate = useThree((s) => s.invalidate);

  const materials = useMemo(
    () => ({
      // Niższa szorstkość = delikatny połysk na krzywiznach — lepiej widać rzeźbę powierzchni.
      bone: new MeshStandardMaterial({ color: new Color(colors.bone), roughness: 0.55, metalness: 0 }),
      muscle: new MeshStandardMaterial({ color: new Color(colors.muscle), roughness: 0.45, metalness: 0 }),
      // Więzadła: połysk ścięgnisty, widoczne także z obu stron (cienkie pasma z kilku trójkątów).
      ligament: new MeshStandardMaterial({
        color: new Color(colors.ligament),
        roughness: 0.35,
        metalness: 0,
        side: DoubleSide,
      }),
      // Tkanka nerwowa: matowa, miękka powierzchnia zakrętów.
      nerve: new MeshStandardMaterial({ color: new Color(colors.nerve), roughness: 0.7, metalness: 0 }),
      // Naczynia i narządy: wilgotny połysk.
      artery: new MeshStandardMaterial({ color: new Color(colors.artery), roughness: 0.4, metalness: 0 }),
      vein: new MeshStandardMaterial({ color: new Color(colors.vein), roughness: 0.4, metalness: 0 }),
      organ: new MeshStandardMaterial({ color: new Color(colors.organ), roughness: 0.5, metalness: 0 }),
      highlight: new MeshStandardMaterial({
        color: new Color(colors.highlight),
        roughness: 0.6,
        metalness: 0,
      }),
    }),
    [colors],
  );
  // Wersje z cieniem wypalonym w pipeline (kolory wierzchołków = okluzja otoczenia, mnoży kolor tkanki).
  const shaded = useMemo(() => {
    const withAO = (m: MeshStandardMaterial) => {
      const c = m.clone();
      c.vertexColors = true;
      return c;
    };
    return {
      bone: withAO(materials.bone),
      muscle: withAO(materials.muscle),
      ligament: withAO(materials.ligament),
      nerve: withAO(materials.nerve),
      artery: withAO(materials.artery),
      vein: withAO(materials.vein),
      organ: withAO(materials.organ),
    };
  }, [materials]);
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);
  useEffect(() => () => Object.values(shaded).forEach((m) => m.dispose()), [shaded]);

  // Kolorowanie meshy: wybrany → highlight, pozostałe → kolor swojej tkanki (brak tkanki = kość).
  // Ukryte meshe (szpilka na mięśniu głębokim chowa powierzchowne) — visible = false.
  useLayoutEffect(() => {
    const hidden = new Set(hiddenMeshes);
    scene.traverse((obj) => {
      if (!(obj instanceof Mesh)) return;
      const tissue = model.meshes[obj.name]?.tissue;
      const set = obj.geometry.getAttribute('color') ? shaded : materials;
      obj.material = obj.name === selectedMesh ? materials.highlight : set[tissue ?? 'bone'];
      obj.visible = !hidden.has(obj.name);
    });
    invalidate();
  }, [scene, selectedMesh, materials, shaded, invalidate, model, hiddenMeshes]);

  return <primitive object={scene} />;
}

/**
 * Ustawia kamerę tak, by cały model mieścił się w kadrze (widok z przodu: +Z).
 * Celowo NIE reaguje na zmianę rozmiaru (pasek adresu na iOS zmienia wysokość przy przewijaniu —
 * nie chcemy wtedy resetować obrotu); tylko po załadowaniu, pojawieniu się kontrolek i na „Wyśrodkuj widok”.
 */
function CameraFit({ resetSignal, homeView }: { resetSignal: number; homeView: CameraView | undefined }) {
  const get = useThree((s) => s.get);
  const hasControls = useThree((s) => s.controls !== null);
  const home = useRef(homeView);
  useLayoutEffect(() => {
    home.current = homeView;
  }, [homeView]);

  useLayoutEffect(() => {
    const { scene, size, invalidate } = get();
    const camera = get().camera as PerspectiveCamera;
    const controls = get().controls as OrbitControlsImpl | null;
    const box = new Box3().setFromObject(scene);
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new Sphere());
    const aspect = size.width / Math.max(size.height, 1);
    const vFov = (camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const distance = (sphere.radius / Math.sin(Math.min(vFov, hFov) / 2)) * 1.05;

    camera.position.set(sphere.center.x, sphere.center.y, sphere.center.z + distance);
    camera.near = distance / 200;
    camera.far = distance * 10;
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.copy(sphere.center);
      controls.minDistance = sphere.radius * 0.05; // pozwala podejść do paliczków
      controls.maxDistance = distance * 2.5;
      controls.update();
    }
    if (home.current) applyView(get, home.current);
    invalidate();
  }, [get, hasControls, resetSignal]);

  return null;
}

/**
 * Światła przypięte do kamery: główne z góry-lewej i słabe wypełniające z dołu-prawej (względem widoku).
 * Model zawsze jest oświetlony od strony patrzącego, a cienie pokazują kształt; obrót nie daje „płaskiej” strony.
 */
function CameraLights() {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!camera.parent) scene.add(camera); // dzieci kamery renderują się tylko, gdy kamera jest w scenie
    const key = new DirectionalLight(undefined, 2.6);
    key.position.set(-0.6, 0.9, 0.5);
    const fill = new DirectionalLight(undefined, 0.55);
    fill.position.set(0.8, -0.5, 0.4);
    for (const l of [key, fill]) {
      l.target.position.set(0, 0, -1);
      camera.add(l, l.target);
    }
    invalidate();
    return () => {
      for (const l of [key, fill]) {
        camera.remove(l, l.target);
        l.dispose();
      }
    };
  }, [camera, scene, invalidate]);
  return null;
}

/** API kamery dla rodzica (getView / flyTo) + animacja przelotu. */
function CameraRig({
  apiRef,
  meshNames,
}: {
  apiRef: Ref<ViewerApi> | undefined;
  /** Meshe kości modelu (bez znaczników szpilek i pomocników sceny). */
  meshNames: readonly string[];
}) {
  const get = useThree((s) => s.get);
  const tween = useRef<{ from: CameraView; to: CameraView; start: number } | null>(null);

  useImperativeHandle(apiRef, () => {
    const bones = new Set(meshNames);
    /**
     * Linia wzroku z ujęcia do punktu szpilki (+ „okno” 4 promieni obok, gdy clearance > 0).
     * visible — punkt widać; blockers — INNE meshe, które go zasłaniają (kandydaci do ukrycia: warstwy mięśni).
     * Meshe z `ignore` traktujemy jak ukryte.
     */
    const sightCheck = (
      view: CameraView,
      point: Vec3,
      mesh: string,
      { clearance = 0, ignore: ignoreList = [], surround = false }: SightOptions,
    ): { visible: boolean; blockers: string[] } => {
      const ignore = new Set(ignoreList);
      const origin = new Vector3(...view.position);
      const target = new Vector3(...point);
      const dir = target.clone().sub(origin).normalize();
      // Tylko meshe modelu, widoczne i nie ignorowane (znaczniki szpilek w scenie nie zasłaniają).
      const hitsTo = (to: Vector3, beyond = 0.01) => {
        visibilityRay.set(origin, to.clone().sub(origin).normalize());
        visibilityRay.far = origin.distanceTo(to) + beyond;
        return visibilityRay
          .intersectObject(get().scene, true)
          .filter((h) => h.object.visible && bones.has(h.object.name) && !ignore.has(h.object.name));
      };
      const blockers = new Set<string>();
      let visible = true;
      // Środek: pierwsze trafienie to ten mesh w punkcie szpilki (±3 mm na niedokładność współrzędnych).
      const dist = origin.distanceTo(target);
      const center = hitsTo(target);
      if (!center.some((h) => h.object.name === mesh && h.distance >= dist - 0.003)) visible = false;
      for (const h of center) {
        if (h.distance >= dist - 0.003) break;
        if (h.object.name === mesh) visible = false;
        else blockers.add(h.object.name);
      }
      if (clearance > 0) {
        // „Okno” wokół szpilki: promienie do 4 punktów obok (prostopadle do linii wzroku). Inny mesh wyraźnie przed
        // punktem = zasłania (blocker). Ten sam mesh: dopuszczamy pochyłą powierzchnię, ale nie brzeg zagłębienia.
        // surround: pierwsze niezasłaniające trafienie musi być tym meshem (nie powietrze, nie sąsiedni mięsień).
        const up = Math.abs(dir.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
        const u = new Vector3().crossVectors(dir, up).normalize().multiplyScalar(clearance);
        const v = new Vector3().crossVectors(dir, u).normalize().multiplyScalar(clearance);
        for (const off of [u, u.clone().negate(), v, v.clone().negate()]) {
          const p = target.clone().add(off);
          const d = origin.distanceTo(p);
          let landed = false;
          for (const h of hitsTo(p, surround ? 3 * clearance : 0.01)) {
            const own = h.object.name === mesh;
            if (!own && h.distance < d - 0.004) {
              blockers.add(h.object.name);
              continue;
            }
            if (own && h.distance < d - 1.5 * clearance) visible = false;
            landed = own;
            break;
          }
          if (surround && !landed) visible = false;
        }
      }
      return { visible: visible && blockers.size === 0, blockers: [...blockers] };
    };
    const readView = (): CameraView => {
      const camera = get().camera as PerspectiveCamera;
      const controls = get().controls as OrbitControlsImpl | null;
      return {
        position: roundVec(camera.position.toArray()),
        target: roundVec(controls ? controls.target.toArray() : [0, 0, 0]),
        fov: Math.round(camera.fov * 10) / 10,
      };
    };
    return {
      getView: readView,
      flyTo: (view, instant = false) => {
        if (instant) {
          tween.current = null;
          applyView(get, view);
        } else {
          tween.current = { from: readView(), to: view, start: performance.now() };
        }
        get().invalidate();
      },
      getMeshRadius: (name) => {
        const obj = get().scene.getObjectByName(name);
        if (!(obj instanceof Mesh)) return 0;
        if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
        return obj.geometry.boundingSphere?.radius ?? 0;
      },
      getMeshBounds: (name) => {
        const obj = get().scene.getObjectByName(name);
        if (!(obj instanceof Mesh)) return null;
        if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
        const sphere = obj.geometry.boundingSphere;
        if (!sphere) return null;
        const center = sphere.center.clone().applyMatrix4(obj.matrixWorld);
        return { center: roundVec(center.toArray()), radius: sphere.radius };
      },
      getModelBounds: () => {
        const box = new Box3();
        for (const name of meshNames) {
          const o = get().scene.getObjectByName(name);
          if (o instanceof Mesh) box.expandByObject(o);
        }
        if (box.isEmpty()) return null;
        const sphere = box.getBoundingSphere(new Sphere());
        return { center: roundVec(sphere.center.toArray()), radius: sphere.radius };
      },
      getMeshSamplePoints: (name, count) => {
        const obj = get().scene.getObjectByName(name);
        if (!(obj instanceof Mesh)) return [];
        const pos = obj.geometry.getAttribute('position');
        if (!pos) return [];
        const step = Math.max(1, Math.floor(pos.count / count));
        const v = new Vector3();
        const out: Vec3[] = [];
        for (let i = 0; i < pos.count; i += step)
          out.push(roundVec(v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld).toArray()));
        return out;
      },
      getMeshSurfacePoint: (name) => {
        const obj = get().scene.getObjectByName(name);
        if (!(obj instanceof Mesh)) return null;
        const pos = obj.geometry.getAttribute('position');
        if (!pos || pos.count === 0) return null;
        const mean = new Vector3();
        const v = new Vector3();
        for (let i = 0; i < pos.count; i++) mean.add(v.fromBufferAttribute(pos, i));
        mean.divideScalar(pos.count);
        let best = 0;
        let bestDist = Infinity;
        for (let i = 0; i < pos.count; i++) {
          const d = v.fromBufferAttribute(pos, i).distanceToSquared(mean);
          if (d < bestDist) {
            bestDist = d;
            best = i;
          }
        }
        return roundVec(v.fromBufferAttribute(pos, best).applyMatrix4(obj.matrixWorld).toArray());
      },
      raycastFrom: (origin, target, onlyMesh) => {
        const o = new Vector3(...origin);
        const dir = new Vector3(...target).sub(o).normalize();
        visibilityRay.set(o, dir);
        visibilityRay.far = Infinity;
        const root = onlyMesh ? get().scene.getObjectByName(onlyMesh) : get().scene;
        if (!root) return null;
        const hit = visibilityRay
          .intersectObject(root, true)
          .find((h) => h.object instanceof Mesh && h.object.visible && h.face);
        if (!hit || !hit.face) return null;
        const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        return {
          mesh: hit.object.name,
          point: roundVec(hit.point.toArray()),
          normal: roundVec(normal.toArray()),
        };
      },
      isPointVisible: (view, point, mesh, opts = {}) => sightCheck(view, point, mesh, opts).visible,
      blockersOf: (view, point, mesh, opts = {}) => sightCheck(view, point, mesh, opts).blockers,
    };
  }, [get, meshNames]);

  useFrame(() => {
    const t = tween.current;
    if (!t) return;
    const k = Math.min(1, (performance.now() - t.start) / FLY_MS);
    applyView(get, lerpView(t.from, t.to, k));
    if (k < 1) get().invalidate();
    else tween.current = null;
  });

  return null;
}

function applyView(get: () => RootState, view: CameraView) {
  const camera = get().camera as PerspectiveCamera;
  const controls = get().controls as OrbitControlsImpl | null;
  camera.position.set(...view.position);
  camera.fov = view.fov;
  camera.updateProjectionMatrix();
  if (controls) {
    controls.target.set(...view.target);
    controls.update();
  } else {
    camera.lookAt(...view.target);
  }
}

/**
 * Stuknięcie (ruch ≤ TAP_TOLERANCE_PX, jeden palec) wybiera mesh (tapPick.ts);
 * stuknięcie w puste tło → null. Przeciągnięcie (obrót) i szczypanie niczego nie zmieniają.
 */
function TapPicker({
  meshes,
  onPick,
  tolerance,
}: {
  meshes: Model3D['meshes'];
  onPick: (hit: PickHit | null) => void;
  tolerance: boolean;
}) {
  const get = useThree((s) => s.get);
  const element = useThree((s) => s.gl.domElement);

  useEffect(() => {
    let start: { x: number; y: number; id: number } | null = null;
    let multiTouch = false;
    const down = (e: PointerEvent) => {
      multiTouch = start !== null; // drugi palec = szczypanie, nie stuknięcie
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    const up = (e: PointerEvent) => {
      const s = start;
      start = null;
      if (!s || s.id !== e.pointerId || multiTouch) return;
      if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > TAP_TOLERANCE_PX) return;
      const { scene, camera } = get();
      const rect = element.getBoundingClientRect();
      onPick(pickAt(scene, camera, rect, e.clientX, e.clientY, (n) => n in meshes, tolerance));
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointerup', up);
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointerup', up);
    };
  }, [element, get, meshes, onPick, tolerance]);

  return null;
}

function LoadingOverlay({ label }: { label: (percent: number) => string }) {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-viewport-text">
      {label(Math.round(progress))}
    </div>
  );
}
