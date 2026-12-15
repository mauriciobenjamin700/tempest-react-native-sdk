import { randomId } from '@/services/utils';

import { isTrustedCredentialTarget, reportSuppressedCredential } from './credentialScope';
import { csrfHeaders } from './csrf';
import { SessionSupersededError } from './errors';
import {
  absoluteOrigin,
  abortError,
  defaultRedirect,
  sdkApiError,
  settleUpload,
  UPLOAD_REDIRECT_REFUSED,
  uploadNetworkError,
  type UploadAnswer,
} from './uploadAnswer';
import type { UploadProgressEvent, UploadWithProgressOptions } from './uploadTypes';

interface Prepared {
  headers: Record<string, string>;
  requestId: string;
  superseded: () => boolean;
}

/**
 * Builds the final headers (bearer, CSRF, request id) and the session check.
 *
 * @param options - Upload options.
 * @returns Headers, request id and the supersession check.
 */
function prepare(options: UploadWithProgressOptions): Prepared {
  const { url, method = 'POST', headers = {}, getToken, sessionKey, credentialOrigin, trustedOrigins, csrf } = options;
  const token = getToken?.();
  const sentUnder = token && sessionKey ? sessionKey() : undefined;
  const superseded = (): boolean => Boolean(token && sessionKey && sessionKey() !== sentUnder);
  const requestId = options.requestId ? options.requestId() : randomId();
  const final: Record<string, string> = { ...headers };
  const scope = credentialOrigin ?? (globalThis as { location?: { origin?: string } }).location?.origin ?? url;
  if (token && !('Authorization' in final)) {
    if (isTrustedCredentialTarget(url, scope, trustedOrigins)) final.Authorization = `Bearer ${token}`;
    else reportSuppressedCredential(url, scope);
  }
  Object.assign(final, csrfHeaders({ method, url, reference: scope, csrf, trustedOrigins, headers }));
  if (requestId && !('X-Request-ID' in final)) final['X-Request-ID'] = requestId;
  return { headers: final, requestId, superseded };
}

/**
 * The `redirect: "error"` transport: `fetch` with `redirect: "manual"`; any
 * redirect (or an answer from another URL, on native) is refused.
 *
 * @param options - Upload options.
 * @param prepared - Headers and request id.
 * @returns The answer.
 */
async function sendWithoutRedirects(options: UploadWithProgressOptions, prepared: Prepared): Promise<UploadAnswer> {
  let response: Response;
  try {
    response = await fetch(options.url, {
      method: options.method ?? 'POST',
      headers: prepared.headers,
      body: options.body,
      credentials: options.withCredentials ? 'include' : 'same-origin',
      redirect: 'manual',
      signal: options.signal,
    });
  } catch {
    if (options.signal?.aborted) throw abortError();
    throw uploadNetworkError(prepared.requestId);
  }
  const redirected =
    response.type === 'opaqueredirect' ||
    response.redirected === true ||
    (response.status >= 300 && response.status < 400 && response.status !== 304);
  if (redirected) {
    throw sdkApiError(
      { status: response.status, code: UPLOAD_REDIRECT_REFUSED, requestId: prepared.requestId || undefined },
      'tempest.error.uploadRedirectRefused'
    );
  }
  return { status: response.status, text: await response.text(), header: (name) => response.headers.get(name) };
}

/**
 * Size of a body for the final progress event of the `fetch` path.
 *
 * @param body - Upload body.
 * @returns The progress event.
 */
function finalProgress(body: UploadWithProgressOptions['body']): UploadProgressEvent {
  const size = (body as { size?: unknown }).size;
  const sized = typeof size === 'number';
  return { loaded: sized ? size : 0, total: sized ? size : 0, fraction: sized ? 1 : null, lengthComputable: sized };
}

/**
 * Uploads a file (or any payload) with byte-level progress, over
 * `XMLHttpRequest` (React Native's XHR reports upload progress on Android,
 * iOS and web). Same contract as the web SDK: non-2xx rejects with a
 * `TempestApiError`; the bearer token and CSRF header only go to
 * `credentialOrigin`/`trustedOrigins`; an answer from another origin than the
 * one requested rejects with `code: "REDIRECT_REFUSED"`; an upload sent with a
 * token whose `sessionKey` changed before the answer rejects with
 * `SessionSupersededError`. Platform notes are on
 * {@link UploadWithProgressOptions}.
 *
 * @example
 * const form = new FormData();
 * form.append('file', { uri: asset.uri, name: 'foto.jpg', type: 'image/jpeg' } as unknown as Blob);
 * await uploadWithProgress({ url: `${API}/files`, body: form, getToken, onProgress: (p) => setPct(p.fraction) });
 *
 * @param options - URL, body, auth, progress and redirect options.
 * @returns The parsed JSON response, or the raw text when it is not JSON.
 */
export function uploadWithProgress<T = unknown>(options: UploadWithProgressOptions): Promise<T> {
  const { url, body, method = 'POST', withCredentials = false, onProgress, signal, parser = JSON.parse } = options;
  const redirect = options.redirect ?? defaultRedirect(options.headers ?? {}, onProgress !== undefined);
  if (signal?.aborted) return Promise.reject(abortError());
  const prepared = prepare(options);
  if (redirect === 'error') {
    return sendWithoutRedirects(options, prepared).then((answer) => {
      if (prepared.superseded()) throw new SessionSupersededError();
      onProgress?.(finalProgress(body));
      return settleUpload<T>(answer, parser, prepared.requestId);
    });
  }
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.withCredentials = withCredentials;
    for (const [key, value] of Object.entries(prepared.headers)) xhr.setRequestHeader(key, value);
    if (onProgress) {
      xhr.upload.onprogress = (event) =>
        onProgress({
          loaded: event.loaded,
          total: event.total,
          fraction: event.lengthComputable && event.total > 0 ? event.loaded / event.total : null,
          lengthComputable: event.lengthComputable,
        });
    }
    const handleAbort = (): void => xhr.abort();
    signal?.addEventListener('abort', handleAbort);
    const done = (): void => signal?.removeEventListener('abort', handleAbort);
    xhr.onload = () => {
      done();
      if (prepared.superseded()) return reject(new SessionSupersededError());
      const landed = xhr.responseURL ? absoluteOrigin(xhr.responseURL) : null;
      if (landed !== null && landed !== absoluteOrigin(url)) {
        return reject(
          sdkApiError(
            { status: xhr.status, code: UPLOAD_REDIRECT_REFUSED, requestId: prepared.requestId || undefined },
            'tempest.error.uploadCrossOrigin'
          )
        );
      }
      try {
        resolve(
          settleUpload<T>(
            { status: xhr.status, text: xhr.responseText, header: (name) => xhr.getResponseHeader(name) },
            parser,
            prepared.requestId
          )
        );
      } catch (error) {
        reject(error);
      }
    };
    xhr.onerror = () => {
      done();
      reject(uploadNetworkError(prepared.requestId));
    };
    xhr.onabort = () => {
      done();
      reject(abortError());
    };
    xhr.send(body);
  });
}
