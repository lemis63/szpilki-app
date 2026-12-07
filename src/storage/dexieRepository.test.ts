import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { Pin3D } from '@/core/content/schemas';
import { createExam, examReducer, seededRng, type ExamState } from '@/core/session';
import { Dexie } from 'dexie';
import { openDexieStorage } from './dexieRepository';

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
function storage() {
  const s = openDexieStorage(`test-${++n}`);
  repos.push(s);
  return s;
}
const repo = () => storage().progress;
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

describe('nazwy własne', () => {
  it('zapisuje, podmienia i usuwa nadpisania (klucz: struktura + język)', async () => {
    const { names } = storage();
    await names.setOverride({ structureId: 'humerus', lang: 'pl', value: 'Ramię', updatedAt: 1 });
    await names.setOverride({ structureId: 'humerus', lang: 'la', value: 'Os humeri', updatedAt: 2 });
    await names.setOverride({ structureId: 'humerus', lang: 'pl', value: 'Kość ramieniowa', updatedAt: 3 });
    expect((await names.listOverrides()).map((o) => `${o.lang}:${o.value}`).sort()).toEqual([
      'la:Os humeri',
      'pl:Kość ramieniowa',
    ]);
    await names.deleteOverride('humerus', 'la');
    expect(await names.listOverrides()).toHaveLength(1);
    await names.clearOverrides();
    expect(await names.listOverrides()).toEqual([]);
  });

  it('migracja v1 → v2 zachowuje wyniki zapisane w starej bazie', async () => {
    const name = `migr-${++n}`;
    const v1 = new Dexie(name);
    v1.version(1).stores({
      exams: 'id, finishedAt, *sectionIds',
      reviews: 'id',
      progress: 'pinId',
      kv: 'key',
    });
    await v1
      .table('progress')
      .put({ pinId: 'p1', box: 3, seen: 4, known: 3, unknown: 1, lastSeenAt: 1, lastResult: 'known' });
    v1.close();

    const s = openDexieStorage(name);
    repos.push(s);
    expect(await s.progress.getProgress()).toHaveLength(1);
    await s.names.setOverride({ structureId: 'radius', lang: 'pl', value: 'Promieniowa', updatedAt: 1 });
    expect(await s.names.listOverrides()).toHaveLength(1);
  });
});

describe('trening', () => {
  it('każda odpowiedź od razu zmienia postęp i trafia do logu', async () => {
    const r = repo();
    const base = { sessionId: 'd1', pinId: 'p3d.ul-osteo.0001', structureId: 's1', msToReveal: 900 };
    expect((await r.recordDrillAnswer({ ...base, grade: 'known', at: 1 })).box).toBe(1);
    expect((await r.recordDrillAnswer({ ...base, grade: 'known', at: 2 })).box).toBe(2);
    const p = await r.recordDrillAnswer({ ...base, grade: 'unknown', at: 3 });
    expect(p).toMatchObject({ box: 1, seen: 3, known: 2, unknown: 1 });
    expect(await r.getProgress()).toHaveLength(1);
  });
});

describe('kopia zapasowa', () => {
  it('eksport → przywrócenie na czystym urządzeniu odtwarza postęp, historię i nazwy', async () => {
    const a = storage();
    await a.progress.recordExam(exam('e1', ['known', 'unknown']), structureOf);
    await a.progress.recordDrillAnswer({
      sessionId: 'd1',
      pinId: 'p3d.ul-osteo.0003',
      structureId: 's3',
      grade: 'known',
      at: 9000,
      msToReveal: 100,
    });
    await a.names.setOverride({ structureId: 's1', lang: 'pl', value: 'Moja nazwa', updatedAt: 1 });
    await a.progress.saveActiveExam(examReducer(exam('e2', []), { type: 'reveal', now: 1 }));

    const { createBackup, parseBackup } = await import('@/core/backup');
    const file = JSON.parse(
      JSON.stringify(createBackup(await a.backup.exportData(), { now: 1, appVersion: 't' })),
    );
    const parsed = parseBackup(file);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const b = storage();
    await b.names.setOverride({ structureId: 's2', lang: 'la', value: 'Stara', updatedAt: 1 });
    await b.progress.saveActiveExam(examReducer(exam('e3', []), { type: 'reveal', now: 1 }));
    await b.backup.restoreData(parsed.value.data);

    expect(await b.progress.listExams()).toHaveLength(1);
    expect(await b.progress.getProgress()).toEqual(await a.progress.getProgress());
    expect(await b.names.listOverrides()).toEqual(await a.names.listOverrides());
    expect(await b.progress.loadActiveExam()).toBeNull();
  });
});
