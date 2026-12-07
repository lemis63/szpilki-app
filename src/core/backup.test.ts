import { describe, expect, it } from 'vitest';
import {
  createBackup,
  createNamePack,
  parseBackup,
  parseNamePack,
  summarizeBackup,
  type BackupData,
} from './backup';
import type { NameOverride } from './names';

const data: BackupData = {
  exams: [
    {
      id: 'exam-1',
      sectionIds: ['ul-osteo'],
      finishedAt: 2000,
      scorePct: 80,
      passed: true,
      exam: {
        id: 'exam-1',
        config: { sectionIds: ['ul-osteo'], count: 1, secondsPerPin: 30, passPct: 60, source: '3d' },
        pinIds: ['p1'],
        index: 0,
        phase: 'finished',
        questionStartedAt: 1000,
        revealedAt: 1500,
        revealedByTimeout: false,
        results: {},
        startedAt: 1000,
        finishedAt: 2000,
      } as unknown as BackupData['exams'][number]['exam'],
    },
  ],
  reviews: [
    {
      id: 'exam-1:p1',
      pinId: 'p1',
      structureId: 'humerus',
      result: 'known',
      timedOut: false,
      mode: 'exam',
      sessionId: 'exam-1',
      at: 2000,
      msToReveal: 500,
    },
  ],
  progress: [{ pinId: 'p1', box: 1, seen: 1, known: 1, unknown: 0, lastSeenAt: 2000, lastResult: 'known' }],
  overrides: [{ structureId: 'humerus', lang: 'pl', value: 'Kość ramienna', updatedAt: 1 }],
};

describe('backup', () => {
  it('kopia przechodzi przez JSON bez strat', () => {
    const file = createBackup(data, { now: 5, appVersion: '1.0.0' });
    const parsed = parseBackup(JSON.parse(JSON.stringify(file)));
    expect(parsed).toEqual({ ok: true, value: file });
    expect(summarizeBackup(file)).toEqual({ exams: 1, pins: 1, names: 1, exportedAt: 5 });
  });

  it('odrzuca obcy plik i uszkodzone rekordy', () => {
    expect(parseBackup({ hello: 'world' })).toEqual({ ok: false, error: 'invalid' });
    const file = createBackup(data, { now: 5, appVersion: '1.0.0' });
    const broken = { ...file, data: { ...file.data, progress: [{ pinId: 'p1', box: 9 }] } };
    expect(parseBackup(broken)).toEqual({ ok: false, error: 'invalid' });
  });

  it('kopia z nowszej wersji formatu → newer', () => {
    const file = { ...createBackup(data, { now: 5, appVersion: '9.0.0' }), schemaVersion: 2 };
    expect(parseBackup(file)).toEqual({ ok: false, error: 'newer' });
  });
});

describe('namepack', () => {
  const overrides: NameOverride[] = [
    { structureId: 'radius', lang: 'la', value: 'Radius', updatedAt: 1 },
    { structureId: 'humerus', lang: 'pl', value: 'Ramię', updatedAt: 1 },
  ];

  it('eksport bez dat edycji, posortowany; import pomija nieznane struktury i puste nazwy', () => {
    const pack = createNamePack(overrides, { now: 3, appVersion: '1.0.0' });
    expect(pack.entries.map((e) => e.structureId)).toEqual(['humerus', 'radius']);
    expect(pack.entries[0]).not.toHaveProperty('updatedAt');

    const json = JSON.parse(
      JSON.stringify({
        ...pack,
        entries: [
          ...pack.entries,
          { structureId: 'unknown', lang: 'pl', value: 'X' },
          { structureId: 'humerus', lang: 'la', value: '  ' },
        ],
      }),
    );
    const parsed = parseNamePack(json, (id) => id !== 'unknown', 10);
    expect(parsed.ok && parsed.value).toEqual([
      { structureId: 'humerus', lang: 'pl', value: 'Ramię', updatedAt: 10 },
      { structureId: 'radius', lang: 'la', value: 'Radius', updatedAt: 10 },
    ]);
  });

  it('kopia zapasowa nie jest paczką nazw', () => {
    const file = createBackup(data, { now: 5, appVersion: '1.0.0' });
    expect(parseNamePack(file, () => true, 1)).toEqual({ ok: false, error: 'invalid' });
  });
});
