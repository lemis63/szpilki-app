/**
 * Interfejs zapisu postępów — UI zna tylko to (zasada 6 w CLAUDE.md), nie Dexie.
 * Implementacja: dexieRepository.ts (IndexedDB). Na iOS (Capacitor) może dojść adapter SQLite.
 */
import type { DrillAnswer, ExamRecord, PinProgress } from '@/core/progress';
import type { ExamState } from '@/core/session';

export interface ProgressRepository {
  /**
   * Zapisuje zakończony egzamin: historia + logi odpowiedzi + postęp szpilek, w jednej transakcji.
   * Idempotentne: ponowny zapis tego samego egzaminu (to samo id) niczego nie zmienia.
   */
  recordExam(exam: ExamState, structureOf: (pinId: string) => string | undefined): Promise<ExamRecord>;
  getExam(id: string): Promise<ExamRecord | undefined>;
  /** Najnowsze najpierw. */
  listExams(opts?: { sectionId?: string; limit?: number }): Promise<ExamRecord[]>;
  getProgress(): Promise<PinProgress[]>;
  /** Odpowiedź w treningu: log + postęp szpilki w jednej transakcji. Zwraca nowy postęp. */
  recordDrillAnswer(answer: DrillAnswer): Promise<PinProgress>;

  /** Trwający egzamin (do wznowienia po odświeżeniu / zamknięciu karty). null = brak. */
  saveActiveExam(exam: ExamState | null): Promise<void>;
  loadActiveExam(): Promise<ExamState | null>;

  /** Usuwa wszystkie postępy (Ustawienia → Reset, M9). */
  clearAll(): Promise<void>;
}
