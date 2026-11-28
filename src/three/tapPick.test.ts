import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import { pickMeshAt, tapSampleRings } from './tapPick';

describe('tapSampleRings', () => {
  it('zaczyna od punktu stuknięcia, potem pierścienie po 8 punktów', () => {
    const rings = tapSampleRings([0, 7, 14]);
    expect(rings[0]).toEqual([[0, 0]]);
    expect(rings[1]).toHaveLength(8);
    for (const [dx, dy] of rings[2]!) expect(Math.hypot(dx, dy)).toBeCloseTo(14, 1);
  });
});

describe('pickMeshAt', () => {
  // Kamera w (0,0,5) patrzy na -Z; ekran 400×400 px. Cienka kość: 0,02 × 2 jednostki w środku kadru.
  const camera = new PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 5);
  camera.updateMatrixWorld();
  const scene = new Scene();
  const thin = new Mesh(new BoxGeometry(0.02, 2, 0.02), new MeshBasicMaterial());
  thin.name = 'radius_R';
  scene.add(thin);
  scene.updateMatrixWorld();
  const rect = { left: 0, top: 0, width: 400, height: 400 };
  const accept = (name: string) => name === 'radius_R';

  it('trafia przy stuknięciu dokładnie w kość', () => {
    expect(pickMeshAt(scene, camera, rect, 200, 200, accept)).toBe('radius_R');
  });

  it('trafia przy stuknięciu obok cienkiej kości (tolerancja palca)', () => {
    expect(pickMeshAt(scene, camera, rect, 210, 200, accept)).toBe('radius_R');
  });

  it('nie trafia daleko od kości', () => {
    expect(pickMeshAt(scene, camera, rect, 260, 200, accept)).toBeNull();
  });

  it('pomija meshe spoza modelu', () => {
    expect(pickMeshAt(scene, camera, rect, 200, 200, () => false)).toBeNull();
  });
});
