import { useMemo } from 'react';

import type { MessageTable } from '../../../../services/i18n/tempestLocale';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

/**
 * Locale of the built-in labels of the media and capture components.
 *
 * @deprecated Their `locale` props take any `TempestLocale` now and read the
 * `I18nProvider` catalog; this alias stays for code that named the type.
 */
export type MediaLocale = 'pt-BR' | 'en';

/**
 * Resolves every sentence of a media component's table by its short name
 * (the key without `prefix`): a `labels` entry wins, then the app catalog,
 * then the built-in table (see `useTempestText`).
 *
 * @param table - The component's table, every key starting with `prefix`.
 * @param prefix - The common key prefix, e.g. `'tempest.audioPlayer.'`.
 * @param locale - The component's raw `locale` prop.
 * @param labels - The component's `labels` overrides.
 * @returns The labels by short name, and the resolved locale.
 */
export function useMediaLabels<L extends Record<string, string>>(
  table: MessageTable<string>,
  prefix: string,
  locale: TempestLocale | undefined,
  labels?: Partial<L>
): { labels: L; locale: TempestLocale } {
  const text = useTempestText(table, locale);
  return useMemo(() => {
    const resolved: Record<string, string> = {};
    for (const key of Object.keys(table.en)) {
      const name = key.slice(prefix.length);
      resolved[name] = labels?.[name] ?? text.t(key);
    }
    return { labels: resolved as L, locale: text.locale };
  }, [table, prefix, text, labels]);
}
