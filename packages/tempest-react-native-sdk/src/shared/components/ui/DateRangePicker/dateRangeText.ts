import { useOptionalI18n } from '../../../../services/i18n/i18nContext';
import { TEMPEST_MESSAGES, type TempestMessageKey } from '../../../../services/i18n/tempestMessages';

/** Subset of `TempestMessageKey` used by `DateRangePicker`. */
export type DateRangeTextKey = Extract<TempestMessageKey, `tempest.dateRange.${string}`>;

/** Resolved sentences and locale used by `DateRangePicker`. */
export type DateRangeText = {
  /** BCP 47 locale used for `Intl` hour formatting. */
  locale: string;
  /** Looks up one built-in `tempest.dateRange.*` sentence. */
  t: (key: DateRangeTextKey) => string;
};

function isEnglishLocale(locale: string): boolean {
  return locale.toLowerCase().startsWith('en');
}

/**
 * Resolves `tempest.dateRange.*` copy following the explicit `locale` prop
 * first, then the active `I18nProvider`, defaulting to `pt-BR`.
 */
export function useDateRangeText(localeProp: string | undefined): DateRangeText {
  const i18n = useOptionalI18n();
  const locale = localeProp ?? i18n?.locale ?? 'pt-BR';
  if (localeProp) {
    const own = TEMPEST_MESSAGES[isEnglishLocale(localeProp) ? 'en' : 'pt-BR'];
    return { locale, t: (key) => own[key] };
  }
  const fallbackCatalog = TEMPEST_MESSAGES[isEnglishLocale(locale) ? 'en' : 'pt-BR'];
  return {
    locale,
    t: (key) => (i18n ? i18n.t(key, undefined, { default: fallbackCatalog[key] }) : fallbackCatalog[key]),
  };
}
