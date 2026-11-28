import { useMemo, useState } from 'react';
import type { Structure } from '@/core/content/schemas';
import { rankStructures } from './pinLogic';

/** Wybór struktury dla szpilki: wyszukiwarka PL/LA/EN, najpierw kość trafionego mesha i jej części. */
export function StructurePicker({
  structures,
  boneId,
  sectionId,
  meshStructures,
  value,
  onChange,
}: {
  structures: readonly Structure[];
  boneId: string | null;
  sectionId: string;
  meshStructures: ReadonlySet<string>;
  value: string | null;
  onChange: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const results = useMemo(
    () => rankStructures(structures, query, boneId, { sectionId, meshStructures }),
    [structures, query, boneId, sectionId, meshStructures],
  );

  return (
    <div className="flex flex-col gap-2">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Szukaj: PL / łacina / EN…"
        className="min-h-touch rounded-md border border-border bg-surface px-3 text-sm text-text"
      />
      <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
        {results.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onChange(s.id)}
              className={
                'flex w-full flex-col items-start rounded-sm px-2 py-1 text-left text-sm ' +
                (s.id === value ? 'bg-accent-soft text-accent' : 'hover:bg-surface-muted')
              }
            >
              <span className="font-medium">{s.names.pl}</span>
              <span className="text-xs text-text-muted">
                {s.names.la}
                {s.id === boneId ? ' · kość' : s.partOf === boneId && boneId ? ' · ta kość' : ''}
              </span>
            </button>
          </li>
        ))}
        {!results.length && <li className="px-2 text-sm text-text-muted">Brak wyników.</li>}
      </ul>
    </div>
  );
}
