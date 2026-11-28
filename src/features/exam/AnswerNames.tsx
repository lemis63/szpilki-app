import type { AnswerLang, Side, Structure } from '@/core/content/schemas';
import { useNames } from '@/features/names/useNames';
import { useT } from '@/i18n/useT';

/** Odpowiedź na szpilce: nazwy w wybranych językach (pierwszy — największy) + strona ciała. */
export function AnswerNames({
  structure,
  langs,
  side,
}: {
  structure: Structure;
  langs: readonly AnswerLang[];
  side?: Side | undefined;
}) {
  const { t } = useT();
  const { resolve } = useNames();
  return (
    <div className="flex flex-col gap-1" aria-live="polite">
      {langs.map((lang, i) => {
        const name = resolve(structure, lang);
        return (
          <p
            key={lang}
            lang={name.lang}
            className={i === 0 ? 'text-xl font-semibold' : 'text-base text-text-muted'}
            title={name.fallback ? t('viewer.fallbackEn') : undefined}
          >
            {name.text}
            {name.fallback && ' *'}
            {name.source === 'override' && (
              <span className="ml-2 rounded-full bg-accent-soft px-2 align-middle text-xs font-medium text-accent">
                {t('names.custom')}
              </span>
            )}
          </p>
        );
      })}
      {side && (
        <p className="text-xs text-text-muted">{t(side === 'L' ? 'viewer.side.L' : 'viewer.side.R')}</p>
      )}
    </div>
  );
}
