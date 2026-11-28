import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { Pin3D } from '@/core/content/schemas';
import { createExam, examReducer, seededRng, type ExamState } from '@/core/session';
import { createDexieRepository } from './dexieRepository';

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
const pins = [pin(1), pin(2), pin(3)];
const structureOf = (id: string) => pins.find((p) => p.id === id)?.structureId;

function exam(id: string, grades: ('known' | 'unknown')[], t0 = 0): ExamState {
  let s = createExam(
    pins,
    {
      sectionIds: ['ul-osteo'],
      source: '3d',
      count: grades.length,
      answerLangs: ['pl'],
      secondsPerPin: 30,
      passThresholdPct: 60,
    },
    { now: t0, rng: seededRng(4), id },
  );
  let t = t0;
  for (const g of grades) {
    s = examReducer(s, { type: 'reveal', now: (t += 1000) });
    s = examReducer(s, { type: 'grade', grade: g, now: (t += 500) });
  }
  return s;
}

let n = 0;
const repos: { close(): void }[] = [];
function repo() {
  const r = createDexieRepository(`test-${++n}`);
  repos.push(r);
  return r;
}
afterEach(() => repos.splice(0).forEach((r) => r.close()));

describe('dexieRepository', () => {
  it('zapisuje egzamin, postęp i odtwarza go po id', async () => {
    const r = repo();
    const e = exam('e1', ['known', 'unknown', 'known']);
    const rec = await r.recordExam(e, structureOf);
    expect(rec).toMatchObject({ id: 'e1', scorePct: 67, passed: true });
    expect((await r.getExam('e1'))?.exam.results).toEqual(e.results);
    const progress = await r.getProgress();
    expect(progress).toHaveLength(3);
    expect(progress.every((p) => p.box === 1)).toBe(true);
  });

  it('ponowny zapis tego samego egzaminu niczego nie dubluje (StrictMode)', async () => {
    const r = repo();
    const e = exam('e1', ['known', 'known', 'known']);
    await Promise.all([r.recordExam(e, structureOf), r.recordExam(e, structureOf)]);
    await r.recordExam(e, structureOf);
    const progress = await r.getProgress();
    expect(progress.map((p) => p.box)).toEqual([1, 1, 1]);
    expect(progress.map((p) => p.seen)).toEqual([1, 1, 1]);
    expect(await r.listExams()).toHaveLength(1);
  });

  it('kolejne egzaminy przesuwają pudełka i lista jest od najnowszego', async () => {
    const r = repo();
    await r.recordExam(exam('e1', ['known', 'known', 'known'], 0), structureOf);
    await r.recordExam(exam('e2', ['known', 'known', 'known'], 10_000), structureOf);
    expect((await r.getProgress()).map((p) => p.box)).toEqual([2, 2, 2]);
    expect((await r.listExams()).map((x) => x.id)).toEqual(['e2', 'e1']);
    expect((await r.listExams({ sectionId: 'ul-osteo', limit: 1 })).map((x) => x.id)).toEqual(['e2']);
    expect(await r.listExams({ sectionId: 'inny' })).toEqual([]);
  });

  it('pamięta trwający egzamin i czyści go po zapisie wyniku', async () => {
    const r = repo();
    const running = createExam(
      pins,
      {
        sectionIds: ['ul-osteo'],
        source: '3d',
        count: 3,
        answerLangs: ['pl'],
        secondsPerPin: null,
        passThresholdPct: 60,
      },
      { now: 0, rng: seededRng(1), id: 'e9' },
    );
    await r.saveActiveExam(running);
    expect((await r.loadActiveExam())?.id).toBe('e9');
    await r.saveActiveExam(null);
    expect(await r.loadActiveExam()).toBeNull();

    await r.saveActiveExam(running);
    await r.recordExam(exam('e9', ['known', 'known', 'known']), structureOf);
    expect(await r.loadActiveExam()).toBeNull();
  });

  it('clearAll usuwa wszystko', async () => {
    const r = repo();
    await r.recordExam(exam('e1', ['known', 'known', 'known']), structureOf);
    await r.clearAll();
    expect(await r.listExams()).toEqual([]);
    expect(await r.getProgress()).toEqual([]);
  });
});
