import { en } from './en';
import { pl, type MessageKey, type Messages, type PluralForms } from './pl';

/** Język interfejsu. Uwaga: to NIE są języki odpowiedzi (pl/la/en) — zob. CLAUDE.md. */
export type UiLang = 'pl' | 'en';
export const UI_LANGS: readonly UiLang[] = ['pl', 'en'];

export const dictionaries: Record<UiLang, Messages> = { pl, en };

export type TranslateParams = Record<string, string | number>;

const pluralRulesCache = new Map<UiLang, Intl.PluralRules>();
function pluralRules(lang: UiLang): Intl.PluralRules {
  let rules = pluralRulesCache.get(lang);
  if (!rules) {
    rules = new Intl.PluralRules(lang);
    pluralRulesCache.set(lang, rules);
  }
  return rules;
}

function interpolate(template: string, lang: UiLang, params?: TranslateParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    if (value === undefined) return match;
    return typeof value === 'number' ? value.toLocaleString(lang) : value;
  });
}

export function translate(lang: UiLang, key: MessageKey, params?: TranslateParams): string {
  const entry: string | PluralForms = dictionaries[lang][key];
  if (typeof entry === 'string') return interpolate(entry, lang, params);

  const count = params?.['count'];
  const form = typeof count === 'number' ? pluralRules(lang).select(count) : 'other';
  return interpolate(entry[form] ?? entry.other, lang, params);
}

/** Domyślny język UI: z przeglądarki, polski dla „pl-*”, w pozostałych przypadkach angielski. */
export function detectUiLang(languages: readonly string[] = navigator.languages): UiLang {
  return languages.some((l) => l.toLowerCase().startsWith('pl')) ? 'pl' : 'en';
}

export function isUiLang(value: unknown): value is UiLang {
  return value === 'pl' || value === 'en';
}
