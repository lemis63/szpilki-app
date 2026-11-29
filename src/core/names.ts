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

/** Nazwa własna użytkownika dla jednego języka (zapisywana lokalnie, eksportowana jako paczka — M9). */
export interface NameOverride {
  structureId: string;
  lang: AnswerLang;
  value: string;
  updatedAt: number;
}

export const MAX_NAME_LENGTH = 200;

/** Porządkuje wpisaną nazwę: przycina, zwija wielokrotne spacje, ogranicza długość. */
export function normalizeNameInput(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
}

/**
 * Co zrobić z wpisaną nazwą: `null` = usuń nadpisanie (puste pole albo to samo co nazwa domyślna
 * bez nadpisania — paczka/kanoniczna), w przeciwnym razie znormalizowany tekst do zapisania.
 */
export function overrideToStore(
  structure: Structure,
  lang: AnswerLang,
  raw: string,
  pack?: NameLayer,
): string | null {
  const value = normalizeNameInput(raw);
  if (!value) return null;
  const base = resolveName(structure, lang, pack ? { pack } : {});
  return !base.fallback && base.text === value ? null : value;
}

/** Warstwa nadpisań z listy zapisanych nazw własnych. */
export function buildOverrideLayer(overrides: readonly NameOverride[]): NameLayer {
  const map = new Map<string, Partial<StructureNames>>();
  for (const o of overrides) map.set(o.structureId, { ...map.get(o.structureId), [o.lang]: o.value });
  return map;
}

/** Tekst do wyszukiwania: małe litery, bez znaków diakrytycznych (ł → l). */
export function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ł/g, 'l');
}

/** Czy któraś z nazw (PL / LA / EN, własne i domyślne) zawiera wszystkie słowa zapytania. */
export function matchesSearch(texts: readonly string[], query: string): boolean {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = normalizeSearch(texts.join(' '));
  return words.every((w) => hay.includes(w));
}
