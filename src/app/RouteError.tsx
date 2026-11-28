import { useRouteError } from 'react-router';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';

export function RouteError() {
  const { t } = useT();
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-start gap-4 px-4 py-10">
      <h1 className="text-2xl font-semibold">{t('error.title')}</h1>
      <Button onClick={() => window.location.reload()}>{t('error.reload')}</Button>
    </div>
  );
}
