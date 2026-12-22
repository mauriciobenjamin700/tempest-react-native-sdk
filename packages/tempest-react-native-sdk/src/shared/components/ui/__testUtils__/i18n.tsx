import type { ReactElement, ReactNode } from 'react';

import type { Catalog } from '../../../../services/i18n/createI18n';
import { I18nProvider } from '../../../../services/i18n/I18nProvider';

/**
 * Wraps a tree in an `I18nProvider` that does not persist the locale, for the
 * component i18n tests. With the default empty catalog the component must
 * fall back to its own built-in table in the provider's language.
 *
 * @param locale - The provider's locale.
 * @param ui - The tree to render.
 * @param messages - The app catalog; empty by default (no `tempest.*` keys).
 * @returns The wrapped tree.
 */
export function withLocale(locale: string, ui: ReactNode, messages: Catalog = {}): ReactElement {
  return (
    <I18nProvider locale={locale} messages={messages} storageKey={null}>
      {ui}
    </I18nProvider>
  );
}
