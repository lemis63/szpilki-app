import { useT } from '@/i18n/useT';
import { Page } from '@/ui/Page';

export function ViewerPage() {
  const { t } = useT();

  return (
    <Page title={t('viewer.title')}>
      {/* Miejsce na Canvas R3F (M1.4). Tło viewportu z tokenu --color-viewport-bg. */}
      <div className="flex aspect-square items-center justify-center rounded-lg bg-viewport-bg p-6 text-center text-viewport-text md:aspect-video">
        <p className="max-w-xs text-sm">{t('viewer.placeholder')}</p>
      </div>
    </Page>
  );
}
