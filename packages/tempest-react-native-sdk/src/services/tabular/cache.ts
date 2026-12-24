/**
 * Model bytes for the tabular predictor: download once, reuse while the app runs.
 *
 * Same functions and signatures as `tempest-react-sdk/tabular`'s `cache`, with
 * one difference that matters: the web keeps models in Cache Storage, across
 * launches and offline; React Native has no Cache Storage and this SDK does not
 * depend on `expo-file-system`, so the cache here is **in memory** and lasts
 * until the JS bundle reloads. For offline use across launches, ship the model
 * as an asset (or write it to disk yourself) and pass its path or bytes.
 */

import {
  deleteCachedModel,
  downloadModel,
  readCachedModel,
  writeCachedModel,
} from '../onnx/modelStore';
import { ModelFetchError } from './exceptions';

/** Bucket used when no `cacheName` is given. */
export const DEFAULT_MODEL_CACHE = 'tempest-tabular-models';

/** Options for {@link fetchModelBytes}. */
export interface ModelCacheOptions {
  /** Cache bucket name. */
  readonly cacheName?: string;
  /**
   * Go to the network first and fall back to the cache, for a URL that serves
   * "whatever is current" rather than a pinned version.
   */
  readonly revalidate?: boolean;
  /** `fetch` options, e.g. credentials for a private model endpoint. */
  readonly requestInit?: RequestInit;
  /**
   * Download progress. React Native's `fetch` does not stream bodies, so this
   * is called once, when the download completes, with `loaded === total`.
   */
  readonly onProgress?: (loaded: number, total: number | null) => void;
}

/**
 * Cache options for a load that also has a load-wide `requestInit`.
 *
 * The cache object's own `requestInit` wins, so a caller can send other
 * headers for the model bytes than for the manifest.
 *
 * @param cache The `cache` option of the load.
 * @param requestInit The load-wide `fetch` options.
 * @returns Options for {@link fetchModelBytes}.
 */
export function cacheOptionsFor(
  cache: boolean | ModelCacheOptions | undefined,
  requestInit: RequestInit | undefined,
): ModelCacheOptions {
  const own = typeof cache === 'object' ? cache : {};
  return own.requestInit === undefined && requestInit !== undefined ? { ...own, requestInit } : own;
}

/**
 * Get a model's bytes, from the cache when present, from the network otherwise.
 *
 * @param url The model URL.
 * @param options Bucket, revalidation, `fetch` options and progress.
 * @returns The model bytes.
 * @throws {@link ModelFetchError} When the model is not cached and cannot be
 *   downloaded.
 */
export async function fetchModelBytes(
  url: string,
  options: ModelCacheOptions = {},
): Promise<Uint8Array> {
  const cacheName = options.cacheName ?? DEFAULT_MODEL_CACHE;
  if (options.revalidate !== true) {
    const cached = readCachedModel(cacheName, url);
    if (cached !== undefined) return cached;
  }
  try {
    const bytes = await downloadModel(url, options.requestInit);
    options.onProgress?.(bytes.byteLength, bytes.byteLength);
    writeCachedModel(cacheName, url, bytes);
    return bytes;
  } catch (error) {
    const cached = readCachedModel(cacheName, url);
    if (cached !== undefined) return cached;
    throw new ModelFetchError(
      `The model is not cached and could not be downloaded: ${url}. ` +
        `${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

/**
 * Whether a model is in the cache.
 *
 * @param url The model URL.
 * @param cacheName Cache bucket name.
 * @returns `true` when the bytes are cached.
 */
export async function isModelCached(
  url: string,
  cacheName: string = DEFAULT_MODEL_CACHE,
): Promise<boolean> {
  return readCachedModel(cacheName, url) !== undefined;
}

/**
 * Store model bytes without downloading them, e.g. bytes read from an asset,
 * so a later {@link fetchModelBytes} for `url` returns them.
 *
 * @param url The cache key.
 * @param bytes The model bytes; copied, so the caller may reuse its buffer.
 * @param cacheName Cache bucket name.
 * @returns `true` once stored.
 */
export async function cacheModelBytes(
  url: string,
  bytes: Uint8Array,
  cacheName: string = DEFAULT_MODEL_CACHE,
): Promise<boolean> {
  writeCachedModel(cacheName, url, new Uint8Array(bytes));
  return true;
}

/**
 * Remove one model, or the whole bucket.
 *
 * @param url The model to drop; omit to drop every model in the bucket.
 * @param cacheName Cache bucket name.
 * @returns Whether anything was removed.
 */
export async function clearModelCache(
  url?: string,
  cacheName: string = DEFAULT_MODEL_CACHE,
): Promise<boolean> {
  return deleteCachedModel(cacheName, url);
}
