/**
 * Formaty plików użytkownika (zob. CLAUDE.md → „Dane użytkownika”): każdy ma `format` i `schemaVersion`.
 * Zmiana formatu = nowa wersja z migracją w `parse*`, nigdy cichy break.
 *
 * - `szpilki.backup` — pełna kopia zapasowa urządzenia: historia egzaminów, logi odpowiedzi, postęp szpilek,
 *   nazwy własne. Przywrócenie zastępuje dane na urządzeniu (zamiast konta i synchronizacji).
 * - `szpilki.namepack` — paczka nazw własnych do udostępnienia (np. grupie z uczelni). Import scala z istniejącymi.
 */
import { z } from 'zod';
import { answerLang } from './content/schemas';
import { MAX_NAME_LENGTH, type NameOverride } from './names';
import type { ExamRecord, PinProgress, ReviewLog } from './progress';

export const BACKUP_FORMAT = 'szpilki.backup';
export const BACKUP_SCHEMA_VERSION = 1;
export const NAMEPACK_FORMAT = 'szpilki.namepack';
export const NAMEPACK_SCHEMA_VERSION = 1;

export interface BackupData {
  exams: ExamRecord[];
  reviews: ReviewLog[];
  progress: PinProgress[];
  overrides: NameOverride[];
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: number;
  appVersion: string;
  data: BackupData;
}

export interface NamePackEntry {
  structureId: string;
  lang: NameOverride['lang'];
  value: string;
}

export interface NamePackFile {
  format: typeof NAMEPACK_FORMAT;
  schemaVersion: number;
  exportedAt: number;
  appVersion: string;
  entries: NamePackEntry[];
}

export type ParseError = 'invalid' | 'newer';
export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: ParseError };

// Rekordy sprawdzamy po polach kluczowych (reszta przechodzi bez zmian) — wystarcza, żeby baza się nie rozsypała,
// a nie blokuje kopii z przyszłych, zgodnych wstecz pól.
const grade = z.enum(['known', 'unknown']);
const examRecord = z.looseObject({
  id: z.string().min(1),
  sectionIds: z.array(z.string()),
  finishedAt: z.number(),
  scorePct: z.number(),
  passed: z.boolean(),
  exam: z.looseObject({ id: z.string(), pinIds: z.array(z.string()), phase: z.literal('finished') }),
});
const reviewLog = z.looseObject({
  id: z.string().min(1),
  pinId: z.string().min(1),
  structureId: z.string(),
  result: grade,
  mode: z.enum(['exam', 'drill']),
  at: z.number(),
});
const pinProgress = z.looseObject({
  pinId: z.string().min(1),
  box: z.number().int().min(0).max(4),
  seen: z.number(),
  known: z.number(),
  unknown: z.number(),
  lastSeenAt: z.number(),
  lastResult: grade,
});
const nameValue = z.string().trim().min(1).max(MAX_NAME_LENGTH);
const nameOverride = z.object({
  structureId: z.string().min(1),
  lang: answerLang,
  value: nameValue,
  updatedAt: z.number(),
});

const header = (format: string) =>
  z.object({ format: z.literal(format), schemaVersion: z.number().int().min(1) }).loose();

const backupV1 = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.literal(1),
  exportedAt: z.number(),
  appVersion: z.string(),
  data: z.object({
    exams: z.array(examRecord),
    reviews: z.array(reviewLog),
    progress: z.array(pinProgress),
    overrides: z.array(nameOverride),
  }),
});

const namePackV1 = z.object({
  format: z.literal(NAMEPACK_FORMAT),
  schemaVersion: z.literal(1),
  exportedAt: z.number(),
  appVersion: z.string(),
  entries: z.array(z.object({ structureId: z.string().min(1), lang: answerLang, value: z.string() })),
});

/** Wspólne: zły format → invalid, wersja z przyszłości → newer (trzeba zaktualizować aplikację). */
function checkHeader(json: unknown, format: string, current: number): ParseError | null {
  const h = header(format).safeParse(json);
  if (!h.success) return 'invalid';
  return h.data.schemaVersion > current ? 'newer' : null;
}

export function createBackup(data: BackupData, meta: { now: number; appVersion: string }): BackupFile {
  return {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: meta.now,
    appVersion: meta.appVersion,
    data,
  };
}

export function parseBackup(json: unknown): ParseResult<BackupFile> {
  const err = checkHeader(json, BACKUP_FORMAT, BACKUP_SCHEMA_VERSION);
  if (err) return { ok: false, error: err };
  const parsed = backupV1.safeParse(json);
  if (!parsed.success) return { ok: false, error: 'invalid' };
  return { ok: true, value: parsed.data as unknown as BackupFile };
}

/** Krótkie podsumowanie kopii do okna potwierdzenia. */
export function summarizeBackup(b: BackupFile): {
  exams: number;
  pins: number;
  names: number;
  exportedAt: number;
} {
  return {
    exams: b.data.exams.length,
    pins: b.data.progress.length,
    names: b.data.overrides.length,
    exportedAt: b.exportedAt,
  };
}

export function createNamePack(
  overrides: readonly NameOverride[],
  meta: { now: number; appVersion: string },
): NamePackFile {
  return {
    format: NAMEPACK_FORMAT,
    schemaVersion: NAMEPACK_SCHEMA_VERSION,
    exportedAt: meta.now,
    appVersion: meta.appVersion,
    entries: [...overrides]
      .sort((a, b) => a.structureId.localeCompare(b.structureId) || a.lang.localeCompare(b.lang))
      .map(({ structureId, lang, value }) => ({ structureId, lang, value })),
  };
}

/**
 * Paczka nazw → nadpisania do zapisu. Pomija struktury nieznane tej wersji treści oraz puste / za długie nazwy.
 * Przy powtórzeniach (ta sama struktura + język) wygrywa ostatni wpis.
 */
export function parseNamePack(
  json: unknown,
  isKnownStructure: (id: string) => boolean,
  now: number,
): ParseResult<NameOverride[]> {
  const err = checkHeader(json, NAMEPACK_FORMAT, NAMEPACK_SCHEMA_VERSION);
  if (err) return { ok: false, error: err };
  const parsed = namePackV1.safeParse(json);
  if (!parsed.success) return { ok: false, error: 'invalid' };
  const byKey = new Map<string, NameOverride>();
  for (const e of parsed.data.entries) {
    const value = nameValue.safeParse(e.value);
    if (!value.success || !isKnownStructure(e.structureId)) continue;
    byKey.set(`${e.structureId}:${e.lang}`, {
      structureId: e.structureId,
      lang: e.lang,
      value: value.data,
      updatedAt: now,
    });
  }
  return { ok: true, value: [...byKey.values()] };
}
