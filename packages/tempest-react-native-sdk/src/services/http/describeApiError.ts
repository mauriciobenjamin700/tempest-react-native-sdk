import { isAbortLikeError, isApiError, syntheticDetail } from './errors';

/** Sentences `describeApiError` uses for the cases a backend never explains. */
export interface ApiErrorStrings {
  offline: string;
  validation: string;
}

/** Catalog key of the offline sentence, for `I18nProvider` catalogs. */
export const API_ERROR_OFFLINE_KEY = 'tempest.error.offline';

/** Catalog key of the validation sentence, for `I18nProvider` catalogs. */
export const API_ERROR_VALIDATION_KEY = 'tempest.error.validation';

/** Built-in pt-BR and en sentences, keyed by locale then catalog key. */
export const API_ERROR_MESSAGES: Record<'pt-BR' | 'en', Record<string, string>> = {
  'pt-BR': {
    [API_ERROR_OFFLINE_KEY]: 'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
    [API_ERROR_VALIDATION_KEY]: 'Confira os campos destacados e tente de novo.',
  },
  en: {
    [API_ERROR_OFFLINE_KEY]: "Can't reach the server. Check your connection and try again.",
    [API_ERROR_VALIDATION_KEY]: 'Check the highlighted fields and try again.',
  },
};

/** The pt-BR defaults used when no strings are passed. */
export const DEFAULT_API_ERROR_STRINGS: ApiErrorStrings = {
  offline: API_ERROR_MESSAGES['pt-BR'][API_ERROR_OFFLINE_KEY],
  validation: API_ERROR_MESSAGES['pt-BR'][API_ERROR_VALIDATION_KEY],
};

/**
 * Options of {@link describeApiError}: override sentences, map backend `codes`
 * or HTTP `statuses` to your own text, or turn off the backend `detail`.
 */
export interface DescribeApiErrorOptions extends Partial<ApiErrorStrings> {
  codes?: Readonly<Record<string, string>>;
  statuses?: Readonly<Record<number, string>>;
  useDetail?: boolean;
}

function singleFieldSentence(
  fields: Record<string, string>,
  detail: string,
  status: number
): boolean {
  if (detail === '' || detail === syntheticDetail(status)) return false;
  const messages = Object.values(fields);
  return messages.length === 1 && messages[0].trim() === detail;
}

/**
 * Turns any thrown value into a sentence a person can read. Same rules as the
 * web SDK: an abort yields `""`, `codes` then `statuses` win, status `0` is the
 * offline sentence, validation errors get the validation sentence (or the one
 * field message), a backend `detail` is used when present, else
 * `` `${fallback} (HTTP ${status})` ``.
 *
 * Divergence: a non-API error (a raw network `TypeError`) returns `fallback`;
 * the web SDK first checks `navigator.onLine`, which React Native does not
 * implement. Use `expo-network` to show an offline state proactively.
 *
 * @param error - Whatever was thrown.
 * @param fallback - Sentence for errors that carry no better text.
 * @param options - Overrides.
 * @returns The sentence.
 */
export function describeApiError(
  error: unknown,
  fallback: string,
  options?: DescribeApiErrorOptions
): string {
  if (isAbortLikeError(error)) return '';
  const offline = options?.offline ?? DEFAULT_API_ERROR_STRINGS.offline;
  if (!isApiError(error)) return fallback;
  const mapped = error.code === undefined ? undefined : options?.codes?.[error.code];
  if (mapped !== undefined) return mapped;
  const byStatus = options?.statuses?.[error.status];
  if (byStatus !== undefined) return byStatus;
  if (error.status === 0) return offline;
  const detail = error.detail.trim();
  const useDetail = options?.useDetail !== false;
  if (error.fields && Object.keys(error.fields).length > 0) {
    if (useDetail && singleFieldSentence(error.fields, detail, error.status)) return detail;
    return options?.validation ?? DEFAULT_API_ERROR_STRINGS.validation;
  }
  if (useDetail && detail !== '' && detail !== syntheticDetail(error.status)) return detail;
  return `${fallback} (HTTP ${error.status})`;
}
