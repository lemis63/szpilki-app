/** Interfejs zapisu nazw własnych (nadpisań) — UI zna tylko to, nie Dexie. */
import type { AnswerLang } from '@/core/content/schemas';
import type { NameOverride } from '@/core/names';

export interface NamesRepository {
  listOverrides(): Promise<NameOverride[]>;
  /** Zapisuje albo podmienia nazwę własną (klucz: struktura + język). */
  setOverride(override: NameOverride): Promise<void>;
  deleteOverride(structureId: string, lang: AnswerLang): Promise<void>;
  clearOverrides(): Promise<void>;
}
