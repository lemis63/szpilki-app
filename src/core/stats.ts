/**
 * Statystyki Profilu — czysta logika na postępie szpilek i historii egzaminów.
 */
import type { Pin } from './content/schemas';
import { MASTERED_BOX, type ExamRecord, type PinProgress } from './progress';

/**
 * „Trudne” szpilki: z co najmniej jedną odpowiedzią „Nie znam” i jeszcze nieopanowane.
 * Kolejność: najwięcej błędów najpierw, potem najdawniej widziane.
 */
export function hardPins<P extends Pin>(pins: readonly P[], progress: ReadonlyMap<string, PinProgress>): P[] {
  return pins
    .filter((p) => {
      const pr = progress.get(p.id);
      return pr !== undefined && pr.unknown > 0 && pr.box < MASTERED_BOX;
    })
    .sort((a, b) => {
      const pa = progress.get(a.id)!;
      const pb = progress.get(b.id)!;
      return pb.unknown - pa.unknown || pa.lastSeenAt - pb.lastSeenAt;
    });
}

/** Struktury trudnych szpilek z sumą błędów (kilka szpilek tej samej struktury liczy się razem). */
export function hardStructures(
  pins: readonly Pin[],
  progress: ReadonlyMap<string, PinProgress>,
): { structureId: string; errors: number }[] {
  const errors = new Map<string, number>();
  for (const p of hardPins(pins, progress))
    errors.set(p.structureId, (errors.get(p.structureId) ?? 0) + progress.get(p.id)!.unknown);
  return [...errors]
    .map(([structureId, n]) => ({ structureId, errors: n }))
    .sort((a, b) => b.errors - a.errors);
}

/** Średni wynik egzaminów (zaokrąglony) i liczba podejść; null przy braku egzaminów. */
export function examAverage(records: readonly ExamRecord[]): { avgPct: number; count: number } | null {
  if (!records.length) return null;
  const sum = records.reduce((s, r) => s + r.scorePct, 0);
  return { avgPct: Math.round(sum / records.length), count: records.length };
}
