/**
 * Silnik sesji egzaminu „szpilki” — czysty TS (reducer + funkcje pomocnicze), bez UI i bez zegara.
 * Czas podaje wywołujący (`now`), losowość — wstrzykiwany generator (`rng`), więc całość jest deterministyczna w testach.
 *
 * Przebieg jednej szpilki: question → (Pokaż odpowiedź | koniec czasu) → revealed → Znam / Nie znam → następna.
 * Po ostatniej: finished.
 */
import type { AnswerLang, Pin } from './content/schemas';

export interface ExamConfig {
  sectionIds: string[];
  /** Na razie tylko 3D; 2D/mieszany dojdą z planszami (M8). */
  source: '3d' | '2d' | 'mixed';
  /** Liczba szpilek (gdy dostępnych mniej — wszystkie). */
  count: number;
  answerLangs: AnswerLang[];
  /** Limit czasu na szpilkę w sekundach; null = bez limitu. */
  secondsPerPin: number | null;
  passThresholdPct: number;
}

export type Grade = 'known' | 'unknown';

export interface PinResult {
  grade: Grade;
  /** Odpowiedź odsłonięta przez koniec czasu (a nie przyciskiem). */
  timedOut: boolean;
  /** Czas od pokazania szpilki do odsłonięcia odpowiedzi (ms). */
  msToReveal: number;
}

export interface ExamState {
  id: string;
  config: ExamConfig;
  pinIds: string[];
  index: number;
  phase: 'question' | 'revealed' | 'finished';
  /** Kiedy pokazano bieżącą szpilkę (ms, zegar wywołującego). */
  questionStartedAt: number;
  revealedAt: number | null;
  revealedByTimeout: boolean;
  results: Record<string, PinResult>;
  startedAt: number;
  finishedAt: number | null;
}

export type ExamAction =
  { type: 'reveal'; now: number; byTimeout?: boolean } | { type: 'grade'; grade: Grade; now: number };

export type Rng = () => number;

/** Tasowanie Fisher–Yates (nie modyfikuje wejścia). */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Szpilki pasujące do konfiguracji (dział + rodzaj). */
/** Domyślny próg zaliczenia egzaminu w % (będzie w Ustawieniach — M9). */
export const DEFAULT_PASS_PCT = 60;

export function eligiblePins(pins: readonly Pin[], config: Pick<ExamConfig, 'sectionIds' | 'source'>): Pin[] {
  return pins.filter(
    (p) => config.sectionIds.includes(p.sectionId) && (config.source === 'mixed' || p.kind === config.source),
  );
}

/**
 * Losuje szpilki do egzaminu: najpierw każda struktura (i strona) najwyżej raz — jak na prawdziwych szpilkach,
 * dopiero gdy brakuje, dobiera kolejne szpilki tych samych struktur.
 */
export function pickExamPins(pins: readonly Pin[], count: number, rng: Rng): string[] {
  const shuffled = shuffle(pins, rng);
  const seen = new Set<string>();
  const unique: Pin[] = [];
  const rest: Pin[] = [];
  for (const p of shuffled) {
    const key = `${p.structureId}|${p.side ?? ''}`;
    if (seen.has(key)) rest.push(p);
    else {
      seen.add(key);
      unique.push(p);
    }
  }
  return [...unique, ...rest].slice(0, Math.max(0, count)).map((p) => p.id);
}

export function createExam(
  pins: readonly Pin[],
  config: ExamConfig,
  opts: { now: number; rng: Rng; id: string; pinIds?: string[] },
): ExamState {
  const pinIds = opts.pinIds ?? pickExamPins(eligiblePins(pins, config), config.count, opts.rng);
  return {
    id: opts.id,
    config,
    pinIds,
    index: 0,
    phase: pinIds.length ? 'question' : 'finished',
    questionStartedAt: opts.now,
    revealedAt: null,
    revealedByTimeout: false,
    results: {},
    startedAt: opts.now,
    finishedAt: pinIds.length ? null : opts.now,
  };
}

export function examReducer(state: ExamState, action: ExamAction): ExamState {
  switch (action.type) {
    case 'reveal':
      if (state.phase !== 'question') return state;
      return {
        ...state,
        phase: 'revealed',
        revealedAt: action.now,
        revealedByTimeout: Boolean(action.byTimeout),
      };

    case 'grade': {
      if (state.phase !== 'revealed') return state;
      const pinId = state.pinIds[state.index]!;
      const results = {
        ...state.results,
        [pinId]: {
          grade: action.grade,
          timedOut: state.revealedByTimeout,
          msToReveal: (state.revealedAt ?? action.now) - state.questionStartedAt,
        },
      };
      const last = state.index >= state.pinIds.length - 1;
      return {
        ...state,
        results,
        index: last ? state.index : state.index + 1,
        phase: last ? 'finished' : 'question',
        questionStartedAt: action.now,
        revealedAt: null,
        revealedByTimeout: false,
        finishedAt: last ? action.now : null,
      };
    }
  }
}

export function currentPinId(state: ExamState): string | null {
  return state.phase === 'finished' ? null : (state.pinIds[state.index] ?? null);
}

/** Pozostały czas bieżącej szpilki w ms (null = bez limitu). */
export function remainingMs(state: ExamState, now: number): number | null {
  const limit = state.config.secondsPerPin;
  if (limit === null || state.phase !== 'question') return null;
  return Math.max(0, limit * 1000 - (now - state.questionStartedAt));
}

export interface ExamScore {
  total: number;
  known: number;
  unknown: number;
  timedOut: number;
  pct: number;
  passed: boolean;
  /** Szpilki ocenione „Nie znam” — w kolejności egzaminu. */
  wrongPinIds: string[];
}

export function scoreExam(state: ExamState): ExamScore {
  const graded = state.pinIds.filter((id) => state.results[id]);
  const wrongPinIds = graded.filter((id) => state.results[id]!.grade === 'unknown');
  const total = state.pinIds.length;
  const known = graded.length - wrongPinIds.length;
  const pct = total ? Math.round((known / total) * 100) : 0;
  return {
    total,
    known,
    unknown: wrongPinIds.length,
    timedOut: graded.filter((id) => state.results[id]!.timedOut).length,
    pct,
    passed: total > 0 && pct >= state.config.passThresholdPct,
    wrongPinIds,
  };
}

/** Nowy egzamin tylko z błędnych szpilek poprzedniego (kolejność przetasowana). */
export function retryWrong(state: ExamState, opts: { now: number; rng: Rng; id: string }): ExamState {
  const wrong = scoreExam(state).wrongPinIds;
  return createExam(
    [],
    { ...state.config, count: wrong.length },
    { ...opts, pinIds: shuffle(wrong, opts.rng) },
  );
}

/** Deterministyczny generator (mulberry32) — do testów i powtarzalnych losowań. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Wznowienie przerwanego egzaminu (odświeżenie / zamknięcie karty): bieżąca szpilka dostaje pełny czas od nowa —
 * czas spędzony poza aplikacją się nie liczy. Odsłonięta odpowiedź zostaje odsłonięta.
 */
export function resumeExam(state: ExamState, now: number): ExamState {
  if (state.phase !== 'question') return state;
  return { ...state, questionStartedAt: now };
}
