import { useContext } from 'react';
import { I18nContext, type I18nValue } from './context';

export function useT(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useT() musi być użyte wewnątrz <I18nProvider>.');
  return value;
}
