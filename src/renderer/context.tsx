import { createContext, useContext } from 'react';
import type { Locale } from '../core/money';
import { t, type MessageKey } from '../core/i18n';

export const LocaleContext = createContext<Locale>('en');

export function useT() {
  const locale = useContext(LocaleContext);
  return { locale, t: (key: MessageKey) => t(locale, key) };
}
