import { TEMPEST_MESSAGES } from '../i18n/tempestMessages';

import { buildApiError, TempestApiError } from './errors';

/** What a finished upload answered, whichever transport carried it. */
export interface UploadAnswer {
  status: number;
  text: string;
  header: (name: string) => string | null;
}

export const UPLOAD_REDIRECT_REFUSED = 'REDIRECT_REFUSED';

const HEADERS_THAT_KEEP_FOLLOWING: ReadonlySet<string> = new Set([
  'authorization',
  'x-request-id',
  'content-type',
  'x-csrf-token',
]);

/**
 * Redirect mode when the caller picked none: `"error"` when a fixed header
 * that would leak rides along and no progress was asked for.
 *
 * @param headers - Caller headers.
 * @param wantsProgress - Whether `onProgress` was given.
 * @returns The mode.
 */
export function defaultRedirect(headers: Record<string, string>, wantsProgress: boolean): 'follow' | 'error' {
  if (wantsProgress) return 'follow';
  return Object.keys(headers).some((name) => !HEADERS_THAT_KEEP_FOLLOWING.has(name.toLowerCase())) ? 'error' : 'follow';
}

/**
 * The abort error the upload helpers reject with (Hermes has no
 * `DOMException`).
 *
 * @returns An `Error` named `AbortError`.
 */
export function abortError(): Error {
  return Object.assign(new Error('Aborted'), { name: 'AbortError' });
}

/**
 * A `TempestApiError` whose `detail` is a pt-BR SDK sentence.
 *
 * @param init - Status, code, request id, body.
 * @param key - `TEMPEST_MESSAGES` key.
 * @param params - Placeholder values.
 * @returns The error.
 */
export function sdkApiError(
  init: { status: number; code?: string; requestId?: string; body?: unknown },
  key: keyof (typeof TEMPEST_MESSAGES)['pt-BR'],
  params: Record<string, string | number> = {}
): TempestApiError {
  const detail = TEMPEST_MESSAGES['pt-BR'][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
  return new TempestApiError({ ...init, detail });
}

/**
 * The network failure every upload transport rejects with.
 *
 * @param requestId - Sent request id.
 * @returns The error.
 */
export function uploadNetworkError(requestId: string): TempestApiError {
  return new TempestApiError({ status: 0, detail: 'Falha de rede no upload.', requestId: requestId || undefined });
}

/**
 * Parses an error body as JSON, else returns the text.
 *
 * @param raw - Body text.
 * @returns The parsed body.
 */
function parseErrorBody(raw: string): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/**
 * Turns an answer into the result or the `TempestApiError` the contract
 * promises (shared by both transports).
 *
 * @param answer - Status, text, header reader.
 * @param parser - JSON parser.
 * @param requestId - Sent request id.
 * @returns Parsed JSON, raw text, or `undefined` for an empty answer.
 */
export function settleUpload<T>(answer: UploadAnswer, parser: (raw: string) => unknown, requestId: string): T {
  if (answer.status < 200 || answer.status >= 300) {
    throw new TempestApiError(buildApiError(answer.status, parseErrorBody(answer.text), { get: answer.header }, requestId));
  }
  if (answer.status === 204 || !answer.text) return undefined as T;
  if ((answer.header('content-type') ?? '').includes('application/json')) return parser(answer.text) as T;
  return answer.text as unknown as T;
}

/**
 * Origin of an absolute URL, or `null`.
 *
 * @param url - URL.
 * @returns The origin.
 */
export function absoluteOrigin(url: string): string | null {
  try {
    return new URL(url, (globalThis as { location?: { href?: string } }).location?.href).origin;
  } catch {
    return null;
  }
}
