import { describe, expect, it } from 'vitest';
import type { Pin3D } from './content/schemas';
import {
  createExam,
  currentPinId,
  eligiblePins,
  examReducer,
  pickExamPins,
  remainingMs,
  retryWrong,
  scoreExam,
  seededRng,
  shuffle,
  type ExamConfig,
  type ExamState,
} from './session';

const pin = (n: number, structureId = `s${n}`, sectionId = 'ul-osteo'): Pin3D => ({
  id: `p3d.${sectionId}.${String(n).padStart(4, '0')}`,
  kind: '3d',
  structureId,
  sectionId,
  side: 'R',
  createdAt: '2026-11-28',
  modelId: 'ul-osteo',
  anchor: { mesh: 'humerus_R', point: [0, 0, 0], normal: [0, 0, 1] },
  camera: { position: [0, 0, 1], target: [0, 0, 0], fov: 35 },
});

const config: ExamConfig = {
  sectionIds: ['ul-osteo'],
  source: '3d',
  count: 3,
  answerLangs: ['pl', 'la'],
  secondsPerPin: 45,
  passThresholdPct: 60,
};

const pins = [1, 2, 3, 4, 5].map((n) => pin(n));
const start = (over: Partial<ExamConfig> = {}) =>
  createExam(pins, { ...config, ...over }, { now: 1000, rng: seededRng(7), id: 'e1' });

function play(state: ExamState, grades: ('known' | 'unknown')[], t0 = 2000): ExamState {
  let s = state;
  let t = t0;
  for (const g of grades) {
    s = examReducer(s, { type: 'reveal', now: (t += 3000) });
    s = examReducer(s, { type: 'grade', grade: g, now: (t += 1000) });
  }
  return s;
}

describe('losowanie', () => {
  it('shuffle jest deterministyczny dla ziarna i nie gubi elementów', () => {
    const a = shuffle([1, 2, 3, 4, 5], seededRng(1));
    expect(shuffle([1, 2, 3, 4, 5], seededRng(1))).toEqual(a);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('filtruje szpilki po dziale i rodzaju', () => {
    expect(eligiblePins([...pins, pin(9, 's9', 'inny')], config)).toHaveLength(5);
    expect(eligiblePins(pins, { ...config, source: '2d' })).toHaveLength(0);
  });

  it('najpierw unikalne struktury, potem powtórki', () => {
    const dup = [pin(1, 'a'), pin(2, 'a'), pin(3, 'b')];
    const ids = pickExamPins(dup, 2, seededRng(3));
    expect(new Set(ids.map((id) => dup.find((p) => p.id === id)!.structureId)).size).toBe(2);
    expect(pickExamPins(dup, 10, seededRng(3))).toHaveLength(3);
  });

  it('bierze tyle szpilek, ile ustawiono (albo wszystkie dostępne)', () => {
    expect(start().pinIds).toHaveLength(3);
    expect(start({ count: 50 }).pinIds).toHaveLength(5);
  });

  it('bez szpilek egzamin od razu jest zakończony', () => {
    expect(createExam([], config, { now: 0, rng: seededRng(1), id: 'x' }).phase).toBe('finished');
  });
});

describe('przebieg', () => {
  it('pytanie → odpowiedź → ocena → następna szpilka', () => {
    let s = start();
    const first = currentPinId(s);
    expect(s.phase).toBe('question');
    s = examReducer(s, { type: 'grade', grade: 'known', now: 1500 }); // ocena przed odsłonięciem — ignorowana
    expect(s.phase).toBe('question');
    s = examReducer(s, { type: 'reveal', now: 5000 });
    expect(s.phase).toBe('revealed');
    s = examReducer(s, { type: 'grade', grade: 'known', now: 6000 });
    expect(s.index).toBe(1);
    expect(s.phase).toBe('question');
    expect(s.results[first!]).toEqual({ grade: 'known', timedOut: false, msToReveal: 4000 });
    expect(s.questionStartedAt).toBe(6000);
  });

  it('koniec czasu odsłania odpowiedź, a ocena zapamiętuje timeout', () => {
    let s = start();
    expect(remainingMs(s, 1000 + 40_000)).toBe(5000);
    expect(remainingMs(s, 1000 + 99_000)).toBe(0);
    s = examReducer(s, { type: 'reveal', now: 46_000, byTimeout: true });
    expect(remainingMs(s, 50_000)).toBeNull();
    s = examReducer(s, { type: 'grade', grade: 'unknown', now: 47_000 });
    expect(Object.values(s.results)[0]!.timedOut).toBe(true);
  });

  it('bez limitu czasu nie ma odliczania', () => {
    expect(remainingMs(start({ secondsPerPin: null }), 999_999)).toBeNull();
  });

  it('po ostatniej szpilce egzamin się kończy', () => {
    const s = play(start(), ['known', 'unknown', 'known']);
    expect(s.phase).toBe('finished');
    expect(s.finishedAt).not.toBeNull();
    expect(currentPinId(s)).toBeNull();
    expect(examReducer(s, { type: 'reveal', now: 1 })).toBe(s);
  });
});

describe('wynik', () => {
  it('liczy procent i zaliczenie względem progu', () => {
    const s = play(start(), ['known', 'unknown', 'known']);
    expect(scoreExam(s)).toMatchObject({ total: 3, known: 2, unknown: 1, pct: 67, passed: true });
    expect(scoreExam({ ...s, config: { ...s.config, passThresholdPct: 70 } }).passed).toBe(false);
  });

  it('próg jest włącznie (60% przy progu 60% = zaliczony)', () => {
    const s = play(start({ count: 5 }), ['known', 'known', 'known', 'unknown', 'unknown']);
    expect(scoreExam(s)).toMatchObject({ pct: 60, passed: true });
  });

  it('„Powtórz błędne” tworzy egzamin tylko z błędnych szpilek', () => {
    const s = play(start(), ['unknown', 'known', 'unknown']);
    const wrong = scoreExam(s).wrongPinIds;
    const r = retryWrong(s, { now: 9, rng: seededRng(2), id: 'e2' });
    expect([...r.pinIds].sort()).toEqual([...wrong].sort());
    expect(r.phase).toBe('question');
    expect(r.config.answerLangs).toEqual(['pl', 'la']);
  });
});

describe('wznawianie', () => {
  it('bieżąca szpilka dostaje pełny czas od nowa, odsłonięta zostaje odsłonięta', async () => {
    const { resumeExam } = await import('./session');
    const s = start();
    const resumed = resumeExam(s, 500_000);
    expect(remainingMs(resumed, 500_000)).toBe(45_000);
    expect(resumed.pinIds).toEqual(s.pinIds);
    const revealed = examReducer(s, { type: 'reveal', now: 2000 });
    expect(resumeExam(revealed, 9)).toBe(revealed);
  });
});
