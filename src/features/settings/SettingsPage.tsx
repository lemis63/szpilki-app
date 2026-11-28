import { Link } from 'react-router';
import { UI_LANGS } from '@/i18n/translate';
import { useT } from '@/i18n/useT';
import { Card, Page } from '@/ui/Page';

export function SettingsPage() {
  const { t, lang, setLang } = useT();

  return (
    <Page title={t('settings.title')}>
      <Card>
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-medium">{t('settings.uiLang')}</legend>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-surface-muted p-1">
            {UI_LANGS.map((code) => (
              <label
                key={code}
                className={
                  'flex min-h-touch cursor-pointer items-center justify-center rounded-sm text-sm font-medium ' +
                  'has-focus-visible:outline-2 has-focus-visible:outline-focus ' +
                  (lang === code ? 'bg-surface text-text shadow-card' : 'text-text-muted')
                }
              >
                <input
                  type="radio"
                  name="uiLang"
                  value={code}
                  checked={lang === code}
                  onChange={() => setLang(code)}
                  className="sr-only"
                />
                {t(code === 'pl' ? 'lang.pl' : 'lang.en')}
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card className="flex flex-col gap-2">
        <Link to="/sources" className="flex min-h-touch items-center text-accent">
          {t('settings.sources')}
        </Link>
        <p className="text-xs text-text-muted">{t('settings.version', { version: __APP_VERSION__ })}</p>
      </Card>
    </Page>
  );
}
