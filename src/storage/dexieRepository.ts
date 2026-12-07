/**
 * Implementacja repozytoriów na IndexedDB (Dexie). Jedyne miejsce w aplikacji, które zna Dexie.
 * Jedna baza „szpilki”, kilka repozytoriów (postęp, nazwy własne).
 */
import { Dexie, type EntityTable } from 'dexie';
import type { BackupData } from '@/core/backup';
import type { NameOverride } from '@/core/names';
import {
  drillAnswerRecords,
  examToRecords,
  type ExamRecord,
  type PinProgress,
  type ReviewLog,
} from '@/core/progress';
import type { ExamState } from '@/core/session';
import type { BackupRepository } from './BackupRepository';
import type { NamesRepository } from './NamesRepository';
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
  overrides!: Dexie.Table<NameOverride, [string, string]>;

  constructor(name: string) {
    super(name);
    // Zmiana schematu = nowa wersja z migracją (nigdy edycja istniejącej) — dane z poprzednich wersji zostają.
    this.version(1).stores({
      exams: 'id, finishedAt, *sectionIds',
      reviews: 'id, pinId, structureId, sessionId, at',
      progress: 'pinId, box, lastSeenAt',
      kv: 'key',
    });
    // v2 (M6): nazwy własne, klucz złożony [struktura + język].
    this.version(2).stores({
      overrides: '[structureId+lang], structureId, updatedAt',
    });
  }
}

export interface DexieStorage {
  progress: ProgressRepository;
  names: NamesRepository;
  backup: BackupRepository;
  close(): void;
}

export function openDexieStorage(dbName = 'szpilki'): DexieStorage {
  const db = new SzpilkiDb(dbName);

  const progress: ProgressRepository = {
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

    async recordDrillAnswer(answer) {
      return db.transaction('rw', [db.reviews, db.progress], async () => {
        const { review, progress } = drillAnswerRecords(answer, await db.progress.get(answer.pinId));
        await db.reviews.put(review);
        await db.progress.put(progress);
        return progress;
      });
    },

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
  };

  const names: NamesRepository = {
    listOverrides: () => db.overrides.toArray(),
    async setOverride(o) {
      await db.overrides.put(o);
    },
    async deleteOverride(structureId, lang) {
      await db.overrides.delete([structureId, lang]);
    },
    async clearOverrides() {
      await db.overrides.clear();
    },
  };

  const backup: BackupRepository = {
    async exportData(): Promise<BackupData> {
      return db.transaction('r', [db.exams, db.reviews, db.progress, db.overrides], async () => {
        const [exams, reviews, progress, overrides] = await Promise.all([
          db.exams.toArray(),
          db.reviews.toArray(),
          db.progress.toArray(),
          db.overrides.toArray(),
        ]);
        return { exams, reviews, progress, overrides };
      });
    },

    async restoreData(data) {
      const tables = [db.exams, db.reviews, db.progress, db.overrides, db.kv];
      await db.transaction('rw', tables, async () => {
        await Promise.all(tables.map((t) => t.clear()));
        await db.exams.bulkPut(data.exams);
        await db.reviews.bulkPut(data.reviews);
        await db.progress.bulkPut(data.progress);
        await db.overrides.bulkPut(data.overrides);
      });
    },
  };

  return { progress, names, backup, close: () => db.close() };
}
