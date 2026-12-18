import { isDevBuild } from '../../utils/devMode';

import { isTrustedCredentialTarget, reportSuppressedCredential } from '../credentialScope';
import { csrfHeaders } from '../csrf';
import { generateIdempotencyKey } from '../idempotency';
import { retry } from '../retry';
import { sdkApiError } from '../uploadAnswer';
import { createLocalUploadStorage, generationReader, uploadFingerprint } from './storage';
import {
  encodeMetadata,
  isRetriableChunkFailure,
  ownerFingerprint,
  parseOffset,
  resolveUploadUrl,
  sendTusRequest,
  tusFailure,
  UPLOAD_OFFSET_STALLED,
  type InFlightRequest,
  type RawResponse,
  type TusRequest,
} from './transport';
import {
  DEFAULT_CHUNK_SIZE,
  ResumableUploadSupersededError,
  TUS_VERSION,
  type ResumableUpload,
  type ResumableUploadOptions,
  type ResumableUploadRecord,
  type ResumableUploadResult,
  type ResumableUploadState,
} from './types';

const warnedUnbound = new WeakSet<object>();

/**
 * Warns once per getter, in development, that the upload is bound to the
 * token only (no `getPrincipal`).
 *
 * @param getToken - The getter.
 */
function warnTokenBound(getToken: () => string | null | undefined): void {
  if (!isDevBuild() || warnedUnbound.has(getToken)) return;
  warnedUnbound.add(getToken);
  console.warn(
    '[tempest-react-native-sdk/http] createResumableUpload() with `getToken` and no `getPrincipal`: the upload is bound to the token, so an account switch mid-run is not detected unless abort() or clear() runs at sign-out. Pass `getPrincipal: () => currentUserId`.'
  );
}

const isAbort = (error: unknown): boolean => error instanceof Error && error.name === 'AbortError';

/**
 * Resumable upload over the tus 1.0 protocol (creation `POST`, offset `HEAD`,
 * chunk `PATCH`, termination `DELETE`), with the web SDK contract: resume
 * across app restarts from a persisted record, `Idempotency-Key` on creation,
 * per-chunk retry with offset resync on 409/412, the bearer token and CSRF
 * header scoped to `endpoint` + `trustedOrigins`, requests carrying `headers`
 * never following redirects, and records bound to `getPrincipal` (or a token
 * fingerprint) so another account never adopts them.
 *
 * Native divergences: `file` is a `Blob` (read a picked file with
 * `await (await fetch(uri)).blob()`; React Native slices it per chunk), the
 * default storage is AsyncStorage, and redirects on the `fetch` path are
 * refused when the answer arrives (OkHttp/NSURLSession follow them).
 *
 * @param options - Endpoint, file, auth, storage and callbacks.
 * @returns The upload handle.
 */
