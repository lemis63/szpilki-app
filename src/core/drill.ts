/**
 * Tryb Treningowy — kolejka szpilek (czysty TS, bez UI i zegara).
 *
 * Lekki algorytm powtórek na pudełkach Leitnera (core/progress.ts): częściej podsuwa szpilki nieprzerobione
 * i te z „Nie znam”, rzadko opanowane. Ta sama szpilka nie wraca od razu (okno ostatnio pokazanych).
 */
import type { Pin } from './content/schemas';
import type { PinProgress } from './progress';
import type { Rng } from './session';

/** Waga losowania wg pudełka; brak postępu = nieprzerobiona. */
export const BOX_WEIGHTS = { unseen: 6, 0: 6, 1: 5, 2: 3, 3: 1, 4: 0.4 } as const;

export function pinWeight(progress: PinProgress | undefined): number {
  return progress ? BOX_WEIGHTS[progress.box] : BOX_WEIGHTS.unseen;
}

/** Ile ostatnio pokazanych szpilek pomijamy (zależnie od liczby dostępnych). */
export function recentWindow(available: number): number {
  return Math.max(0, Math.min(3, available - 1));
}

/**
 * Następna szpilka treningu: losowanie ważone (rng) spośród szpilek spoza okna ostatnio pokazanych.
 * `recent` — id ostatnio pokazanych, najnowsze na końcu.
 */
export function nextDrillPin(
  pins: readonly Pin[],
  progress: ReadonlyMap<string, PinProgress>,
  recent: readonly string[],
  rng: Rng,
): string | null {
  if (!pins.length) return null;
  const blocked = new Set(recent.slice(recent.length - recentWindow(pins.length)));
  const candidates = pins.filter((p) => !blocked.has(p.id));
  const weights = candidates.map((p) => pinWeight(progress.get(p.id)));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return candidates[0]?.id ?? null;
  let r = rng() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i]!;
    if (r < 0) return candidates[i]!.id;
  }
  return candidates[candidates.length - 1]!.id;
}

export interface DrillStats {
  known: number;
  unknown: number;
}

/** Statystyki działu: opanowane (pudełko ≥ 3), przerobione, wszystkie. */
export function sectionMastery(
  pins: readonly Pin[],
  progress: ReadonlyMap<string, PinProgress>,
): { mastered: number; seen: number; total: number } {
  let mastered = 0;
  let seen = 0;
  for (const p of pins) {
    const pr = progress.get(p.id);
    if (pr) seen++;
    if (pr && pr.box >= 3) mastered++;
  }
  return { mastered, seen, total: pins.length };
}
