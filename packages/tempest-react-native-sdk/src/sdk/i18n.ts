/**
 * `tempest-react-native-sdk/i18n` entry.
 */
export {
  createI18n,
  type Catalog,
  type CreateI18nOptions,
  type I18n,
  type InterpolationValues,
  type Messages,
  type TranslateOptions,
} from '../services/i18n/createI18n';
export {
  I18nProvider,
  useI18n,
  useTranslate,
  type I18nProviderProps,
} from '../services/i18n/I18nProvider';
export { resolveDeviceLocale } from '../services/i18n/deviceLocale';
export { useOptionalI18n, type I18nContextValue } from '../services/i18n/i18nContext';
export { TEMPEST_MESSAGES, type TempestMessageKey } from '../services/i18n/tempestMessages';
export {
  DEFAULT_TEMPEST_LOCALE,
  type TempestLocale,
  type TempestTableLocale,
} from '../services/i18n/tempestLocale';
export { MissingProviderError } from '../shared/utils/missingProviderError';
