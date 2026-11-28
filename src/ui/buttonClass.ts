export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'danger';

const base =
  'inline-flex min-h-touch items-center justify-center gap-2 rounded-md px-4 text-base font-medium ' +
  'transition-colors disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent enabled:hover:bg-accent-hover',
  secondary: 'border border-border bg-surface text-text enabled:hover:bg-surface-muted',
  ghost: 'text-accent enabled:hover:bg-accent-soft',
  success: 'bg-success text-on-accent enabled:hover:opacity-90',
  danger: 'bg-danger text-on-accent enabled:hover:opacity-90',
};

/** Klasy przycisku — także dla <Link> wyglądających jak przycisk. */
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `${base} ${variants[variant]} ${extra}`.trim();
}
