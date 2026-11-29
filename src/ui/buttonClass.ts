export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const base =
  'inline-flex min-h-touch items-center justify-center gap-2 rounded-md px-4 text-base font-semibold ' +
  'transition-opacity active:opacity-80 disabled:cursor-not-allowed disabled:opacity-40';

const variants: Record<ButtonVariant, string> = {
  /** Główna akcja (Egzamin, Znam, Zapisz) — perłowa biel. */
  primary: 'btn-pearl enabled:hover:opacity-95',
  /** Drugorzędna (Trening, Powtórz trudne) — mrożona biel. */
  secondary: 'btn-frost enabled:hover:opacity-90',
  /** Tekstowa (Przywróć, linki w kartach). */
  ghost: 'text-text-muted enabled:hover:text-text',
  /** Negatywna samoocena (Nie znam). */
  danger: 'border border-danger-border bg-danger-soft text-danger enabled:hover:opacity-90',
};

/** Klasy przycisku — także dla <Link> wyglądających jak przycisk. */
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `${base} ${variants[variant]} ${extra}`.trim();
}
