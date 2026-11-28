import { describe, expect, it } from 'vitest';
import type { Pin3D } from './content/schemas';
import { applyGrade, examToRecords, isMastered, type PinProgress } from './progress';
import { createExam, examReducer, seededRng, type ExamState } from './session';

describe('applyGrade (pudełka Leitnera)', () => {
  it('nowa szpilka: Znam → 1, Nie znam → 1', () => {
    expect(applyGrade(undefined, 'p', 'known', 5)).toMatchObject({ box: 1, seen: 1, known: 1, unknown: 0 });
    expect(applyGrade(undefined, 'p', 'unknown', 5)).toMatchObject({ box: 1, seen: 1, known: 0, unknown: 1 });
  });

  it('Znam przesuwa w górę do 4, Nie znam cofa do 1', () => {
    let p: PinProgress | undefined;
    for (let i = 0; i < 6; i++) p = applyGrade(p, 'p', 'known', i);
    expect(p!.box).toBe(4);
    p = applyGrade(p, 'p', 'unknown', 9);
    expect(p).toMatchObject({ box: 1, seen: 7, known: 6, unknown: 1, lastSeenAt: 9, lastResult: 'unknown' });
  });

  it('opanowana = pudełko ≥ 3', () => {
    expect(isMastered(undefined)).toBe(false);
    expect(isMastered({ ...applyGrade(undefined, 'p', 'known', 0), box: 3 })).toBe(true);
  });
});

describe('examToRecords', () => {
  const pin = (n: number): Pin3D => ({
    id: `p3d.ul-osteo.000${n}`,
    kind: '3d',
    structureId: `s${n}`,
    sectionId: 'ul-osteo',
    createdAt: '2026-11-28',
    modelId: 'ul-osteo',
    anchor: { mesh: 'humerus_R', point: [0, 0, 0], normal: [0, 0, 1] },
    camera: { position: [0, 0, 1], target: [0, 0, 0], fov: 35 },
  });
  const pins = [pin(1), pin(2)];
  const structureOf = (id: string) => pins.find((p) => p.id === id)?.structureId;

  function finished(grades: ('known' | 'unknown')[]): ExamState {
    let s = createExam(
      pins,
      {
        sectionIds: ['ul-osteo'],
        source: '3d',
        count: 2,
        answerLangs: ['pl'],
        secondsPerPin: null,
        passThresholdPct: 60,
      },
      { now: 0, rng: seededRng(1), id: 'e1' },
    );
    let t = 0;
    for (const g of grades) {
      s = examReducer(s, { type: 'reveal', now: (t += 1000) });
      s = examReducer(s, { type: 'grade', grade: g, now: (t += 500) });
    }
    return s;
  }

  it('buduje rekord, logi i postęp', () => {
    const exam = finished(['known', 'unknown']);
    const prev = new Map([
      [exam.pinIds[0]!, { ...applyGrade(undefined, exam.pinIds[0]!, 'known', 0), box: 2 as const }],
    ]);
    const { record, reviews, progress } = examToRecords(exam, structureOf, prev);

    expect(record).toMatchObject({
      id: 'e1',
      sectionIds: ['ul-osteo'],
      scorePct: 50,
      passed: false,
      finishedAt: 3000,
    });
    expect(reviews.map((r) => r.id)).toEqual(exam.pinIds.map((id) => `e1:${id}`));
    expect(reviews[0]).toMatchObject({ result: 'known', mode: 'exam', msToReveal: 1000, timedOut: false });
    expect(progress[0]!.box).toBe(3); // 2 → 3
    expect(progress[1]!.box).toBe(1);
  });

  it('odmawia zapisu niezakończonego egzaminu', () => {
    expect(() => examToRecords(finished(['known']), structureOf, new Map())).toThrow();
  });
});
