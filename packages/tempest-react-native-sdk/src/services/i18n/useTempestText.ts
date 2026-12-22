import { useMemo } from 'react';

import type { InterpolationValues } from './createI18n';
import { useOptionalI18n } from './i18nContext';
import {
  DEFAULT_TEMPEST_LOCALE,
  formatMessage,
  type MessageTable,
  type TempestLocale,
  tableLocaleOf,
} from './tempestLocale';

export type { TempestLocale };

/** The `<base>` of every `<base>_one` key of a table, for {@link TempestText.plural}. */
export type PluralBase<K extends string> = K extends `${infer B}_one` ? B : never;

/** Resolver for one component table, from {@link useTempestText}. */
export interface TempestText<K extends string> {
  /** The resolved language: the `locale` prop, else the provider's, else `'pt-BR'`. */
  locale: TempestLocale;
  /** One sentence, with `{placeholders}` filled from `params`. */
  t: (key: K, params?: InterpolationValues) => string;
  /** A counted sentence: `<base>_one` for 1, `<base>_other` otherwise, with `{count}` filled. */
  plural: (base: PluralBase<K>, count: number, params?: InterpolationValues) => string;
}

/**
 * The language a component renders in: its explicit `locale` prop, else the
 * active `I18nProvider` locale, else {@link DEFAULT_TEMPEST_LOCALE}. The full
 * tag is returned (not just `'pt-BR' | 'en'`) so date and number formatting
 * can hand it to `Intl`.
 *
 * Internal: for the components that format with `Intl` or keep their own
 * table; the ones with catalog sentences use {@link useTempestText}.
 *
 * @param localeProp - The component's `locale` prop.
 * @returns The language to render.
 */
export function useTempestLocale(localeProp?: TempestLocale): TempestLocale {
  const i18n = useOptionalI18n();
  return localeProp ?? i18n?.locale ?? DEFAULT_TEMPEST_LOCALE;
}

/**
 * A component's built-in sentences, resolved in this order:
 *
 * 1. The explicit `locale` prop: the SDK's own table in that language (`en`
 *    and `en-*` read English, any other tag pt-BR). The app's catalog is
 *    skipped, since the prop asked for the SDK's text in that language and a
 *    catalog in the provider's language would answer in the wrong one.
 * 2. The active `I18nProvider`: the app's catalog under the same
 *    `tempest.<component>.<name>` key wins; on a miss the table answers in
 *    English for an `en` locale and in pt-BR otherwise. `I18nProvider` does
 *    not merge `TEMPEST_MESSAGES`, so the table is always the fallback.
 * 3. No provider: pt-BR.
 *
 * A label prop of the component (`closeLabel`, `retryLabel`, …) wins over all
 * three; the component applies it with `??` before calling `t`.
 *
 * Internal. Ports the web SDK `useTempestText`, plus the `locale` prop the web
 * SDK resolves in `useTempestStrings`. The miss is detected through `t`'s
 * `default`, never by comparing the result with the key, so a placeholder
 * catalog that maps a key to itself still counts as a hit.
 *
 * @param table - The component's table. Module-level, so the result stays memoized.
 * @param localeProp - The component's `locale` prop.
 * @returns A resolver, stable while the provider, the table and the prop are.
 */
export function useTempestText<K extends string>(
  table: MessageTable<K>,
  localeProp?: TempestLocale
): TempestText<K> {
  const i18n = useOptionalI18n();
  return useMemo<TempestText<K>>(() => {
    const locale: TempestLocale = localeProp ?? i18n?.locale ?? DEFAULT_TEMPEST_LOCALE;
    const builtin: Readonly<Record<string, string>> = table[tableLocaleOf(locale)];
    const catalog = localeProp === undefined ? i18n : null;
    return {
      locale,
      t: (key, params) => {
        const fallback = builtin[key] ?? key;
        return catalog ? catalog.t(key, params, { default: fallback }) : formatMessage(fallback, params);
      },
      plural: (base, count, params) => {
        const fallback = builtin[`${base}_${count === 1 ? 'one' : 'other'}`] ?? base;
        return catalog
          ? catalog.plural(base, count, params, { default: fallback })
          : formatMessage(fallback, { count, ...params });
      },
    };
  }, [i18n, table, localeProp]);
}
