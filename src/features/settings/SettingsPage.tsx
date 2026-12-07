import { ArrowUpRight, ChevronRight, Download, Share, Upload } from 'lucide-react';
import { useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router';
import {
  createBackup,
  createNamePack,
  parseBackup,
  parseNamePack,
  summarizeBackup,
  type BackupFile,
  type ParseError,
} from '@/core/backup';
import { PLANS } from '@/core/entitlements';
import { getStructure } from '@/content/bundle';
import { buildFeedbackUrl } from '@/features/feedback/feedbackUrl';
import { useNames } from '@/features/names/useNames';
import { setSimulatedPlan, useEntitlements } from '@/hooks/useEntitlements';
import { analyticsConfigured, setAnalyticsEnabled, track, useAnalyticsEnabled } from '@/lib/analytics';
import { fileDate, readJsonFile, saveJsonFile } from '@/lib/files';
import { UI_LANGS } from '@/i18n/translate';
import { useT } from '@/i18n/useT';
import { setTheme, THEMES, useTheme } from '@/styles/theme';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { Card, CardLabel, Page } from '@/ui/Page';
import { Segmented } from '@/ui/Segmented';

type Notice = { kind: 'ok' | 'error'; text: string } | null;

export function SettingsPage() {
  const { t, lang, setLang } = useT();
  const theme = useTheme();
  const names = useNames();
  const { plan } = useEntitlements();
  const analyticsOn = useAnalyticsEnabled();
  const [notice, setNotice] = useState<Notice>(null);
  const [pendingRestore, setPendingRestore] = useState<BackupFile | null>(null);
  const [busy, setBusy] = useState(false);
  const backupInput = useRef<HTMLInputElement>(null);
  const packInput = useRef<HTMLInputElement>(null);
  const feedback = buildFeedbackUrl(import.meta.env.VITE_FEEDBACK_URL, {
    appVersion: __APP_VERSION__,
    uiLang: lang,
  });
  const dateFmt = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' });
  const parseErrorText = (e: ParseError, invalid: Parameters<typeof t>[0]) =>
    t(e === 'newer' ? 'data.newerVersion' : invalid);

  const failed = () => setNotice({ kind: 'error', text: t('data.failed') });

  async function exportBackup() {
    setNotice(null);
    try {
      const { backupRepo } = await import('@/storage');
      const now = Date.now();
      const file = createBackup(await backupRepo.exportData(), { now, appVersion: __APP_VERSION__ });
      const method = await saveJsonFile(`szpilki-kopia-${fileDate(now)}.json`, file);
      if (method) {
        track('backup_exported', {});
        setNotice({ kind: 'ok', text: t('data.backup.exported') });
      }
    } catch {
      failed();
    }
  }

  async function pickBackup(file: File | undefined) {
    setNotice(null);
    if (!file) return;
    try {
      const parsed = parseBackup(await readJsonFile(file));
      if (parsed.ok) setPendingRestore(parsed.value);
      else setNotice({ kind: 'error', text: parseErrorText(parsed.error, 'data.backup.invalid') });
    } catch {
      setNotice({ kind: 'error', text: t('data.backup.invalid') });
    }
  }

  async function confirmRestore() {
    if (!pendingRestore) return;
    setBusy(true);
    try {
      const { backupRepo } = await import('@/storage');
      await backupRepo.restoreData(pendingRestore.data);
      await names.reload();
      track('backup_restored', {});
      setNotice({ kind: 'ok', text: t('data.backup.restored') });
    } catch {
      failed();
    } finally {
      setBusy(false);
      setPendingRestore(null);
    }
  }

  async function sharePack() {
    setNotice(null);
    try {
      const { namesRepo } = await import('@/storage');
      const overrides = await namesRepo.listOverrides();
      if (!overrides.length) {
        setNotice({ kind: 'error', text: t('data.pack.empty') });
        return;
      }
      const now = Date.now();
      const pack = createNamePack(overrides, { now, appVersion: __APP_VERSION__ });
      const method = await saveJsonFile(`szpilki-nazwy-${fileDate(now)}.json`, pack, { preferShare: true });
      if (method) track('pack_shared', { entryCount: pack.entries.length, method });
    } catch {
      failed();
    }
  }

  async function importPack(file: File | undefined) {
    setNotice(null);
    if (!file) return;
    try {
      const parsed = parseNamePack(await readJsonFile(file), (id) => !!getStructure(id), Date.now());
      if (!parsed.ok) {
        setNotice({ kind: 'error', text: parseErrorText(parsed.error, 'data.pack.invalid') });
        return;
      }
      const { namesRepo } = await import('@/storage');
      for (const o of parsed.value) await namesRepo.setOverride(o);
      await names.reload();
      track('pack_imported', { entryCount: parsed.value.length });
      setNotice({ kind: 'ok', text: t('data.pack.imported', { count: parsed.value.length }) });
    } catch {
      setNotice({ kind: 'error', text: t('data.pack.invalid') });
    }
  }

  const summary = pendingRestore ? summarizeBackup(pendingRestore) : null;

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
            names.overrideCount
              ? t('settings.customNames', { count: names.overrideCount })
              : t('settings.customNamesNone')
          }
        />
        <Row
          onClick={() => void sharePack()}
          icon={<Share size={18} strokeWidth={1.75} aria-hidden />}
          title={t('data.pack.share')}
          subtitle={t('data.pack.shareHint')}
        />
        <Row
          onClick={() => packInput.current?.click()}
          icon={<Upload size={18} strokeWidth={1.75} aria-hidden />}
          title={t('data.pack.import')}
          subtitle={t('data.pack.importHint')}
        />
      </Card>

      <Card className="flex flex-col gap-1">
        <CardLabel>{t('settings.group.data')}</CardLabel>
        <Row
          onClick={() => void exportBackup()}
          icon={<Download size={18} strokeWidth={1.75} aria-hidden />}
          title={t('data.backup.export')}
          subtitle={t('data.backup.exportHint')}
        />
        <Row
          onClick={() => backupInput.current?.click()}
          icon={<Upload size={18} strokeWidth={1.75} aria-hidden />}
          title={t('data.backup.restore')}
          subtitle={t('data.backup.restoreHint')}
        />
        <Row to="/privacy" title={t('settings.privacy')} />
      </Card>

      {notice && (
        <p
          role="status"
          className={'px-1 text-sm ' + (notice.kind === 'ok' ? 'text-success' : 'text-danger')}
        >
          {notice.text}
        </p>
      )}

      {analyticsConfigured && (
        <Card className="flex flex-col gap-2">
          <Segmented
            legend={t('settings.analytics')}
            name="analytics"
            value={analyticsOn ? 'on' : 'off'}
            onChange={(v) => setAnalyticsEnabled(v === 'on')}
            options={[
              { value: 'on', label: t('settings.analytics.on') },
              { value: 'off', label: t('settings.analytics.off') },
            ]}
          />
          <p className="text-xs text-text-subtle">{t('settings.analyticsHint')}</p>
        </Card>
      )}

      <Card className="flex flex-col py-1">
        <Row to="/sources" title={t('settings.sources')} />
        {feedback && <Row href={feedback} title={t('feedback.report')} />}
      </Card>

      {import.meta.env.DEV && (
        <Card className="flex flex-col gap-2 border-dashed">
          <Segmented
            legend={t('settings.dev.plan')}
            name="devPlan"
            value={plan}
            onChange={setSimulatedPlan}
            options={PLANS.map((p) => ({
              value: p,
              label: t(p === 'pro' ? 'settings.dev.planPro' : 'settings.dev.planFree'),
            }))}
          />
        </Card>
      )}

      <p className="pt-4 text-center text-xs text-text-subtle">
        {t('settings.version', { version: __APP_VERSION__ })}
      </p>

      <FileInput inputRef={packInput} onFile={(f) => void importPack(f)} />
      <FileInput inputRef={backupInput} onFile={(f) => void pickBackup(f)} />

      <Dialog
        open={pendingRestore !== null}
        onClose={() => !busy && setPendingRestore(null)}
        title={t('data.backup.confirmTitle')}
      >
        {summary && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-text-muted">
              {t('data.backup.confirmFrom', { date: dateFmt.format(summary.exportedAt) })}
            </p>
            <ul className="flex flex-col gap-1 text-sm">
              <li>{t('data.backup.exams', { count: summary.exams })}</li>
              <li>{t('data.backup.pins', { count: summary.pins })}</li>
              <li>{t('data.backup.names', { count: summary.names })}</li>
            </ul>
            <p className="text-sm text-danger">{t('data.backup.confirmWarning')}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" disabled={busy} onClick={() => setPendingRestore(null)}>
                {t('names.cancel')}
              </Button>
              <Button disabled={busy} onClick={() => void confirmRestore()}>
                {t('data.backup.confirm')}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </Page>
  );
}

