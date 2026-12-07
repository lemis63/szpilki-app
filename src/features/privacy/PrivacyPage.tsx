/**
 * Polityka prywatności (szablon do przeglądu przed wydaniem w App Store). Statyczna treść z i18n.
 * Tekst można zaznaczać i kopiować (`selectable`) — reszta UI ma zaznaczanie wyłączone.
 */
import type { MessageKey } from '@/i18n/pl';
import { useT } from '@/i18n/useT';
import { Card, Page } from '@/ui/Page';

const SECTIONS: { title: MessageKey; text: MessageKey }[] = [
  { title: 'privacy.local.title', text: 'privacy.local.text' },
  { title: 'privacy.noAccount.title', text: 'privacy.noAccount.text' },
  { title: 'privacy.analytics.title', text: 'privacy.analytics.text' },
  { title: 'privacy.backup.title', text: 'privacy.backup.text' },
  { title: 'privacy.feedback.title', text: 'privacy.feedback.text' },
  { title: 'privacy.delete.title', text: 'privacy.delete.text' },
  { title: 'privacy.changes.title', text: 'privacy.changes.text' },
];

/** Data ostatniej zmiany treści polityki — aktualizuj przy każdej zmianie tekstu. */
const UPDATED_AT = Date.UTC(2026, 11, 7);

export function PrivacyPage() {
  const { t, lang } = useT();
  return (
    <Page title={t('privacy.title')} back="/settings" backLabel={t('nav.settings')}>
      <p className="selectable text-sm text-text-muted">{t('privacy.intro')}</p>
      {SECTIONS.map(({ title, text }) => (
        <Card key={title} className="selectable flex flex-col gap-2">
          <h2 className="font-semibold">{t(title)}</h2>
          <p className="text-sm leading-relaxed text-text-muted">{t(text)}</p>
        </Card>
      ))}
      <p className="pt-2 text-center text-xs text-text-subtle">
        {t('privacy.updated', {
          date: new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(UPDATED_AT),
        })}
      </p>
    </Page>
  );
}
