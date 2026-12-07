import { useContext } from 'react';
import { resolveName } from '@/core/names';
import { NamesContext, type NamesValue } from './context';

/** Bez providera (np. w izolowanych testach komponentów) — same nazwy domyślne, zapis niemożliwy. */
const fallback: NamesValue = {
  resolve: (s, lang) => resolveName(s, lang),
  resolveDefault: (s, lang) => resolveName(s, lang),
  setName: () => Promise.reject(new Error('Brak NamesProvider')),
  overrideCount: 0,
  reload: () => Promise.resolve(),
};

export function useNames(): NamesValue {
  return useContext(NamesContext) ?? fallback;
}