/** Ukryte pole wyboru pliku JSON (otwierane przez wiersz karty). Wartość czyszczona, żeby ten sam plik działał 2×. */
function FileInput({
  inputRef,
  onFile,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onFile: (file: File | undefined) => void;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="application/json,.json"
      className="hidden"
      onChange={(e) => {
        onFile(e.target.files?.[0]);
        e.target.value = '';
      }}
    />
  );
}

/** Wiersz w karcie Ustawień: link wewnętrzny (strzałka), zewnętrzny (strzałka na ukos) albo akcja (ikona). */
function Row({
  to,
  href,
  onClick,
  icon,
  title,
  subtitle,
}: {
  to?: string;
  href?: string;
  onClick?: () => void;
  icon?: ReactNode;
  title: string;
  subtitle?: string;
}) {
  const body: ReactNode = (
    <>
      <span className="flex min-w-0 flex-col text-left">
        <span className="font-semibold">{title}</span>
        {subtitle && <span className="text-xs text-text-subtle">{subtitle}</span>}
      </span>
      <span className="shrink-0 text-text-subtle">
        {icon ??
          (href ? (
            <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden />
          ) : (
            <ChevronRight size={18} strokeWidth={1.75} aria-hidden />
          ))}
      </span>
    </>
  );
  const cls =
    'flex min-h-touch w-full items-center justify-between gap-3 border-b border-border py-3 last:border-0';
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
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
