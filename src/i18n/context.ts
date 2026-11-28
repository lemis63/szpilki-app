import { createContext } from 'react';
import type { MessageKey } from './pl';
import type { TranslateParams, UiLang } from './translate';

export interface I18nValue {
  lang: UiLang;
  setLang: (lang: UiLang) => void;
  t: (key: MessageKey, params?: TranslateParams) => string;
}

export const I18nContext = createContext<I18nValue | null>(null);
