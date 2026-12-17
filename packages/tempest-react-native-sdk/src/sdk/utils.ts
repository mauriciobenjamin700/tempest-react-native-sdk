/**
 * `tempest-react-native-sdk/utils` entry.
 */
export { formatCpf } from '../shared/utils/masks/cpf';
export { formatPhoneBR } from '../shared/utils/masks/phone';
export { onlyDigits } from '../shared/utils/masks';

export {
  createHttpClient,
  createInMemoryCsrfAdapter,
  HttpClient,
  type AuthAdapter,
  type CsrfAdapter,
  type HttpClientConfig,
  type HttpError,
  type HttpMethod,
  type RequestOptions,
  type ResponseType,
  type RetryOptions,
} from '../shared/utils/request';

export {
  type RequestOptions as HttpRequestOptions,
  type RetryOptions as HttpRetryOptions,
} from '../shared/utils/request';

export { ABSENT_TEXT, type FormatFallbackOptions } from '../services/utils/absent';
export {
  assertNever,
  isDefined,
  isNumber,
  isPlainObject,
  isString,
} from '../services/utils/guards';
export {
  camelCase,
  capitalize,
  kebabCase,
  pluralize,
  slugify,
  truncate,
} from '../services/utils/strings';
export { chunk, groupBy, range, uniqueBy } from '../services/utils/arrays';
export { clamp, formatBytes, formatCompactNumber, percentOf } from '../services/utils/numbers';
export { compareValues } from '../services/utils/compare-values';
export { debounce, memoizeOne, once, throttle } from '../services/utils/functions';
export { deepMerge, isEmpty, omit, pick, type DeepPartial } from '../services/utils/objects';
export { foldText } from '../services/utils/fold-text';
export {
  formatCents,
  formatCPF,
  formatCurrency,
  formatDate,
  formatDateForInput,
  formatDateTime,
  formatDateTimeForInput,
  formatPercent,
  formatPhone,
  formatTime,
  type FormatCentsOptions,
  type FormatPercentOptions,
  type FormatPhoneOptions,
} from '../services/utils/format';
export { randomId } from '../services/utils/ids';
export {
  relativeDayLabel,
  relativeTime,
  type RelativeDayLabelOptions,
  type RelativeDayLabels,
  type RelativeTimeLocale as RelativeTimeFormatLocale,
} from '../services/utils/relative-time';
export { safeAttachmentUrl, safeImageUrl, safeLinkUrl } from '../services/utils/safe-url';
export { sleep, withTimeout } from '../services/utils/promises';
export { toCsv, type CsvColumn, type CsvOptions } from '../services/utils/csv';
export {
  validateWithSchema,
  type SafeParseSchemaLike,
  type SchemaIssue,
  type SchemaLike,
  type SchemaValidation,
  type StandardSchemaLike,
} from '../services/utils/schema-like';
export {
  createJsonStorage,
  storage,
  type JsonStorage,
  type StorageCodec,
} from '../services/utils/jsonStorage';
export {
  createZip,
  type CreateZipOptions,
  type ZipEntry,
  type ZipLevel,
  type ZipProgress,
} from '../services/utils/zip/createZip';
export { setDevBuild } from '../services/utils/devMode';
export { writeXlsx } from '../services/utils/zip/writeXlsx';
