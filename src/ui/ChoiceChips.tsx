/** Grupa przycisków-wyborów (pojedynczy lub wielokrotny wybór) — konfiguracja egzaminu, ustawienia. */
export interface Choice<T> {
  value: T;
  label: string;
  disabled?: boolean;
}

export function ChoiceChips<T extends string | number | null>({
  legend,
  choices,
  selected,
  onToggle,
}: {
  legend: string;
  choices: readonly Choice<T>[];
  /** Wybrane wartości (dla pojedynczego wyboru — jedna). */
  selected: readonly T[];
  onToggle: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((c) => {
          const on = selected.includes(c.value);
          return (
            <button
              key={String(c.value)}
              type="button"
              aria-pressed={on}
              disabled={c.disabled}
              onClick={() => onToggle(c.value)}
              className={
                'min-h-touch rounded-full border px-4 text-sm font-medium transition-colors ' +
                'disabled:cursor-not-allowed disabled:opacity-40 ' +
                (on ? 'border-accent bg-accent-soft text-accent' : 'border-border bg-surface text-text')
              }
            >
              {c.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
