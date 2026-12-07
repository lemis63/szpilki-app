import { createContext } from 'react';
import type { AnswerLang, Structure } from '@/core/content/schemas';
import type { ResolvedName } from '@/core/names';

export interface NamesValue {
  /** Nazwa do wyświetlenia: własna → paczka uczelni → domyślna (zawsze tędy, nie przez structure.names). */
  resolve(structure: Structure, lang: AnswerLang): ResolvedName;
  /** Nazwa domyślna (bez własnej) — do podpowiedzi w oknie edycji. */
  resolveDefault(structure: Structure, lang: AnswerLang): ResolvedName;
  /** Zapisuje nazwę własną (puste / równe domyślnej = usuń). Odrzuca, gdy zapis się nie uda. */
  setName(structure: Structure, lang: AnswerLang, raw: string): Promise<void>;
  /** Liczba nazw własnych (Ustawienia, M9). */
  overrideCount: number;
  /** Wczytuje nazwy własne z bazy od nowa (po imporcie paczki lub przywróceniu kopii). */
  reload(): Promise<void>;
}

export const NamesContext = createContext<NamesValue | null>(null);
