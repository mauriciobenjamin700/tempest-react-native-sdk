import { buildApiError, isApiError, isRetriableStatus, TempestApiError } from '../errors';
import { abortError, sdkApiError } from '../uploadAnswer';

/** Something a run can cancel: the open XHR or a fetch controller. */
export interface InFlightRequest {
  abort(): void;
}

/** One tus request. */
export interface TusRequest {
  method: 'POST' | 'HEAD' | 'PATCH' | 'DELETE';
  url: string;
  headers: Record<string, string>;
  body?: Blob;
  withCredentials: boolean;
  onProgress?: (loaded: number) => void;
  register: (request: InFlightRequest) => void;
  holdRedirects: boolean;
}

/** A tus answer. */
export interface RawResponse {
  status: number;
  text: string;
  header(name: string): string | null;
}

export const UPLOAD_REDIRECT_REFUSED = 'REDIRECT_REFUSED';
export const UPLOAD_OFFSET_STALLED = 'UPLOAD_OFFSET_STALLED';

const networkError = (): TempestApiError =>
  new TempestApiError({ status: 0, detail: 'Falha de rede no upload resumível.' });

/**
 * `fetch` with `redirect: "manual"`; refuses any redirect (on Android/iOS the
 * native stack follows it anyway, so `redirected` is checked too).
 *
 * @param init - The request.
 * @returns The answer.
 */
async function sendWithoutRedirects(init: TusRequest): Promise<RawResponse> {
  const controller = new AbortController();
  init.register(controller);
  let response: Response;
  try {
    response = await fetch(init.url, {
      method: init.method,
      headers: init.headers,
      body: init.body,
      credentials: init.withCredentials ? 'include' : 'same-origin',
      redirect: 'manual',
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) throw abortError();
    throw networkError();
  }
  if (
    response.type === 'opaqueredirect' ||
    response.redirected === true ||
    (response.status >= 300 && response.status < 400 && response.status !== 304)
  ) {
    throw sdkApiError({ status: response.status, code: UPLOAD_REDIRECT_REFUSED }, 'tempest.error.resumableRedirectRefused');
  }
  const text = init.method === 'HEAD' ? '' : await response.text();
  return { status: response.status, text, header: (name) => response.headers.get(name) };
}

/**
 * `XMLHttpRequest` transport, with upload progress.
 *
 * @param init - The request.
 * @returns The answer.
 */
function sendOverXhr(init: TusRequest): Promise<RawResponse> {
  return new Promise<RawResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(init.method, init.url);
    xhr.withCredentials = init.withCredentials;
    for (const [name, value] of Object.entries(init.headers)) xhr.setRequestHeader(name, value);
    const report = init.onProgress;
    if (report) xhr.upload.onprogress = (event) => report(event.loaded);
    xhr.onload = () =>
      resolve({ status: xhr.status, text: xhr.responseText, header: (name) => xhr.getResponseHeader(name) });
    xhr.onerror = () => reject(networkError());
    xhr.onabort = () => reject(abortError());
    init.register(xhr);
    xhr.send(init.body ?? null);
  });
}

/**
 * Sends a tus request over the transport its headers allow.
 *
 * @param init - The request.
 * @returns The answer.
 */
export function sendTusRequest(init: TusRequest): Promise<RawResponse> {
  return init.holdRedirects ? sendWithoutRedirects(init) : sendOverXhr(init);
}

/**
 * `Upload-Offset` of an answer.
 *
 * @param response - The answer.
 * @returns The offset, or `null` when absent or invalid.
 */
export function parseOffset(response: RawResponse): number | null {
  const raw = response.header('Upload-Offset');
  if (raw === null) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

const RESYNCABLE_STATUSES: ReadonlySet<number> = new Set([409, 412]);

/**
 * Whether a failed chunk is worth another attempt.
 *
 * @param error - The failure.
 * @returns Whether to retry.
 */
export function isRetriableChunkFailure(error: unknown): boolean {
  if (!isApiError(error)) return true;
  if (error.code === UPLOAD_REDIRECT_REFUSED) return false;
  if (error.code === UPLOAD_OFFSET_STALLED) return true;
  if (RESYNCABLE_STATUSES.has(error.status)) return true;
  return isRetriableStatus(error.status);
}

type ResumableKey =
  | 'tempest.error.uploadOffsetMissing'
  | 'tempest.error.uploadCreationRefused'
  | 'tempest.error.uploadLocationMissing'
  | 'tempest.error.uploadOffsetConflict'
  | 'tempest.error.uploadChunkRefused';

/**
 * The error of a refused tus answer: the server envelope when it has a
 * detail, else the SDK sentence for `key`.
 *
 * @param response - The answer.
 * @param key - SDK sentence key.
 * @returns The error.
 */
export function tusFailure(response: RawResponse, key: ResumableKey): TempestApiError {
  let body: unknown = null;
  if (response.text) {
    try {
      body = JSON.parse(response.text);
    } catch {
      body = response.text;
    }
  }
  const envelope = buildApiError(response.status, body, { get: response.header });
  const hasDetail = typeof body === 'object' && body !== null && ('detail' in body || 'message' in body);
  return hasDetail ? new TempestApiError(envelope) : sdkApiError(envelope, key);
}

/**
 * Resolves a tus `Location` against the creation endpoint.
 *
 * @param value - The `Location` header.
 * @param endpoint - Creation endpoint.
 * @returns The absolute URL, or `value` when it does not resolve.
 */
export function resolveUploadUrl(value: string, endpoint: string): string {
  try {
    const base = new URL(endpoint, (globalThis as { location?: { href?: string } }).location?.href).href;
    return new URL(value, base).href;
  } catch {
    return value;
  }
}

/**
 * `Upload-Metadata` value: `key base64(utf8(value))`, comma-separated.
 *
 * @param metadata - Plain map.
 * @returns The header value, or `null`.
 */
export function encodeMetadata(metadata: Record<string, string> | undefined): string | null {
  if (!metadata) return null;
  const encoder = new TextEncoder();
  const parts = Object.entries(metadata).map(([name, value]) => {
    const binary = Array.from(encoder.encode(value), (byte) => String.fromCharCode(byte)).join('');
    return `${name} ${btoa(binary)}`;
  });
  return parts.length > 0 ? parts.join(',') : null;
}

const FNV_OFFSET_BASIS_32 = 0x811c9dc5;
const FNV_PRIME_32 = 0x01000193;
const SECOND_SEED = ~FNV_OFFSET_BASIS_32 >>> 0;

/**
 * 32-bit FNV-1a. Ported from tempest-react-sdk's `fingerprintOwner`.
 *
 * @param text - Input.
 * @param seed - Offset basis.
 * @returns The hash.
 */
function fnv1a(text: string, seed: number): number {
  let hash = seed;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, FNV_PRIME_32);
  }
  return hash >>> 0;
}

/**
 * One-way owner stamp (`"p:<hex>"` / `"t:<hex>"`), same output as the web SDK.
 *
 * @param source - `p` (principal) or `t` (token).
 * @param value - The principal or token.
 * @returns The stamp, or `null` for nobody.
 */
export function ownerFingerprint(source: 'p' | 't', value: unknown): string | null {
  const text = typeof value === 'string' ? value : typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
  if (!text) return null;
  const first = fnv1a(text, FNV_OFFSET_BASIS_32).toString(16).padStart(8, '0');
  const second = fnv1a(text, SECOND_SEED).toString(16).padStart(8, '0');
  return `${source}:${first}${second}`;
}
