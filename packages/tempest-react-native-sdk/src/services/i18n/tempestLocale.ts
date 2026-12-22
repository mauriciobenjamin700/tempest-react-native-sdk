/**
 * Language of an SDK component: `'pt-BR'`, `'en'` or any other BCP 47 tag.
 *
 * The SDK ships its built-in sentences in pt-BR and English: `en` and `en-*`
 * read English, every other tag reads pt-BR (an app in a third language
 * translates the `tempest.*` keys in its `I18nProvider` catalog). Components
 * that format dates or numbers (`Money`, `Scheduler`, `DatePicker`) hand the
 * full tag to `Intl`, so `'en-GB'` or `'es'` are meaningful there.
 *
 * Divergence: the web SDK `TempestLocale` is the closed `'pt-BR' | 'en'`; this
 * one is a superset (`string & {}` keeps the two literals in autocomplete), so
 * code written against the web type compiles here, and the components that
 * already took any BCP 47 tag keep accepting it.
 */
export type TempestLocale = 'pt-BR' | 'en' | (string & {});

/** The two languages the SDK ships built-in sentences for. */
export type TempestTableLocale = 'pt-BR' | 'en';

/**
 * Default language of every SDK component when neither a `locale` prop nor an
 * `I18nProvider` says otherwise, the same as the web SDK.
 */
export const DEFAULT_TEMPEST_LOCALE: TempestTableLocale = 'pt-BR';

/**
 * A component's built-in sentences: one record of keys per shipped language.
 * Tables of the shared catalog use the full `tempest.<component>.<name>` key.
 */
export type MessageTable<K extends string> = {
  'pt-BR': Readonly<Record<K, string>>;
  en: Readonly<Record<K, string>>;
};

/**
 * Whether a BCP 47 tag selects the English table (`en`, `en-US`, `en_GB`).
 *
 * @param locale - Any BCP 47 tag, or `undefined`.
 * @returns `true` for English tags.
 */
export function isEnglishLocale(locale: string | undefined): boolean {
  return locale !== undefined && /^en(?:[-_]|$)/i.test(locale);
}

/**
 * The shipped table a locale reads: English for `en`/`en-*`, pt-BR otherwise
 * (including the legacy `'pt'` of `RelativeTime`).
 *
 * @param locale - Any BCP 47 tag.
 * @returns `'en'` or `'pt-BR'`.
 */
export function tableLocaleOf(locale: string): TempestTableLocale {
  return isEnglishLocale(locale) ? 'en' : 'pt-BR';
}

/**
 * Replaces `{name}` placeholders with values, the way `createI18n` does.
 *
 * @param template - Message with `{name}` placeholders.
 * @param values - Values by placeholder name.
 * @returns The interpolated message; unknown placeholders stay as they are.
 */
export function formatMessage(
  template: string,
  values: Readonly<Record<string, string | number>> | undefined
): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match
  );
}
