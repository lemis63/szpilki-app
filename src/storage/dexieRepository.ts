/** Implementacja ProgressRepository na IndexedDB (Dexie). Jedyne miejsce w aplikacji, które zna Dexie. */
import { Dexie, type EntityTable } from 'dexie';
import { examToRecords, type ExamRecord, type PinProgress, type ReviewLog } from '@/core/progress';
import type { ExamState } from '@/core/session';
import type { ProgressRepository } from './ProgressRepository';

interface KvEntry {
  key: string;
  value: unknown;
}

const ACTIVE_EXAM = 'activeExam';

class SzpilkiDb extends Dexie {
  exams!: EntityTable<ExamRecord, 'id'>;
  reviews!: EntityTable<ReviewLog, 'id'>;
  progress!: EntityTable<PinProgress, 'pinId'>;
  kv!: EntityTable<KvEntry, 'key'>;

  constructor(name: string) {
    super(name);
    // Zmiana schematu = nowa wersja z migracją (nigdy edycja istniejącej).
    this.version(1).stores({
      exams: 'id, finishedAt, *sectionIds',
      reviews: 'id, pinId, structureId, sessionId, at',
      progress: 'pinId, box, lastSeenAt',
      kv: 'key',
    });
  }
}

export function createDexieRepository(dbName = 'szpilki'): ProgressRepository & { close(): void } {
  const db = new SzpilkiDb(dbName);

  return {
    async recordExam(exam: ExamState, structureOf: (pinId: string) => string | undefined) {
      return db.transaction('rw', [db.exams, db.reviews, db.progress, db.kv], async () => {
        const existing = await db.exams.get(exam.id);
        if (existing) return existing;
        const prevList = await db.progress.bulkGet(exam.pinIds);
        const previous = new Map(prevList.filter((p): p is PinProgress => !!p).map((p) => [p.pinId, p]));
        const { record, reviews, progress } = examToRecords(exam, structureOf, previous);
        await db.exams.put(record);
        await db.reviews.bulkPut(reviews);
        await db.progress.bulkPut(progress);
        await db.kv.delete(ACTIVE_EXAM);
        return record;
      });
    },

    getExam: (id) => db.exams.get(id),

    async listExams(opts = {}) {
      const base = opts.sectionId
        ? db.exams.where('sectionIds').equals(opts.sectionId)
        : db.exams.toCollection();
      const all = await base.toArray();
      all.sort((a, b) => b.finishedAt - a.finishedAt);
      return opts.limit ? all.slice(0, opts.limit) : all;
    },

    getProgress: () => db.progress.toArray(),

    async saveActiveExam(exam) {
      if (exam && exam.phase !== 'finished') await db.kv.put({ key: ACTIVE_EXAM, value: exam });
      else await db.kv.delete(ACTIVE_EXAM);
    },

    async loadActiveExam() {
      const entry = await db.kv.get(ACTIVE_EXAM);
      const exam = entry?.value as ExamState | undefined;
      return exam && exam.phase !== 'finished' ? exam : null;
    },

    async clearAll() {
      await db.transaction('rw', [db.exams, db.reviews, db.progress, db.kv], async () => {
        await Promise.all([db.exams.clear(), db.reviews.clear(), db.progress.clear(), db.kv.clear()]);
      });
    },

    close: () => db.close(),
  };
}
