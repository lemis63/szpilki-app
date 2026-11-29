import { Flag } from 'lucide-react';
import { useT } from '@/i18n/useT';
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
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="-m-2 inline-flex min-h-touch shrink-0 items-center gap-1.5 p-2 text-xs text-text-muted hover:text-text"
    >
      <Flag size={14} strokeWidth={1.75} aria-hidden />
      {t('feedback.report')}
    </a>
  );
}
