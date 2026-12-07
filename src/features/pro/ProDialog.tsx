import { Lock } from 'lucide-react';
import { Link } from 'react-router';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { buttonClass } from '@/ui/buttonClass';
import { Dialog } from '@/ui/Dialog';
import { Card } from '@/ui/Page';

/** Zapowiedź wersji Pro po stuknięciu zablokowanego działu. Bez płatności — tylko informacja. */
export function ProDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  return (
    <Dialog open={open} onClose={onClose} title={t('pro.title')}>
      <div className="flex flex-col gap-4">
        <span className="flex size-12 items-center justify-center rounded-full border border-border-strong text-text">
          <Lock size={22} strokeWidth={1.75} aria-hidden />
        </span>
        <p className="text-sm text-text-muted">{t('pro.text')}</p>
        <ul className="flex flex-col gap-1.5 text-sm text-text">
          <li>{t('pro.benefit.sections')}</li>
          <li>{t('pro.benefit.exams')}</li>
          <li>{t('pro.benefit.offline')}</li>
        </ul>
        <Button onClick={onClose}>{t('pro.ok')}</Button>
      </div>
    </Dialog>
  );
}

/** Pełna strona dla zablokowanego działu (wejście bezpośrednio z adresu /exam lub /drill). */
export function LockedSection() {
  const { t } = useT();
  return (
    <main className="pt-safe mx-auto max-w-content">
      <div className="px-4 py-10">
        <Card className="flex flex-col gap-4">
          <span className="flex size-12 items-center justify-center rounded-full border border-border-strong text-text">
            <Lock size={22} strokeWidth={1.75} aria-hidden />
          </span>
          <h1 className="text-xl font-semibold">{t('pro.title')}</h1>
          <p className="text-sm text-text-muted">{t('pro.text')}</p>
          <Link to="/" className={buttonClass('secondary', 'self-start')}>
            {t('nav.home')}
          </Link>
        </Card>
      </div>
    </main>
  );
}
