import { Link } from 'react-router';
import { useT } from '@/i18n/useT';
import { buttonClass } from '@/ui/buttonClass';
import { Page } from '@/ui/Page';

export function NotFoundPage() {
  const { t } = useT();
  return (
    <Page title={t('notFound.title')}>
      <Link to="/" className={buttonClass('secondary', 'self-start')}>
        {t('notFound.back')}
      </Link>
    </Page>
  );
}
