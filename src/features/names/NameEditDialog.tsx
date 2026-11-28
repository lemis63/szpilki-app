import { useState } from 'react';
import type { AnswerLang, Structure } from '@/core/content/schemas';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { useNames } from './useNames';

const LANGS: readonly AnswerLang[] = ['pl', 'la', 'en'];

/** Szybka edycja nazwy struktury pod uczelnię (PL / LA / EN). Zmiana od razu widoczna w całej aplikacji. */
export function NameEditDialog({ structure, onClose }: { structure: Structure | null; onClose: () => void }) {
  const { t } = useT();
  return (
    <Dialog open={structure !== null} onClose={onClose} title={t('names.dialog.title')}>
      {structure && <NameEditForm key={structure.id} structure={structure} onClose={onClose} />}
    </Dialog>
  );
}

function NameEditForm({ structure, onClose }: { structure: Structure; onClose: () => void }) {
  const { t } = useT();
  const { resolve, resolveDefault, setName } = useNames();
  const [values, setValues] = useState<Record<AnswerLang, string>>(() => {
    const init = {} as Record<AnswerLang, string>;
    for (const lang of LANGS) {
      const r = resolve(structure, lang);
      init[lang] = r.fallback && r.source !== 'override' ? '' : r.text;
    }
    return init;
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = async () => {
    setBusy(true);
    setFailed(false);
    try {
      for (const lang of LANGS) await setName(structure, lang, values[lang]);
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <p className="text-sm text-text-muted">{t('names.dialog.hint')}</p>
      {LANGS.map((lang) => {
        const def = resolveDefault(structure, lang);
        const defaultText = def.fallback ? '' : def.text;
        const changed = values[lang].trim() !== defaultText;
        return (
          <label key={lang} className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-text-muted">{t(`answerLang.${lang}`)}</span>
            <input
              type="text"
              value={values[lang]}
              placeholder={def.text}
              onChange={(e) => setValues((v) => ({ ...v, [lang]: e.target.value }))}
              lang={lang}
              autoComplete="off"
              className="min-h-touch rounded-md border border-border bg-surface px-3 text-base text-text"
            />
            {changed && (
              <span className="flex items-center justify-between gap-2 text-xs text-text-muted">
                <span>{t('names.dialog.default', { name: def.text })}</span>
                <button
                  type="button"
                  className="text-accent"
                  onClick={() => setValues((v) => ({ ...v, [lang]: defaultText }))}
                >
                  {t('names.dialog.restore')}
                </button>
              </span>
            )}
          </label>
        );
      })}
      {failed && <p className="text-sm text-danger">{t('names.dialog.saveFailed')}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t('names.dialog.cancel')}
        </Button>
        <Button type="submit" disabled={busy}>
          {t('names.dialog.save')}
        </Button>
      </div>
    </form>
  );
}
