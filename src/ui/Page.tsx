import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronLeft } from 'lucide-react';

/**
 * Strona z dużym tytułem. `back` — strzałka powrotu przed tytułem (Ustawienia, Edycja nazw),
 * `action` — element w prawym górnym rogu (np. koło zębate na Profilu).
 */
export function Page({
  title,
  back,
  backLabel,
  action,
  children,
}: {
  title: string;
  back?: string;
  backLabel?: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <header className="flex min-h-touch items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {back && (
            <Link
              to={back}
              aria-label={backLabel}
              className="-ml-2 flex size-touch shrink-0 items-center justify-center rounded-full text-text"
            >
              <ChevronLeft size={24} strokeWidth={1.75} aria-hidden />
            </Link>
          )}
          <h1 className={(back ? 'text-2xl' : 'text-3xl') + ' truncate font-bold tracking-tight'}>{title}</h1>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`surface-card rounded-lg p-4 ${className}`.trim()}>{children}</div>;
}

/** Nagłówek grupy w karcie (np. „JĘZYK I WYGLĄD”). */
export function CardLabel({ children }: { children: ReactNode }) {
  return <h2 className="text-xs font-semibold tracking-wider text-text-subtle uppercase">{children}</h2>;
}

/** Cienki pasek postępu (0–1). */
export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 1000) / 10;
  return (
    <div className={`h-1 overflow-hidden rounded-full bg-track ${className}`.trim()} aria-hidden>
      <div className="h-full rounded-full bg-fill transition-all duration-300" style={{ width: `${pct}%` }} />
    </div>
  );
}
