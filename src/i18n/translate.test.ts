import { describe, expect, it } from 'vitest';
import { en } from './en';
import { pl, type Messages } from './pl';
import { detectUiLang, translate } from './translate';

describe('translate', () => {
  it('zwraca prosty tekst w wybranym języku', () => {
    expect(translate('pl', 'nav.home')).toBe('Start');
    expect(translate('en', 'nav.home')).toBe('Home');
  });

  it('podstawia parametry', () => {
    expect(translate('pl', 'settings.version', { version: '0.1.0' })).toBe('Wersja 0.1.0');
  });

  it('obsługuje trzy formy liczby mnogiej w PL', () => {
    expect(translate('pl', 'home.pinCount', { count: 1 })).toBe('1 szpilka');
    expect(translate('pl', 'home.pinCount', { count: 3 })).toBe('3 szpilki');
    expect(translate('pl', 'home.pinCount', { count: 5 })).toBe('5 szpilek');
    expect(translate('pl', 'home.pinCount', { count: 22 })).toBe('22 szpilki');
    expect(translate('pl', 'home.pinCount', { count: 112 })).toBe('112 szpilek');
  });

  it('obsługuje liczbę mnogą w EN', () => {
    expect(translate('en', 'home.pinCount', { count: 1 })).toBe('1 pin');
    expect(translate('en', 'home.pinCount', { count: 20 })).toBe('20 pins');
  });

  it('zostawia nieznany placeholder bez zmian', () => {
    expect(translate('pl', 'settings.version')).toBe('Wersja {version}');
  });
});

describe('słowniki', () => {
  it('PL i EN mają identyczne klucze', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(pl).sort());
  });

  it('żaden tekst nie jest pusty', () => {
    for (const dict of [pl, en] as Messages[]) {
      for (const value of Object.values(dict)) {
        const texts: string[] = typeof value === 'string' ? [value] : Object.values(value);
        for (const text of texts) expect(text.trim()).not.toBe('');
      }
    }
  });
});

describe('detectUiLang', () => {
  it('wybiera polski dla pl-*', () => {
    expect(detectUiLang(['pl-PL', 'en-US'])).toBe('pl');
    expect(detectUiLang(['en-GB', 'pl'])).toBe('pl');
  });
  it('w pozostałych przypadkach angielski', () => {
    expect(detectUiLang(['de-DE'])).toBe('en');
    expect(detectUiLang([])).toBe('en');
  });
});
