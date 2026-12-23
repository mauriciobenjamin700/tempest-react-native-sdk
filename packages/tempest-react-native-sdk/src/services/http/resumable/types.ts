import type { CsrfOptions } from '../csrf';
import type { RetryOptions } from '../retry';

/** tus protocol version sent as `Tus-Resumable`. */
export const TUS_VERSION = '1.0.0';

/** Default chunk size: 5 MiB, the size most tus servers are tuned for. */
export const DEFAULT_CHUNK_SIZE = 5 * 1024 * 1024;

/**
 * Thrown by `start()`/`resume()` when the run can no longer go on as the
 * account that started it: `"principal"` (`getPrincipal` names someone else)
 * or `"cleared"` (`createLocalUploadStorage().clear()` ran for this prefix).
 * An abort for the UI: `isAbortLikeError` recognises it.
 */
export class ResumableUploadSupersededError extends Error {
  readonly reason: 'principal' | 'cleared';

  /**
   * @param reason - Why the run stopped.
   */
  constructor(reason: 'principal' | 'cleared') {
    super(
      reason === 'principal'
        ? 'O usuário mudou durante o upload resumível.'
        : 'Os registros de upload resumível foram limpos durante o upload.'
    );
    this.name = 'ResumableUploadSupersededError';
    this.reason = reason;
  }
}

/** Where a resumable upload is. Only `"paused"` keeps the resume point for sure. */
export type ResumableUploadState = 'idle' | 'creating' | 'uploading' | 'paused' | 'done' | 'error' | 'aborted';

/** Byte-level progress of a resumable upload. */
export interface ResumableUploadProgress {
  loaded: number;
  total: number;
  fraction: number;
  /** Bytes already on the server when this run started. */
  resumedFrom: number;
}

/** What must survive an app restart for a resume to be possible. */
export interface ResumableUploadRecord {
  url: string;
  offset: number;
  size: number;
  idempotencyKey: string;
  updatedAt: number;
  /** One-way fingerprint of the principal (`p:`) or token (`t:`); `null` when anonymous. */
  owner?: string | null;
}

/** Persistence for resume state. Sync or async; both are awaited. */
export interface ResumableUploadStorage {
  get(key: string): Promise<ResumableUploadRecord | null> | ResumableUploadRecord | null;
  set(key: string, record: ResumableUploadRecord): Promise<void> | void;
  delete(key: string): Promise<void> | void;
  /** Deletes only when `matches` accepts the record stored now (one step). */
  deleteIf?(key: string, matches: (record: ResumableUploadRecord) => boolean): Promise<void> | void;
}

/**
 * The default storage, which can also forget every record it holds. Native
 * divergence: `clear()` returns a `Promise` (AsyncStorage is asynchronous);
 * runs on the prefix stop as soon as it is called, before it resolves.
 */
export interface LocalUploadStorage extends ResumableUploadStorage {
  clear(): Promise<void>;
}

/**
 * Options of `createResumableUpload`. Same fields as the web SDK. Native
 * notes: `file` is a `Blob` (on Android/iOS read a picked file with
 * `await (await fetch(asset.uri)).blob()`); `storage` defaults to AsyncStorage;
 * the native `createTempestAuth` does not bind it on its own, so pass
 * `getPrincipal` to bind the record to the signed-in user.
 */
export interface ResumableUploadOptions {
  endpoint: string;
  file: Blob;
  chunkSize?: number;
  metadata?: Record<string, string>;
  /** Extra headers inside the credential scope; requests with them never follow redirects. */
  headers?: Record<string, string>;
  getToken?: () => string | null | undefined;
  getPrincipal?: () => string | number | null | undefined;
  trustedOrigins?: readonly string[];
  withCredentials?: boolean;
  csrf?: boolean | CsrfOptions;
  key?: string;
  /** `null` disables persistence. Default: AsyncStorage (`createLocalUploadStorage()`). */
  storage?: ResumableUploadStorage | null;
  /** Backoff for a failed chunk. Default 5 attempts. */
  retry?: RetryOptions;
  onProgress?: (progress: ResumableUploadProgress) => void;
  onStateChange?: (state: ResumableUploadState) => void;
}

/** What a finished upload resolves with. */
export interface ResumableUploadResult {
  url: string;
  size: number;
}

/** A resumable upload handle. Same members as the web SDK. */
export interface ResumableUpload {
  /** Creates or re-attaches, then pushes chunks; `null` when paused or aborted. */
  start(): Promise<ResumableUploadResult | null>;
  pause(): void;
  resume(): Promise<ResumableUploadResult | null>;
  /** Stops for good; `discard: true` also sends tus `DELETE` and forgets the record. */
  abort(options?: { discard?: boolean }): Promise<void>;
  readonly state: ResumableUploadState;
  readonly offset: number;
  readonly url: string | null;
  readonly key: string;
}
