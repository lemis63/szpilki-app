import { useT } from '@/i18n/useT';
import { Card, Page } from '@/ui/Page';

export function SourcesPage() {
  const { t } = useT();

  return (
    <Page title={t('sources.title')} back="/settings" backLabel={t('settings.title')}>
      {/* Lista źródeł generowana z content/sources.json — M1.5. */}
      <Card>
        <p className="text-text-muted">{t('sources.intro')}</p>
      </Card>
    </Page>
  );
}
