import { createContext, useContext } from 'react';

import type { I18n } from './createI18n';

/** Value exposed by `I18nProvider`: the i18n helpers plus locale switching. */
export interface I18nContextValue extends I18n {
  setLocale: (locale: string) => void;
  availableLocales: string[];
}

/** Context filled by `I18nProvider`. */
export const I18nContext = createContext<I18nContextValue | null>(null);

/**
 * Reads the i18n helpers when there may be no `I18nProvider` above.
 *
 * @returns The context value, or `null` outside a provider.
 */
export function useOptionalI18n(): I18nContextValue | null {
  return useContext(I18nContext);
}
