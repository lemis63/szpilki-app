import { useT } from '@/i18n/useT';
import { Card, Page } from '@/ui/Page';

export function ProfilePage() {
  const { t } = useT();

  return (
    <Page title={t('profile.title')}>
      <Card>
        <p className="text-text-muted">{t('profile.placeholder')}</p>
      </Card>
    </Page>
  );
}
