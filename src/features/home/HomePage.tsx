import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { Card, Page } from '@/ui/Page';

export function HomePage() {
  const { t } = useT();

  return (
    <Page title={t('home.section.title')}>
      <p className="text-text-muted">{t('app.tagline')}</p>

      <Card className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">{t('home.section.ulOsteo')}</h2>
          <span className="text-xs text-text-muted">{t('home.comingSoon')}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button disabled>{t('home.startExam')}</Button>
          <Button variant="secondary" disabled>
            {t('home.startDrill')}
          </Button>
        </div>
      </Card>
    </Page>
  );
}
