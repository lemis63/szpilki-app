import { ArrowUpRight } from 'lucide-react';
import { sources } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { Card, Page } from '@/ui/Page';

/** Źródła i atrybucja — z content/sources.json (wymóg licencji CC BY / CC BY-SA). */
export function SourcesPage() {
  const { t, lang } = useT();

  return (
    <Page title={t('sources.title')} back="/settings" backLabel={t('settings.title')}>
      <p className="text-sm text-text-muted">{t('sources.intro')}</p>
      {sources.map((s) => (
        <Card key={s.id} className="flex flex-col gap-2">
          <h2 className="font-semibold">{s.title}</h2>
          {s.author && <p className="text-sm text-text-muted">{s.author}</p>}
          <p className="text-sm">
            {t('sources.license')}{' '}
            {s.licenseUrl ? (
              <a href={s.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">
                {s.license}
              </a>
            ) : (
              s.license
            )}
            {s.modified && ` · ${t('sources.modified')}`}
          </p>
          {s.note && <p className="text-xs text-text-subtle">{s.note[lang]}</p>}
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-touch items-center gap-1.5 text-sm text-text-muted hover:text-text"
          >
            {t('sources.open')}
            <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden />
          </a>
        </Card>
      ))}
    </Page>
  );
}