export function createResumableUpload(options: ResumableUploadOptions): ResumableUpload {
  const {
    endpoint,
    file,
    chunkSize = DEFAULT_CHUNK_SIZE,
    metadata,
    headers = {},
    getToken,
    getPrincipal,
    trustedOrigins,
    withCredentials = false,
    csrf,
    key = uploadFingerprint(endpoint, file),
    storage = createLocalUploadStorage(),
    retry: retryOptions,
    onProgress,
    onStateChange,
  } = options;
  if (getToken && !getPrincipal) warnTokenBound(getToken);

  let state: ResumableUploadState = 'idle';
  let offset = 0;
  let url: string | null = null;
  let idempotencyKey: string | null = null;
  let owner: string | null | undefined;
  let attached = false;
  let abandoned = false;
  const generationOf = generationReader(storage);
  let generation = generationOf?.() ?? 0;
  let stopping: 'pause' | 'abort' | null = null;
  let inFlight: InFlightRequest | null = null;
  let resumedFrom = 0;

  const currentOwner = (): string | null | undefined => {
    if (getPrincipal) return ownerFingerprint('p', getPrincipal());
    if (getToken) return ownerFingerprint('t', getToken());
    return undefined;
  };
  const assertCurrentOwner = (): void => {
    if (getPrincipal && ownerFingerprint('p', getPrincipal()) !== owner) throw new ResumableUploadSupersededError('principal');
    if (generationOf && generationOf() !== generation) throw new ResumableUploadSupersededError('cleared');
  };
  const ownerMoved = (): boolean => {
    if (!attached) return false;
    try {
      assertCurrentOwner();
      return false;
    } catch {
      return true;
    }
  };
  const setState = (next: ResumableUploadState): void => {
    if (state === next) return;
    state = next;
    onStateChange?.(next);
  };
  const report = (loaded: number): void =>
    onProgress?.({ loaded, total: file.size, fraction: file.size === 0 ? 1 : loaded / file.size, resumedFrom });
  const register = (request: InFlightRequest): void => {
    inFlight = request;
  };
  const holdsRedirects = (target: string): boolean =>
    Object.keys(headers).length > 0 && isTrustedCredentialTarget(target, endpoint, trustedOrigins);

  const baseHeaders = (target: string, method: string): Record<string, string> => {
    const inScope = isTrustedCredentialTarget(target, endpoint, trustedOrigins);
    const result: Record<string, string> = { ...(inScope ? headers : {}), 'Tus-Resumable': TUS_VERSION };
    const token = getToken?.();
    if (token && !('Authorization' in headers)) {
      if (inScope) result.Authorization = `Bearer ${token}`;
      else reportSuppressedCredential(target, endpoint);
    }
    return Object.assign(result, csrfHeaders({ method, url: target, reference: endpoint, csrf, trustedOrigins, headers }));
  };
  const request = (method: TusRequest['method'], target: string, extra: Partial<TusRequest> = {}): TusRequest => ({
    method,
    url: target,
    headers: baseHeaders(target, method),
    withCredentials,
    register,
    holdRedirects: holdsRedirects(target),
    ...extra,
  });
  const exchange = async (init: TusRequest): Promise<RawResponse> => {
    const response = await sendTusRequest(init);
    assertCurrentOwner();
    return response;
  };

  const forgetRecordIf = async (ours: (record: ResumableUploadRecord) => boolean): Promise<void> => {
    if (!storage) return;
    if (storage.deleteIf) return void (await storage.deleteIf(key, ours));
    const stored = await storage.get(key);
    if (stored && ours(stored)) await storage.delete(key);
  };
  const forgetSupersededRecord = async (): Promise<void> => {
    const runKey = idempotencyKey;
    if (runKey) await forgetRecordIf((record) => record.idempotencyKey === runKey && record.owner === owner);
  };
  const forgetDiscardedRecord = async (): Promise<void> => {
    if (!storage) return;
    const runKey = idempotencyKey;
    if (!attached || runKey === null) return void (await storage.delete(key));
    await forgetRecordIf((record) => record.idempotencyKey === runKey);
  };
  const writeRecord = async (recordUrl: string): Promise<void> => {
    if (!storage || !idempotencyKey) return;
    await storage.set(key, {
      url: recordUrl,
      offset: recordUrl ? offset : 0,
      size: file.size,
      idempotencyKey,
      updatedAt: Date.now(),
      ...(owner === undefined ? {} : { owner }),
    });
  };
  const persist = async (): Promise<void> => {
    if (!storage || !url || !idempotencyKey) return;
    assertCurrentOwner();
    const runKey = idempotencyKey;
    const stored = await storage.get(key);
    if (stored?.idempotencyKey !== runKey) return;
    assertCurrentOwner();
    owner = currentOwner();
    await writeRecord(url);
  };

  const probe = async (target: string): Promise<number> => {
    const response = await exchange(request('HEAD', target));
    if (response.status === 404 || response.status === 410) {
      throw sdkApiError({ status: response.status }, 'tempest.error.uploadExpired');
    }
    const confirmed = parseOffset(response);
    if (confirmed === null) throw tusFailure(response, 'tempest.error.uploadOffsetMissing');
    return confirmed;
  };

  const attach = async (): Promise<ResumableUploadRecord | null> => {
    if (abandoned || (attached && generationOf && generationOf() !== generation)) {
      abandoned = false;
      attached = false;
      url = null;
      idempotencyKey = null;
    }
    const current = currentOwner();
    if (attached && getPrincipal && current !== owner) {
      idempotencyKey = null;
      url = null;
      offset = 0;
    }
    const ownUrl = attached && !getPrincipal ? url : null;
    owner = current;
    attached = true;
    generation = generationOf?.() ?? 0;
    const stored = storage ? await storage.get(key) : null;
    const ownRecord = stored !== null && ownUrl !== null && stored.url === ownUrl;
    if (stored && owner !== undefined && stored.owner !== owner && !ownRecord) {
      await storage?.delete(key);
      return null;
    }
    return stored;
  };

  const ensureUpload = async (): Promise<string> => {
    const stored = await attach();
    if (stored && stored.size === file.size) {
      idempotencyKey = stored.idempotencyKey;
      if (stored.url) {
        try {
          offset = await probe(stored.url);
          url = stored.url;
          return stored.url;
        } catch (error) {
          if (error instanceof ResumableUploadSupersededError) throw error;
          offset = 0;
        }
      }
    }
    setState('creating');
    idempotencyKey ??= generateIdempotencyKey();
    url = null;
    offset = 0;
    await writeRecord('');
    const creation: Record<string, string> = {
      ...baseHeaders(endpoint, 'POST'),
      'Upload-Length': String(file.size),
      'Idempotency-Key': idempotencyKey,
    };
    const encoded = encodeMetadata(metadata);
    if (encoded) creation['Upload-Metadata'] = encoded;
    const response = await exchange(request('POST', endpoint, { headers: creation }));
    if (response.status !== 201) throw tusFailure(response, 'tempest.error.uploadCreationRefused');
    const location = response.header('Location');
    if (!location) throw tusFailure(response, 'tempest.error.uploadLocationMissing');
    url = resolveUploadUrl(location, endpoint);
    await persist();
    return url;
  };

  const writeChunk = async (target: string, resync: { needed: boolean }): Promise<void> => {
    assertCurrentOwner();
    if (resync.needed) {
      offset = await probe(target);
      resync.needed = false;
      report(offset);
      await persist();
      if (offset >= file.size) return;
    }
    const from = offset;
    const end = Math.min(from + chunkSize, file.size);
    const patch = request('PATCH', target, { body: file.slice(from, end), onProgress: (loaded) => report(Math.min(from + loaded, file.size)) });
    patch.headers = { ...patch.headers, 'Content-Type': 'application/offset+octet-stream', 'Upload-Offset': String(from) };
    const response = await exchange(patch);
    if (response.status === 409 || response.status === 412) {
      resync.needed = true;
      throw tusFailure(response, 'tempest.error.uploadOffsetConflict');
    }
    if (response.status !== 204 && response.status !== 200) throw tusFailure(response, 'tempest.error.uploadChunkRefused');
    const confirmed = parseOffset(response);
    if (confirmed !== null && confirmed <= from) {
      throw sdkApiError({ status: response.status, code: UPLOAD_OFFSET_STALLED }, 'tempest.error.uploadOffsetStalled', { from, confirmed });
    }
    offset = confirmed ?? end;
    report(offset);
    await persist();
  };

  const run = async (): Promise<ResumableUploadResult | null> => {
    stopping = null;
    const target = await ensureUpload();
    resumedFrom = offset;
    setState('uploading');
    report(offset);
    const resync = { needed: false };
    while (offset < file.size && !stopping) {
      await retry(() => writeChunk(target, resync), {
        retries: 5,
        ...retryOptions,
        shouldRetry: (error, attempt) => {
          if (stopping || error instanceof ResumableUploadSupersededError || isAbort(error)) return false;
          const again = retryOptions?.shouldRetry?.(error, attempt) ?? isRetriableChunkFailure(error);
          if (again) resync.needed = true;
          return again;
        },
      });
    }
    if (stopping) {
      setState(stopping === 'pause' ? 'paused' : 'aborted');
      return null;
    }
    setState('done');
    const runKey = idempotencyKey;
    await forgetRecordIf((record) => record.idempotencyKey === runKey);
    return { url: target, size: file.size };
  };

  const guarded = async (): Promise<ResumableUploadResult | null> => {
    try {
      return await run();
    } catch (error) {
      if (stopping !== null || isAbort(error)) {
        setState(stopping === 'abort' ? 'aborted' : 'paused');
        return null;
      }
      if (error instanceof ResumableUploadSupersededError && error.reason === 'principal') {
        abandoned = true;
        await forgetSupersededRecord().catch(() => undefined);
      }
      setState('error');
      throw error;
    } finally {
      inFlight = null;
    }
  };

  const stop = (reason: 'pause' | 'abort'): void => {
    stopping = reason;
    inFlight?.abort();
    inFlight = null;
  };

  return {
    start: guarded,
    resume: guarded,
    pause: () => stop('pause'),
    abort: async ({ discard = false } = {}) => {
      stop('abort');
      abandoned = true;
      setState('aborted');
      if (ownerMoved()) {
        const forget = forgetSupersededRecord();
        await (discard ? forget : forget.catch(() => undefined));
        return;
      }
      if (!discard) return;
      if (url) await sendTusRequest({ ...request('DELETE', url), register: () => undefined }).catch(() => undefined);
      await forgetDiscardedRecord();
    },
    get state() {
      return state;
    },
    get offset() {
      return offset;
    },
    get url() {
      return url;
    },
    key,
  };
}
