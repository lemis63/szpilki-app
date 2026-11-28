/**
 * Viewer modelu 3D: ładowanie .glb (Draco z /draco/), dopasowanie kamery, obrót dotykiem, wybór mesha stuknięciem.
 * Kolory wyłącznie z tokenów (readToken). Render na żądanie (frameloop="demand") — oszczędza baterię.
 */
import { Bvh, OrbitControls, useGLTF, useProgress } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Box3, Color, Mesh, MeshStandardMaterial, Sphere, type PerspectiveCamera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Model3D } from '@/core/content/schemas';
import { readToken } from '@/styles/readToken';
import { buttonClass } from '@/ui/buttonClass';
import { pickMeshAt } from './tapPick';
import { DRACO_DECODER_PATH } from './webgl';

const FOV = 35;
/** Maksymalne przesunięcie palca (px), przy którym gest to „stuknięcie”, a nie obrót. */
const TAP_TOLERANCE_PX = 6;

export interface ModelViewerLabels {
  loading: (percent: number) => string;
  contextLost: string;
  reload: string;
}

export interface ModelViewerProps {
  model: Model3D;
  selectedMesh: string | null;
  onSelect: (mesh: string | null) => void;
  labels: ModelViewerLabels;
  /** Zmiana wartości = powrót kamery do widoku początkowego. */
  resetSignal?: number;
}

interface ViewerColors {
  background: string;
  bone: string;
  highlight: string;
}

function readColors(): ViewerColors {
  return {
    background: readToken('--color-viewport-bg'),
    bone: readToken('--color-bone'),
    highlight: readToken('--color-bone-highlight'),
  };
}

export function ModelViewer({ model, selectedMesh, onSelect, labels, resetSignal = 0 }: ModelViewerProps) {
  const colors = useMemo(() => readColors(), []);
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
            gl.domElement.addEventListener('webglcontextlost', (event) => {
              event.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <color attach="background" args={[colors.background]} />
          <hemisphereLight intensity={1.1} />
          <directionalLight position={[0.6, 1, 1.2]} intensity={1.6} />
          <directionalLight position={[-0.8, -0.4, -1]} intensity={0.5} />
          <Suspense fallback={null}>
            <Bvh firstHitOnly>
              <LoadedModel model={model} selectedMesh={selectedMesh} colors={colors} />
            </Bvh>
            <CameraFit resetSignal={resetSignal} />
            <TapPicker meshes={model.meshes} onSelect={onSelect} />
          </Suspense>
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
}: {
  model: Model3D;
  selectedMesh: string | null;
  colors: ViewerColors;
}) {
  const { scene } = useGLTF(model.src, DRACO_DECODER_PATH);
  const invalidate = useThree((s) => s.invalidate);

  const materials = useMemo(
    () => ({
      bone: new MeshStandardMaterial({ color: new Color(colors.bone), roughness: 0.75, metalness: 0 }),
      highlight: new MeshStandardMaterial({
        color: new Color(colors.highlight),
        roughness: 0.6,
        metalness: 0,
      }),
    }),
    [colors],
  );
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  // Kolorowanie meshy: wybrany → highlight, pozostałe → kość.
  useLayoutEffect(() => {
    scene.traverse((obj) => {
      if (obj instanceof Mesh)
        obj.material = obj.name === selectedMesh ? materials.highlight : materials.bone;
    });
    invalidate();
  }, [scene, selectedMesh, materials, invalidate]);

  return <primitive object={scene} />;
}

/**
 * Ustawia kamerę tak, by cały model mieścił się w kadrze (widok z przodu: +Z).
 * Celowo NIE reaguje na zmianę rozmiaru (pasek adresu na iOS zmienia wysokość przy przewijaniu —
 * nie chcemy wtedy resetować obrotu); tylko po załadowaniu, pojawieniu się kontrolek i na „Wyśrodkuj widok”.
 */
function CameraFit({ resetSignal }: { resetSignal: number }) {
  const get = useThree((s) => s.get);
  const hasControls = useThree((s) => s.controls !== null);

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
    camera.near = distance / 100;
    camera.far = distance * 10;
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.copy(sphere.center);
      controls.minDistance = sphere.radius * 0.05; // pozwala podejść do paliczków
      controls.maxDistance = distance * 2.5;
      controls.update();
    }
    invalidate();
  }, [get, hasControls, resetSignal]);

  return null;
}

/**
 * Stuknięcie (ruch ≤ TAP_TOLERANCE_PX) wybiera mesh z tolerancją palca (tapPick.ts);
 * stuknięcie w puste tło odznacza. Przeciągnięcie (obrót) niczego nie zmienia.
 */
function TapPicker({
  meshes,
  onSelect,
}: {
  meshes: Model3D['meshes'];
  onSelect: (mesh: string | null) => void;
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
      onSelect(
        pickMeshAt(scene, camera, element.getBoundingClientRect(), e.clientX, e.clientY, (n) => n in meshes),
      );
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointerup', up);
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointerup', up);
    };
  }, [element, get, meshes, onSelect]);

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
