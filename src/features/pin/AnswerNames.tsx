import type { ReactNode } from 'react';
import type { AnswerLang, Side, Structure } from '@/core/content/schemas';
import { useNames } from '@/features/names/useNames';
import { useT } from '@/i18n/useT';

/**
 * Nazwy struktury (Atlas i odpowiedź na szpilce): pierwszy język duży, drugi pod spodem (łacina kursywą),
 * kolejne i strona ciała jako małe etykiety. Zawsze przez useNames (z nazwami własnymi).
 */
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
  const [first, second, ...rest] = langs;
  const name = (lang: AnswerLang) => {
    const r = resolve(structure, lang);
    return { ...r, label: r.fallback ? `${r.text} *` : r.text };
  };
  const main = first ? name(first) : null;
  const sub = second ? name(second) : null;
  const custom = langs.some((l) => resolve(structure, l).source === 'override');

  return (
    <div className="flex min-w-0 flex-col gap-2" aria-live="polite">
      <div className="flex min-w-0 flex-col">
        {main && (
          <p lang={main.lang} className="text-xl leading-tight font-bold">
            {main.label}
          </p>
        )}
        {sub && (
          <p
            lang={sub.lang}
            className={'text-base text-text-muted ' + (second === 'la' ? 'italic' : '')}
            title={sub.fallback ? t('viewer.fallbackEn') : undefined}
          >
            {sub.label}
          </p>
        )}
      </div>
      {(rest.length > 0 || side || custom) && (
        <div className="flex flex-wrap gap-1.5">
          {rest.map((lang) => {
            const r = name(lang);
            return (
              <Chip key={lang}>
                <span className="text-text-subtle">{t(`answerLang.${lang}`)}</span> ·{' '}
                <span lang={r.lang}>{r.label}</span>
              </Chip>
            );
          })}
          {side && <Chip>{t(side === 'L' ? 'viewer.side.L' : 'viewer.side.R')}</Chip>}
          {custom && <Chip>{t('names.custom')}</Chip>}
        </div>
      )}
    </div>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-surface-muted px-2 py-0.5 text-xs font-medium text-text">
      {children}
    </span>
  );
}
