/**
 * Rozwiązywanie nazwy struktury do wyświetlenia (zob. CLAUDE.md, zasada 4):
 *   override użytkownika → aktywna paczka uczelniana → nazwa kanoniczna.
 * Brak EN → fallback na LA (oznaczony `fallback: true`).
 * UI nigdy nie czyta `structure.names` bezpośrednio.
 */
import type { AnswerLang, Structure, StructureNames } from './content/schemas';

/** Warstwa nadpisań: structureId → nazwy w poszczególnych językach. */
export type NameLayer = ReadonlyMap<string, Partial<StructureNames>>;

export interface NameLayers {
  /** Nadpisania użytkownika (najwyższy priorytet). */
  overrides?: NameLayer;
  /** Aktywna paczka uczelniana. */
  pack?: NameLayer;
}

export interface ResolvedName {
  text: string;
  /** Język, z którego faktycznie pochodzi tekst (≠ żądany przy fallbacku). */
  lang: AnswerLang;
  source: 'override' | 'pack' | 'canonical';
  fallback: boolean;
}

function pick(
  structure: Structure,
  lang: AnswerLang,
  layers: NameLayers,
): Omit<ResolvedName, 'fallback'> | null {
  const fromOverride = layers.overrides?.get(structure.id)?.[lang];
  if (fromOverride) return { text: fromOverride, lang, source: 'override' };
  const fromPack = layers.pack?.get(structure.id)?.[lang];
  if (fromPack) return { text: fromPack, lang, source: 'pack' };
  const canonical = structure.names[lang];
  if (canonical) return { text: canonical, lang, source: 'canonical' };
  return null;
}

export function resolveName(structure: Structure, lang: AnswerLang, layers: NameLayers = {}): ResolvedName {
  const direct = pick(structure, lang, layers);
  if (direct) return { ...direct, fallback: false };
  // Jedyny brakujący język może być EN (pl i la są wymagane w schemacie) — fallback na łacinę.
  const latin = pick(structure, 'la', layers)!;
  return { ...latin, fallback: true };
}
