/** A message catalog: one record of keys per supported language. */
export type MessageTable<K extends string> = {
  'pt-BR': Record<K, string>;
  en: Record<K, string>;
};

/** Default locale of every SDK string, the web SDK default with no `I18nProvider`. */
export const DEFAULT_LOCALE = 'pt-BR';

/**
 * Whether a BCP 47 tag selects the English catalog (`en`, `en-US`, `en_GB`).
 *
 * @param locale - Any BCP 47 tag.
 * @returns `true` for English tags.
 */
export function isEnglishLocale(locale: string | undefined): boolean {
  return locale !== undefined && /^en(?:[-_]|$)/i.test(locale);
}

/**
 * Picks the catalog of a locale: English for `en`/`en-*`, PT-BR otherwise.
 * Ports the web SDK `useTempestText` fallback, minus the `I18nProvider`
 * lookup (the native SDK has no provider yet, so callers pass `locale`).
 *
 * @param table - Catalog with the PT-BR and English strings.
 * @param locale - BCP 47 tag; `undefined` means PT-BR.
 * @returns The strings of the resolved language.
 */
export function pickMessages<K extends string>(
  table: MessageTable<K>,
  locale: string | undefined
): Record<K, string> {
  return isEnglishLocale(locale) ? table.en : table['pt-BR'];
}

/**
 * Replaces `{name}` placeholders with values, like the web SDK catalog.
 *
 * @param template - Message with `{name}` placeholders.
 * @param values - Values by placeholder name.
 * @returns The interpolated message; unknown placeholders stay as they are.
 */
export function formatMessage(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match
  );
}
