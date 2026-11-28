/**
 * Szpilka 3D: igła wychodząca z powierzchni wzdłuż normalnej, z kulistą główką.
 * Stały rozmiar na ekranie (skala ∝ odległość od kamery), kolor z tokenów.
 * Używana w edytorze i (M4) w sesji szpilek.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, Quaternion, Vector3, type Group } from 'three';
import type { Vec3 } from '@/core/camera';
import { readToken } from '@/styles/readToken';

/** Długość szpilki jako ułamek odległości od kamery (≈ stała wielkość na ekranie). */
const SCREEN_SCALE = 0.05;
const UP = new Vector3(0, 1, 0);

export function PinMarker({
  point,
  normal,
  variant = 'active',
}: {
  point: Vec3;
  normal: Vec3;
  variant?: 'active' | 'muted';
}) {
  const group = useRef<Group>(null);
  const color = useMemo(
    () => new Color(readToken(variant === 'active' ? '--color-pin' : '--color-pin-muted')),
    [variant],
  );
  const quaternion = useMemo(
    () => new Quaternion().setFromUnitVectors(UP, new Vector3(...normal).normalize()),
    [normal],
  );

  useFrame(({ camera }) => {
    const g = group.current;
    if (!g) return;
    g.scale.setScalar(camera.position.distanceTo(g.position) * SCREEN_SCALE);
  });

  return (
    <group ref={group} position={point} quaternion={quaternion}>
      {/* igła: od powierzchni (y=0) do główki (y=1) */}
      <mesh position={[0, 0.5, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.025, 0.012, 1, 8]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1, 0]} raycast={() => null}>
        <sphereGeometry args={[0.12, 16, 12]} />
        <meshStandardMaterial
          color={color}
          roughness={0.35}
          emissive={color}
          emissiveIntensity={variant === 'active' ? 0.35 : 0}
        />
      </mesh>
    </group>
  );
}
