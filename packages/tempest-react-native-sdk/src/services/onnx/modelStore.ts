/**
 * Model bytes: where they come from and the in-memory cache that keeps them.
 *
 * ONNX Runtime for React Native loads a local file path or a byte buffer; it
 * does not download. A model referenced by an `http(s)` URL is therefore
 * fetched here first, and optionally kept in memory so a second session over
 * the same URL (a screen remounting, a hook reloading) skips the network.
 *
 * The cache lives in memory only and is lost when the JS bundle reloads.
 * The web SDK persists models in Cache Storage, which React Native does not
 * have, and this SDK does not depend on `expo-file-system`; to keep a model
 * across launches, ship it as an asset or write it to disk yourself and pass
 * the file path (or the bytes) instead of the URL.
 */

const buckets = new Map<string, Map<string, Uint8Array>>();

/**
 * Whether a model source string is a URL the SDK has to download.
 *
 * @param source The string handed to a `create` call.
 * @returns `true` for `http://` and `https://`; everything else (an absolute
 *   path, a `file://` URI) is handed to the runtime as a path.
 */
export function isRemoteModel(source: string): boolean {
  return /^https?:\/\//i.test(source);
}

/**
 * View any accepted byte container as a `Uint8Array`, without copying.
 *
 * @param bytes The model bytes.
 * @returns A view over the same memory.
 */
export function asBytes(bytes: ArrayBufferLike | Uint8Array): Uint8Array {
  return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
}

/**
 * Read a cached model.
 *
 * @param bucket Cache bucket name.
 * @param url Cache key.
 * @returns The bytes, or `undefined` when not cached.
 */
export function readCachedModel(bucket: string, url: string): Uint8Array | undefined {
  return buckets.get(bucket)?.get(url);
}

/**
 * Store a model under a URL.
 *
 * @param bucket Cache bucket name.
 * @param url Cache key.
 * @param bytes The model bytes; kept by reference, not copied.
 */
export function writeCachedModel(bucket: string, url: string, bytes: Uint8Array): void {
  let entries = buckets.get(bucket);
  if (entries === undefined) {
    entries = new Map();
    buckets.set(bucket, entries);
  }
  entries.set(url, bytes);
}

/**
 * Drop one model, or a whole bucket.
 *
 * @param bucket Cache bucket name.
 * @param url The model to drop; omit to drop the bucket.
 * @returns Whether anything was removed.
 */
export function deleteCachedModel(bucket: string, url?: string): boolean {
  if (url === undefined) return buckets.delete(bucket);
  return buckets.get(bucket)?.delete(url) ?? false;
}

/**
 * Download a model.
 *
 * @param url Where the model lives.
 * @param requestInit `fetch` options, e.g. an authorization header.
 * @returns The bytes.
 * @throws {Error} When the request fails or answers with a non-2xx status;
 *   callers translate it into their module's error type.
 */
export async function downloadModel(url: string, requestInit?: RequestInit): Promise<Uint8Array> {
  const response = await fetch(url, requestInit);
  if (!response.ok) {
    throw new Error(`GET ${url} answered ${response.status} ${response.statusText}`.trim());
  }
  return new Uint8Array(await response.arrayBuffer());
}
