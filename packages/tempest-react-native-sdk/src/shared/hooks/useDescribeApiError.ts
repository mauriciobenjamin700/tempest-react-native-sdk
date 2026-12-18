import { useCallback } from 'react';

import {
  API_ERROR_MESSAGES,
  API_ERROR_OFFLINE_KEY,
  API_ERROR_VALIDATION_KEY,
  describeApiError,
  type DescribeApiErrorOptions,
} from '../../services/http/describeApiError';
import { useOptionalI18n } from '../../services/i18n/i18nContext';

function builtInTable(locale: string | undefined): Record<string, string> {
  return locale?.toLowerCase().startsWith('en') ? API_ERROR_MESSAGES.en : API_ERROR_MESSAGES['pt-BR'];
}

/**
 * `describeApiError` with the offline and validation sentences translated by
 * the nearest `I18nProvider` (keys `tempest.error.offline` /
 * `tempest.error.validation`), falling back to the built-in pt-BR or en
 * sentence for the active locale. Works without a provider (pt-BR).
 *
 * @returns A stable `(error, fallback, options?) => string` function.
 */
export function useDescribeApiError(): (
  error: unknown,
  fallback: string,
  options?: DescribeApiErrorOptions
) => string {
  const i18n = useOptionalI18n();
  return useCallback(
    (error: unknown, fallback: string, options?: DescribeApiErrorOptions) => {
      const table = builtInTable(i18n?.locale);
      const text = (key: string): string =>
        i18n ? i18n.t(key, undefined, { default: table[key] }) : table[key];
      return describeApiError(error, fallback, {
        offline: text(API_ERROR_OFFLINE_KEY),
        validation: text(API_ERROR_VALIDATION_KEY),
        ...options,
      });
    },
    [i18n]
  );
}
