import { useMemo } from 'react';

import { SELECT_MESSAGES } from '../../../../services/i18n/messages/select';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

/** The labels of the entries `withAllOption` and `withEmptyOption` prepend. */
export type OptionLabels = {
  /** The "no filter" entry — `tempest.select.all` (`'Todos'`). */
  all: string;
  /** The empty entry of a nullable field — `tempest.select.empty` (`'— Não definido —'`). */
  empty: string;
};

/**
 * The labels of the "all" and "empty" option entries in the active language:
 * `tempest.select.all` / `tempest.select.empty` from the `I18nProvider`
 * catalog, else the built-in table in the provider's language, else pt-BR.
 *
 * Same name and return shape as the web SDK hook, so screens port unchanged.
 * Divergence: the optional `locale` argument is a native addition, it picks
 * the SDK table in that language and skips the catalog. The object is stable
 * while the provider and the locale are.
 *
 * @param locale - Language of the labels. Default: the `I18nProvider` locale, else `'pt-BR'`.
 * @returns The two labels.
 *
 * @example
 * const labels = useOptionLabels();
 * <Select aria-label="Status" options={withAllOption(toOptions(STATUS), labels.all)} />
 */
export function useOptionLabels(locale?: TempestLocale): OptionLabels {
  const text = useTempestText(SELECT_MESSAGES, locale);
  return useMemo(
    () => ({ all: text.t('tempest.select.all'), empty: text.t('tempest.select.empty') }),
    [text]
  );
}
