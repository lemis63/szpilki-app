import { describe, expect, it } from 'vitest';
import type { Pin3D } from './content/schemas';
import { nextDrillPin, pinWeight, recentWindow, sectionMastery } from './drill';
import { applyGrade, type Box, type PinProgress } from './progress';
import { seededRng } from './session';

const pin = (n: number): Pin3D => ({
  id: `p${n}`,
  kind: '3d',
  structureId: `s${n}`,
  sectionId: 'ul-osteo',
  createdAt: '2026-11-28',
  modelId: 'ul-osteo',
  anchor: { mesh: 'humerus_R', point: [0, 0, 0], normal: [0, 0, 1] },
  camera: { position: [0, 0, 1], target: [0, 0, 0], fov: 35 },
});
const withBox = (pinId: string, box: Box): PinProgress => ({
  ...applyGrade(undefined, pinId, 'known', 0),
  box,
});

describe('wagi i okno', () => {
  it('nieprzerobione i nieznane ważą najwięcej, opanowane najmniej', () => {
    expect(pinWeight(undefined)).toBeGreaterThan(pinWeight(withBox('p', 2)));
    expect(pinWeight(withBox('p', 1))).toBeGreaterThan(pinWeight(withBox('p', 3)));
    expect(pinWeight(withBox('p', 4))).toBeLessThan(pinWeight(withBox('p', 3)));
  });
  it('okno ostatnich zależy od liczby szpilek', () => {
    expect(recentWindow(1)).toBe(0);
    expect(recentWindow(2)).toBe(1);
    expect(recentWindow(11)).toBe(3);
  });
});

describe('nextDrillPin', () => {
  const pins = [1, 2, 3, 4, 5].map(pin);

  it('nie powtarza ostatnio pokazanych szpilek', () => {
    const rng = seededRng(5);
    const recent: string[] = [];
    for (let i = 0; i < 200; i++) {
      const next = nextDrillPin(pins, new Map(), recent, rng)!;
      expect(recent.slice(-3)).not.toContain(next);
      recent.push(next);
    }
  });

  it('jedna szpilka w dziale — zawsze ona (bez blokady)', () => {
    expect(nextDrillPin([pin(1)], new Map(), ['p1'], seededRng(1))).toBe('p1');
  });

  it('częściej podsuwa „Nie znam” niż opanowane', () => {
    const progress = new Map<string, PinProgress>([
      ['p1', withBox('p1', 1)],
      ['p2', withBox('p2', 4)],
      ['p3', withBox('p3', 4)],
      ['p4', withBox('p4', 4)],
      ['p5', withBox('p5', 4)],
    ]);
    const rng = seededRng(9);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 2000; i++) {
      const id = nextDrillPin(pins, progress, [], rng)!;
      counts[id] = (counts[id] ?? 0) + 1;
    }
    expect(counts.p1!).toBeGreaterThan(3 * counts.p2!);
  });

  it('brak szpilek → null', () => {
    expect(nextDrillPin([], new Map(), [], seededRng(1))).toBeNull();
  });
});

describe('sectionMastery', () => {
  it('liczy opanowane (≥3) i przerobione', () => {
    const progress = new Map([
      ['p1', withBox('p1', 3)],
      ['p2', withBox('p2', 1)],
    ]);
    expect(sectionMastery([1, 2, 3].map(pin), progress)).toEqual({ mastered: 1, seen: 2, total: 3 });
  });
});
