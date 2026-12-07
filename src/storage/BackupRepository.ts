/** Pełna kopia zapasowa danych urządzenia — UI zna tylko ten interfejs, nie Dexie. */
import type { BackupData } from '@/core/backup';

export interface BackupRepository {
  /** Wszystko, co warto zachować: historia egzaminów, logi odpowiedzi, postęp szpilek, nazwy własne. */
  exportData(): Promise<BackupData>;
  /**
   * Zastępuje dane urządzenia kopią (w jednej transakcji: albo wszystko, albo nic).
   * Trwający, niedokończony egzamin jest porzucany.
   */
  restoreData(data: BackupData): Promise<void>;
}
