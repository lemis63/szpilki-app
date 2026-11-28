/**
 * Postęp użytkownika — czysta logika (bez bazy). Zapis robi warstwa src/storage.
 *
 * Pudełka Leitnera 0–4 (docs/ARCHITEKTURA.md): „Znam” → +1 (max 4), „Nie znam” → 1.
 * „Opanowana” szpilka = pudełko ≥ 3. Surowy ReviewLog pozwala później przeliczyć postęp innym algorytmem (np. FSRS).
 */
import { scoreExam, type ExamState, type Grade } from './session';

export type Box = 0 | 1 | 2 | 3 | 4;
export const MASTERED_BOX: Box = 3;

export interface PinProgress {
  pinId: string;
  box: Box;
  seen: number;
  known: number;
  unknown: number;
  lastSeenAt: number;
  lastResult: Grade;
}

export interface ReviewLog {
  /** `${sessionId}:${pinId}` — ponowny zapis tej samej sesji niczego nie dubluje. */
  id: string;
  pinId: string;
  structureId: string;
  result: Grade;
  timedOut: boolean;
  mode: 'exam' | 'drill';
  sessionId: string;
  at: number;
  msToReveal: number;
}

/** Zakończony egzamin w historii: końcowy stan sesji + wynik (wystarcza do odtworzenia podsumowania). */
export interface ExamRecord {
  exam: ExamState;
  id: string;
  sectionIds: string[];
  finishedAt: number;
  scorePct: number;
  passed: boolean;
}

export function applyGrade(
  prev: PinProgress | undefined,
  pinId: string,
  grade: Grade,
  at: number,
): PinProgress {
  const box = prev?.box ?? 0;
  return {
    pinId,
    box: grade === 'known' ? (Math.min(4, box + 1) as Box) : 1,
    seen: (prev?.seen ?? 0) + 1,
    known: (prev?.known ?? 0) + (grade === 'known' ? 1 : 0),
    unknown: (prev?.unknown ?? 0) + (grade === 'unknown' ? 1 : 0),
    lastSeenAt: at,
    lastResult: grade,
  };
}

export function isMastered(p: PinProgress | undefined): boolean {
  return (p?.box ?? 0) >= MASTERED_BOX;
}

/**
 * Wszystko, co trzeba zapisać po zakończonym egzaminie: rekord historii, logi odpowiedzi, nowy postęp szpilek.
 * Szpilki bez oceny (np. przerwany egzamin) są pomijane.
 */
export function examToRecords(
  exam: ExamState,
  structureOf: (pinId: string) => string | undefined,
  previous: ReadonlyMap<string, PinProgress>,
): { record: ExamRecord; reviews: ReviewLog[]; progress: PinProgress[] } {
  if (exam.phase !== 'finished' || exam.finishedAt === null) throw new Error('Egzamin nie jest zakończony');
  const score = scoreExam(exam);
  const at = exam.finishedAt;

  const reviews: ReviewLog[] = [];
  const progress: PinProgress[] = [];
  for (const pinId of exam.pinIds) {
    const r = exam.results[pinId];
    const structureId = structureOf(pinId);
    if (!r || !structureId) continue;
    reviews.push({
      id: `${exam.id}:${pinId}`,
      pinId,
      structureId,
      result: r.grade,
      timedOut: r.timedOut,
      mode: 'exam',
      sessionId: exam.id,
      at,
      msToReveal: r.msToReveal,
    });
    progress.push(applyGrade(previous.get(pinId), pinId, r.grade, at));
  }

  return {
    record: {
      exam,
      id: exam.id,
      sectionIds: exam.config.sectionIds,
      finishedAt: at,
      scorePct: score.pct,
      passed: score.passed,
    },
    reviews,
    progress,
  };
}

export interface DrillAnswer {
  sessionId: string;
  pinId: string;
  structureId: string;
  grade: Grade;
  at: number;
  msToReveal: number;
}

/** Odpowiedź w treningu: log (id unikalne w sesji dzięki czasowi) + nowy postęp szpilki. */
export function drillAnswerRecords(
  answer: DrillAnswer,
  previous: PinProgress | undefined,
): { review: ReviewLog; progress: PinProgress } {
  return {
    review: {
      id: `${answer.sessionId}:${answer.pinId}:${answer.at}`,
      pinId: answer.pinId,
      structureId: answer.structureId,
      result: answer.grade,
      timedOut: false,
      mode: 'drill',
      sessionId: answer.sessionId,
      at: answer.at,
      msToReveal: answer.msToReveal,
    },
    progress: applyGrade(previous, answer.pinId, answer.grade, answer.at),
  };
}
