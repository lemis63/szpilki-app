import { useT } from '@/i18n/useT';
import { buttonClass } from '@/ui/buttonClass';
import { buildFeedbackUrl } from './feedbackUrl';

/** „Zgłoś błąd” → zewnętrzny formularz z pinId/structureId. Bez VITE_FEEDBACK_URL przycisk się nie pokazuje. */
export function ReportButton({ pinId, structureId }: { pinId?: string; structureId?: string }) {
  const { t, lang } = useT();
  const href = buildFeedbackUrl(import.meta.env.VITE_FEEDBACK_URL, {
    pinId,
    structureId,
    appVersion: __APP_VERSION__,
    uiLang: lang,
  });
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass('ghost', 'text-sm')}>
      {t('feedback.report')}
    </a>
  );
}
