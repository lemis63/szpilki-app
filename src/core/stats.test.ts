import { describe, expect, it } from 'vitest';
import type { Pin3D } from './content/schemas';
import { applyGrade, type ExamRecord, type PinProgress } from './progress';
import { examAverage, hardPins, hardStructures } from './stats';

const pin = (n: number, structureId = `s${n}`): Pin3D => ({
  id: `p${n}`,
  kind: '3d',
  structureId,
  sectionId: 'ul-osteo',
  createdAt: '2026-11-28',
  modelId: 'ul-osteo',
  anchor: { mesh: 'humerus_R', point: [0, 0, 0], normal: [0, 0, 1] },
  camera: { position: [0, 0, 1], target: [0, 0, 0], fov: 35 },
});

/** Postęp po serii ocen (k = znam, u = nie znam). */
function after(pinId: string, grades: string, at = 0): PinProgress {
  let p: PinProgress | undefined;
  for (const g of grades) p = applyGrade(p, pinId, g === 'k' ? 'known' : 'unknown', at);
  return p!;
}

describe('hardPins', () => {
  const pins = [1, 2, 3, 4].map((n) => pin(n));
  const progress = new Map([
    ['p1', after('p1', 'uu', 5)], // 2 błędy
    ['p2', after('p2', 'ukkk')], // błąd, ale już opanowana (pudełko 4)
    ['p3', after('p3', 'u', 1)], // 1 błąd
    ['p4', after('p4', 'kk')], // bez błędów
  ]);

  it('zwraca nieopanowane szpilki z błędami, najwięcej błędów najpierw', () => {
    expect(hardPins(pins, progress).map((p) => p.id)).toEqual(['p1', 'p3']);
  });

  it('sumuje błędy szpilek tej samej struktury', () => {
    const same = [pin(1, 'a'), pin(3, 'a'), pin(4, 'b')];
    expect(hardStructures(same, progress)).toEqual([{ structureId: 'a', errors: 3 }]);
  });
});

describe('examAverage', () => {
  const rec = (scorePct: number) => ({ scorePct }) as ExamRecord;
  it('średnia zaokrąglona i liczba podejść', () => {
    expect(examAverage([rec(60), rec(75), rec(80)])).toEqual({ avgPct: 72, count: 3 });
  });
  it('brak egzaminów → null', () => {
    expect(examAverage([])).toBeNull();
  });
});
