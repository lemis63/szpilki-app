import type { AnswerLang, Side, Structure } from '@/core/content/schemas';
import { resolveName } from '@/core/names';
import { useT } from '@/i18n/useT';

const LANGS: readonly AnswerLang[] = ['pl', 'la', 'en'];

/** Nazwy wybranej struktury w PL / LA / EN (zawsze przez resolveName). */
export function StructureNamesPanel({
  structure,
  side,
}: {
  structure: Structure | null;
  side?: Side | undefined;
}) {
  const { t } = useT();

  if (!structure) {
    return <p className="py-3 text-sm text-text-muted">{t('viewer.tapToSelect')}</p>;
  }

  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      <dl className="flex flex-col gap-1">
        {LANGS.map((lang) => {
          const name = resolveName(structure, lang);
          return (
            <div key={lang} className="flex items-baseline gap-3">
              <dt className="w-8 shrink-0 text-xs font-semibold text-text-muted">
                {t(`answerLang.${lang}`)}
              </dt>
              <dd
                className={lang === 'pl' ? 'text-lg font-semibold' : 'text-base'}
                lang={name.lang}
                title={name.fallback ? t('viewer.fallbackEn') : undefined}
              >
                {name.text}
                {name.fallback && <span className="text-text-muted"> *</span>}
              </dd>
            </div>
          );
        })}
      </dl>
      {side && (
        <p className="text-xs text-text-muted">{t(side === 'L' ? 'viewer.side.L' : 'viewer.side.R')}</p>
      )}
    </div>
  );
}
