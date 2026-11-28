import type { AnswerLang, Side, Structure } from '@/core/content/schemas';
import { resolveName } from '@/core/names';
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
  return (
    <div className="flex flex-col gap-1" aria-live="polite">
      {langs.map((lang, i) => {
        const name = resolveName(structure, lang);
        return (
          <p
            key={lang}
            lang={name.lang}
            className={i === 0 ? 'text-xl font-semibold' : 'text-base text-text-muted'}
            title={name.fallback ? t('viewer.fallbackEn') : undefined}
          >
            {name.text}
            {name.fallback && ' *'}
          </p>
        );
      })}
      {side && (
        <p className="text-xs text-text-muted">{t(side === 'L' ? 'viewer.side.L' : 'viewer.side.R')}</p>
      )}
    </div>
  );
}
