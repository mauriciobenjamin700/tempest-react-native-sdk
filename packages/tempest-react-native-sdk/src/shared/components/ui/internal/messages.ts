import { type MessageTable, tableLocaleOf } from '../../../../services/i18n/tempestLocale';

export {
  DEFAULT_TEMPEST_LOCALE as DEFAULT_LOCALE,
  formatMessage,
  isEnglishLocale,
  type MessageTable,
} from '../../../../services/i18n/tempestLocale';

/**
 * Picks the table of a locale: English for `en`/`en-*`, PT-BR otherwise. For
 * components with short-key tables that do not read the app's catalog yet;
 * pass the result of `useTempestLocale(locale)` so the `I18nProvider` locale
 * still decides the language. Components with `tempest.*` keys use
 * `useTempestText` instead, which also reads the catalog.
 *
 * @param table - Table with the PT-BR and English strings.
 * @param locale - BCP 47 tag; `undefined` means PT-BR.
 * @returns The strings of the resolved language.
 */
export function pickMessages<K extends string>(
  table: MessageTable<K>,
  locale: string | undefined
): Readonly<Record<K, string>> {
  return table[tableLocaleOf(locale ?? 'pt-BR')];
}
