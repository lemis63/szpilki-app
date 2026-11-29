/**
 * Ustawienia → Edytuj nazwy struktur: wyszukiwarka (PL / LA / EN, bez polskich znaków) i edycja nazw
 * pod uczelnię. Jedyne miejsce edycji nazw — ekrany kości (Atlas, Egzamin) tylko je pokazują.
 */
import { Pencil, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AnswerLang, Structure } from '@/core/content/schemas';
import { matchesSearch } from '@/core/names';
import { structures } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { Page } from '@/ui/Page';
import { useNames } from './useNames';

const LANGS: readonly AnswerLang[] = ['pl', 'la', 'en'];
/** Bez frazy: nazwy zmienione + tyle pierwszych struktur. */
const PREVIEW = 30;
const active = structures.filter((s) => !s.deprecated);

export function NamesPage() {
  const { t, lang } = useT();
  const { resolve } = useNames();
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const isCustom = (s: Structure) => LANGS.some((l) => resolve(s, l).source === 'override');

  const { list, matched } = useMemo(() => {
    const hits = active.filter((s) =>
      matchesSearch(
        [...LANGS.map((l) => resolve(s, l).text), s.names.pl, s.names.la, s.names.en ?? ''],
        query,
      ),
    );
    // Zmienione najpierw — łatwo do nich wrócić.
    const sorted = [...hits.filter(isCustom), ...hits.filter((s) => !isCustom(s))];
    return {
      list: query.trim() ? sorted : sorted.slice(0, Math.max(PREVIEW, sorted.filter(isCustom).length)),
      matched: hits.length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isCustom zależy tylko od resolve
  }, [query, resolve]);

  const nameLang: AnswerLang = lang === 'pl' ? 'pl' : 'en';

  return (
    <Page title={t('names.page.title')} back="/settings" backLabel={t('settings.title')}>
      <label className="surface-card flex min-h-touch items-center gap-2 rounded-md px-3">
        <Search size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-text-subtle" />
        <span className="sr-only">{t('names.page.search')}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('names.page.search')}
          autoComplete="off"
          className="min-h-touch w-full bg-transparent text-base text-text placeholder:text-text-subtle focus:outline-none"
        />
      </label>

      {matched === 0 ? (
        <p className="text-sm text-text-muted">{t('names.page.noResults')}</p>
      ) : (
        !query.trim() &&
        matched > list.length && (
          <p className="text-xs text-text-subtle">
            {t('names.page.preview', { shown: list.length, total: matched })}
          </p>
        )
      )}

      <ul className="flex flex-col gap-3">
        {list.map((s) => (
          <li key={s.id}>
            {openId === s.id ? (
              <NameForm structure={s} onClose={() => setOpenId(null)} />
            ) : (
              <button
                type="button"
                onClick={() => setOpenId(s.id)}
                className="surface-card flex w-full items-center justify-between gap-3 rounded-lg p-4 text-left"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold">{resolve(s, nameLang).text}</span>
                    {isCustom(s) && (
                      <span className="shrink-0 rounded-sm bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
                        {t('names.changed')}
                      </span>
                    )}
                  </span>
                  <span lang="la" className="truncate text-sm text-text-muted italic">
                    {resolve(s, 'la').text}
                  </span>
                </span>
                <Pencil
                  size={16}
                  strokeWidth={1.75}
                  aria-label={t('names.edit')}
                  className="shrink-0 text-text-subtle"
                />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Page>
  );
}

function NameForm({ structure, onClose }: { structure: Structure; onClose: () => void }) {
  const { t, lang } = useT();
  const { resolve, resolveDefault, setName } = useNames();
  const [values, setValues] = useState<Record<AnswerLang, string>>(() => {
    const init = {} as Record<AnswerLang, string>;
    for (const l of LANGS) {
      const r = resolve(structure, l);
      init[l] = r.fallback && r.source !== 'override' ? '' : r.text;
    }
    return init;
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const custom = LANGS.some((l) => resolve(structure, l).source === 'override');

  const save = async (next: Record<AnswerLang, string>) => {
    setBusy(true);
    setFailed(false);
    try {
      for (const l of LANGS) await setName(structure, l, next[l]); // puste / równe domyślnej = usuń własną
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="surface-card flex flex-col gap-4 rounded-lg p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save(values);
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-semibold">
            {resolve(structure, lang === 'pl' ? 'pl' : 'en').text}
          </span>
          <span className="truncate text-xs text-text-subtle">
            <span lang="la" className="italic">
              {resolveDefault(structure, 'la').text}
            </span>{' '}
            · ID: {structure.id}
          </span>
        </div>
        <span className="shrink-0 rounded-sm bg-surface-muted px-2 py-0.5 text-xs font-semibold">
          {t('names.editing')}
        </span>
      </div>

      {LANGS.map((l) => {
        const def = resolveDefault(structure, l);
        return (
          <label key={l} className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-wider text-text-subtle uppercase">
              {t(`names.lang.${l}`)}
            </span>
            <input
              type="text"
              value={values[l]}
              placeholder={def.text}
              onChange={(e) => setValues((v) => ({ ...v, [l]: e.target.value }))}
              lang={l}
              autoComplete="off"
              className={
                'min-h-touch rounded-md border border-border bg-surface px-3 text-base text-text ' +
                (l === 'la' ? 'italic' : '')
              }
            />
          </label>
        );
      })}

      {failed && <p className="text-sm text-danger">{t('names.saveFailed')}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button type="submit" disabled={busy}>
          {t('names.save')}
        </Button>
        {custom ? (
          <Button variant="ghost" disabled={busy} onClick={() => void save({ pl: '', la: '', en: '' })}>
            {t('names.restore')}
          </Button>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            {t('names.cancel')}
          </Button>
        )}
      </div>
    </form>
  );
}
