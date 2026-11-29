import { ArrowUpRight, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { buildFeedbackUrl } from '@/features/feedback/feedbackUrl';
import { useNames } from '@/features/names/useNames';
import { UI_LANGS } from '@/i18n/translate';
import { useT } from '@/i18n/useT';
import { setTheme, THEMES, useTheme } from '@/styles/theme';
import { Card, CardLabel, Page } from '@/ui/Page';
import { Segmented } from '@/ui/Segmented';

export function SettingsPage() {
  const { t, lang, setLang } = useT();
  const theme = useTheme();
  const { overrideCount } = useNames();
  const feedback = buildFeedbackUrl(import.meta.env.VITE_FEEDBACK_URL, {
    appVersion: __APP_VERSION__,
    uiLang: lang,
  });

  return (
    <Page title={t('settings.title')} back="/profile" backLabel={t('nav.profile')}>
      <Card className="flex flex-col gap-4">
        <CardLabel>{t('settings.group.look')}</CardLabel>
        <Segmented
          legend={t('settings.uiLang')}
          name="uiLang"
          value={lang}
          onChange={setLang}
          options={UI_LANGS.map((code) => ({ value: code, label: t(code === 'pl' ? 'lang.pl' : 'lang.en') }))}
        />
        <Segmented
          legend={t('settings.theme')}
          name="theme"
          value={theme}
          onChange={setTheme}
          options={THEMES.map((th) => ({
            value: th,
            label: t(th === 'oled' ? 'settings.theme.oled' : 'settings.theme.light'),
          }))}
        />
      </Card>

      <Card className="flex flex-col gap-1">
        <CardLabel>{t('settings.group.names')}</CardLabel>
        <Row
          to="/settings/names"
          title={t('settings.editNames')}
          subtitle={
            overrideCount
              ? t('settings.customNames', { count: overrideCount })
              : t('settings.customNamesNone')
          }
        />
      </Card>

      <Card className="flex flex-col py-1">
        <Row to="/sources" title={t('settings.sources')} />
        {feedback && <Row href={feedback} title={t('feedback.report')} />}
      </Card>

      <p className="pt-4 text-center text-xs text-text-subtle">
        {t('settings.version', { version: __APP_VERSION__ })}
      </p>
    </Page>
  );
}

/** Wiersz-link w karcie Ustawień: wewnętrzny (strzałka w prawo) albo zewnętrzny (strzałka na ukos). */
function Row({
  to,
  href,
  title,
  subtitle,
}: {
  to?: string;
  href?: string;
  title: string;
  subtitle?: string;
}) {
  const body: ReactNode = (
    <>
      <span className="flex min-w-0 flex-col">
        <span className="font-semibold">{title}</span>
        {subtitle && <span className="text-xs text-text-subtle">{subtitle}</span>}
      </span>
      {href ? (
        <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-text-subtle" />
      ) : (
        <ChevronRight size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-text-subtle" />
      )}
    </>
  );
  const cls = 'flex min-h-touch items-center justify-between gap-3 border-b border-border py-3 last:border-0';
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {body}
    </a>
  ) : (
    <Link to={to ?? '/'} className={cls}>
      {body}
    </Link>
  );
}
