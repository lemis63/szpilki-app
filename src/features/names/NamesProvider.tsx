import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { buildOverrideLayer, overrideToStore, resolveName, type NameOverride } from '@/core/names';
import { track } from '@/lib/analytics';
import { NamesContext, type NamesValue } from './context';

/**
 * Nazwy własne użytkownika dla całej aplikacji. Wczytywane raz z bazy (warstwa zapisu ładowana leniwie),
 * po zmianie aktualizowane od razu w pamięci — każde miejsce z useNames() widzi nową nazwę natychmiast.
 */
export function NamesProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<NameOverride[]>([]);

  const reload = useCallback(async () => {
    const { namesRepo } = await import('@/storage');
    setOverrides(await namesRepo.listOverrides());
  }, []);

  useEffect(() => {
    import('@/storage')
      .then(({ namesRepo }) => namesRepo.listOverrides())
      .then(setOverrides)
      .catch(() => {}); // brak IndexedDB (np. tryb prywatny) — działamy na nazwach domyślnych
  }, []);

  const layer = useMemo(() => buildOverrideLayer(overrides), [overrides]);

  const setName = useCallback<NamesValue['setName']>(async (structure, lang, raw) => {
    const { namesRepo } = await import('@/storage');
    const value = overrideToStore(structure, lang, raw);
    const others = (list: NameOverride[]) =>
      list.filter((o) => !(o.structureId === structure.id && o.lang === lang));
    track('name_edited', { lang, action: value === null ? 'reset' : 'set' });
    if (value === null) {
      await namesRepo.deleteOverride(structure.id, lang);
      setOverrides(others);
    } else {
      const entry: NameOverride = { structureId: structure.id, lang, value, updatedAt: Date.now() };
      await namesRepo.setOverride(entry);
      setOverrides((list) => [...others(list), entry]);
    }
  }, []);

  const value = useMemo<NamesValue>(
    () => ({
      resolve: (structure, lang) => resolveName(structure, lang, { overrides: layer }),
      resolveDefault: (structure, lang) => resolveName(structure, lang),
      setName,
      overrideCount: overrides.length,
      reload,
    }),
    [layer, setName, overrides.length, reload],
  );

  return <NamesContext value={value}>{children}</NamesContext>;
}
