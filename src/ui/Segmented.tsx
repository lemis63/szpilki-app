/** Przełącznik segmentowy (pojedynczy wybór) — Ustawienia: język, motyw. */
export function Segmented<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm text-text-muted">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-md bg-surface-muted p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={
              'flex min-h-touch cursor-pointer items-center justify-center rounded-sm text-sm font-semibold transition-colors ' +
              'has-focus-visible:outline-2 has-focus-visible:outline-focus ' +
              (value === o.value ? 'btn-frost' : 'text-text-muted')
            }
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
