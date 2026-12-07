/**
 * Uprawnienia użytkownika (szkielet pod przyszły paywall, bez płatności).
 *
 * Produkcja: zawsze plan „pro” — wszystkie działy odblokowane.
 * Dev (`import.meta.env.DEV`): przełącznik w Ustawieniach symuluje plan „Darmowy” (tylko 1. dział), żeby obejrzeć
 * kłódki i okno zapowiedzi Pro. Wybór symulacji zapisany w localStorage; w buildzie produkcyjnym jest ignorowany.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { freeSectionIds, isSectionUnlocked, type Plan } from '@/core/entitlements';
import { sections } from '@/content/bundle';

const DEV_PLAN_KEY = 'szpilki.devPlan';
const FREE = freeSectionIds(sections);
const listeners = new Set<() => void>();

function readDevPlan(): Plan {
  if (!import.meta.env.DEV) return 'pro';
  try {
    return localStorage.getItem(DEV_PLAN_KEY) === 'free' ? 'free' : 'pro';
  } catch {
    return 'pro';
  }
}

let plan: Plan = typeof window === 'undefined' ? 'pro' : readDevPlan();

/** Tylko dev: symulacja planu. W produkcji nic nie robi. */
export function setSimulatedPlan(next: Plan): void {
  if (!import.meta.env.DEV) return;
  plan = next;
  try {
    localStorage.setItem(DEV_PLAN_KEY, next);
  } catch {
    // symulacja tylko na czas sesji
  }
  for (const l of listeners) l();
}

export interface Entitlements {
  isPro: boolean;
  plan: Plan;
  isSectionUnlocked: (sectionId: string) => boolean;
}

export function useEntitlements(): Entitlements {
  const current = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => plan,
    () => 'pro' as Plan,
  );
  const unlocked = useCallback((sectionId: string) => isSectionUnlocked(current, sectionId, FREE), [current]);
  return { isPro: current === 'pro', plan: current, isSectionUnlocked: unlocked };
}
