import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nContext, type I18nValue } from './context';
import { detectUiLang, isUiLang, translate, type UiLang } from './translate';

const STORAGE_KEY = 'szpilki.uiLang';

function initialLang(): UiLang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isUiLang(saved)) return saved;
  } catch {
    // localStorage niedostępny (np. tryb prywatny) — używamy języka przeglądarki.
  }
  return detectUiLang();
}

export function I18nProvider({ children, lang: forcedLang }: { children: ReactNode; lang?: UiLang }) {
  const [lang, setLangState] = useState<UiLang>(() => forcedLang ?? initialLang());

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: UiLang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // brak trwałości języka nie jest krytyczny
    }
  }, []);

  const value = useMemo<I18nValue>(
    () => ({ lang, setLang, t: (key, params) => translate(lang, key, params) }),
    [lang, setLang],
  );

  return <I18nContext value={value}>{children}</I18nContext>;
}
