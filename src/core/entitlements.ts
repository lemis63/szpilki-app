/**
 * Uprawnienia (szkielet pod przyszłą wersję Pro) — czysta logika, bez płatności.
 * Dziś każdy ma plan „pro” (wszystko odblokowane). Plan „free” istnieje tylko jako symulacja w trybie dev,
 * żeby obejrzeć kłódki i okno zapowiedzi Pro.
 */
export type Plan = 'pro' | 'free';
export const PLANS: readonly Plan[] = ['pro', 'free'];

/** Ile pierwszych działów (wg `order`) jest dostępnych w planie darmowym. */
export const FREE_SECTION_COUNT = 1;

/** Działy dostępne w planie darmowym: pierwsze `FREE_SECTION_COUNT` wg kolejności. */
export function freeSectionIds(sections: readonly { id: string; order: number }[]): Set<string> {
  return new Set(
    [...sections]
      .sort((a, b) => a.order - b.order)
      .slice(0, FREE_SECTION_COUNT)
      .map((s) => s.id),
  );
}

export function isSectionUnlocked(plan: Plan, sectionId: string, free: ReadonlySet<string>): boolean {
  return plan === 'pro' || free.has(sectionId);
}
