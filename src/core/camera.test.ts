import { describe, expect, it } from 'vitest';
import {
  autoView,
  autoViewCandidates,
  clearanceFor,
  contextDistanceFor,
  contextViewCandidates,
  lerpView,
  viewDistanceFor,
} from './camera';

describe('autoView', () => {
  it('stawia kamerę na przedłużeniu normalnej', () => {
    const v = autoView([0.1, 0.2, 0], [0, 0, 2], 0.3, 35);
    expect(v.target).toEqual([0.1, 0.2, 0]);
    expect(v.position).toEqual([0.1, 0.2, 0.3]);
    expect(v.fov).toBe(35);
  });

  it('pochyla ku przodowi przy normalnej prawie pionowej', () => {
    const v = autoView([0, 0, 0], [0, 1, 0], 1, 35);
    expect(v.position[2]).toBeGreaterThan(0.3);
    expect(Math.hypot(...v.position)).toBeCloseTo(1, 3);
  });

  it('nie wybucha przy zerowej normalnej', () => {
    expect(autoView([0, 0, 0], [0, 0, 0], 1, 35).position).toEqual([0, 0, 1]);
  });
});

describe('autoViewCandidates', () => {
  it('zaczyna od ujęcia wzdłuż normalnej, bez duplikatów, wszystkie w tej samej odległości', () => {
    const c = autoViewCandidates([0, 0, 0], [0, 0, 1], 0.5, 35);
    expect(c[0]!.position).toEqual([0, 0, 0.5]);
    expect(new Set(c.map((v) => v.position.join())).size).toBe(c.length);
    for (const v of c) expect(Math.hypot(...v.position)).toBeCloseTo(0.5, 3);
  });
});

describe('viewDistanceFor', () => {
  it('ogranicza odległość z obu stron', () => {
    expect(viewDistanceFor(0.005)).toBe(0.09);
    expect(viewDistanceFor(1)).toBe(0.6);
    expect(viewDistanceFor(0.1)).toBeCloseTo(0.3);
  });
});

describe('lerpView', () => {
  const a = {
    position: [0, 0, 1] as [number, number, number],
    target: [0, 0, 0] as [number, number, number],
    fov: 30,
  };
  const b = {
    position: [1, 0, 1] as [number, number, number],
    target: [1, 0, 0] as [number, number, number],
    fov: 40,
  };
  it('zaczyna i kończy dokładnie w ujęciach', () => {
    expect(lerpView(a, b, 0)).toEqual(a);
    expect(lerpView(a, b, 1)).toEqual(b);
  });
  it('w połowie jest w połowie drogi', () => {
    expect(lerpView(a, b, 0.5).position[0]).toBeCloseTo(0.5);
  });
});

describe('contextViewCandidates', () => {
  it('patrzy w punkt pośrodku między szpilką a środkiem modelu, z tego samego kierunku', () => {
    const [first] = contextViewCandidates([0.06, 0, 0], [0, 0, 1], [0, 0, 0], 0.5, 35);
    expect(first).toEqual({ position: [0.03, 0, 0.5], target: [0.03, 0, 0], fov: 35 });
  });
  it('przesuwa cel najwyżej o 0,1 × odległość (szpilka zostaje w wąskim kadrze telefonu)', () => {
    const [first] = contextViewCandidates([0.4, 0, 0], [0, 0, 1], [0, 0, 0], 0.5, 35);
    expect(first!.target).toEqual([0.35, 0, 0]);
  });
  it('zwraca tyle kandydatów co ujęcie automatyczne', () => {
    expect(contextViewCandidates([0.1, 0.2, 0], [1, 0, 0], [0, 0, 0], 0.5, 35)).toHaveLength(
      autoViewCandidates([0.1, 0.2, 0], [1, 0, 0], 0.5, 35).length,
    );
  });
});

describe('contextDistanceFor', () => {
  it('rośnie z modelem w granicach', () => {
    expect(contextDistanceFor(0.2)).toBeCloseTo(0.48);
    expect(contextDistanceFor(0.01)).toBe(0.2);
    expect(contextDistanceFor(2)).toBe(0.9);
  });
});

describe('clearanceFor', () => {
  it('okno widoczności rośnie z odległością kamery', () => {
    expect(clearanceFor(0.4)).toBeCloseTo(0.0048);
    expect(clearanceFor(0.1)).toBeLessThan(clearanceFor(0.4));
  });
});
