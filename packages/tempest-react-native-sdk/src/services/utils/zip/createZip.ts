import { unsafeZipPathReason } from './paths';
import { buildStoredZip, crc32, type StoredZipFile } from './storedZip';

/** Deflate level, kept for API parity with the web SDK (see {@link createZip}). */
export type ZipLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** One file of the archive. */
export interface ZipEntry {
  /** Relative, `/`-separated path inside the archive (`fotos/a.jpg`). */
  path: string;
  /** Contents: bytes, text (UTF-8) or a `Blob`-like object with `arrayBuffer()`. */
  data: Blob | Uint8Array | string;
  /** Accepted for parity; ignored, every entry is stored. */
  level?: ZipLevel;
}

/** Progress of {@link createZip}, in input bytes. */
export interface ZipProgress {
  loaded: number;
  total: number;
}

/** Options of {@link createZip}. */
export interface CreateZipOptions {
  onProgress?: (progress: ZipProgress) => void;
  /** Accepted for parity; ignored, every entry is stored. */
  level?: ZipLevel;
  signal?: AbortSignal;
}

const CHUNK_BYTES = 64 * 1024;

/**
 * Reads an entry's contents as bytes.
 *
 * @param data - Entry contents.
 * @returns The bytes.
 * @throws {TypeError} When a non-string, non-bytes value has no `arrayBuffer()`.
 */
async function bytesOf(data: ZipEntry['data']): Promise<Uint8Array> {
  if (typeof data === 'string') return new TextEncoder().encode(data);
  if (data instanceof Uint8Array) return data;
  const readable = data as { arrayBuffer?: () => Promise<ArrayBuffer> };
  if (typeof readable.arrayBuffer !== 'function') {
    throw new TypeError('createZip: entry data must be a string, a Uint8Array or a Blob with arrayBuffer()');
  }
  return new Uint8Array(await readable.arrayBuffer());
}

/**
 * Throws the signal's reason when it is aborted.
 *
 * @param signal - Optional abort signal.
 */
function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted) throw signal.reason ?? new Error('Aborted');
}

/**
 * Builds a `.zip` archive, reporting progress and yielding to the event loop
 * between 64 KB chunks so the UI keeps moving. Same entry checks as the web
 * SDK: a name that would let an extractor write outside its folder (zip-slip:
 * `..`, absolute path, drive letter, backslash, NUL, Unicode look-alikes that
 * NFKC or Windows best-fit fold into one, dots-and-spaces segments) is refused
 * with a `TypeError`, as are empty and duplicate paths.
 *
 * Divergences from the web SDK, forced by the platform:
 * - Every entry is STORED (no deflate): the web SDK deflates with `fflate`,
 *   which is not a dependency of the native package. `level` is accepted and
 *   ignored; the archive opens everywhere but is not smaller than its input.
 * - Returns a `Uint8Array` instead of a `Blob`: React Native cannot build a
 *   `Blob` from bytes. Write it with a file API or share it as base64.
 *
 * @param entries - Files in order; unique, relative, `/`-separated paths.
 * @param options - Progress callback, (ignored) level and abort signal.
 * @returns The archive bytes (`application/zip`).
 * @throws {TypeError} When a path is empty, repeated, or unsafe to extract.
 */
export async function createZip(entries: readonly ZipEntry[], options: CreateZipOptions = {}): Promise<Uint8Array> {
  const { onProgress, signal } = options;
  const seen = new Set<string>();
  for (const entry of entries) {
    if (entry.path === '') throw new TypeError('createZip: an entry has an empty path');
    const unsafe = unsafeZipPathReason(entry.path);
    if (unsafe !== null) throw new TypeError(`createZip: unsafe path "${entry.path}" (${unsafe})`);
    if (seen.has(entry.path)) throw new TypeError(`createZip: duplicate path "${entry.path}"`);
    seen.add(entry.path);
  }
  throwIfAborted(signal);
  const contents: Uint8Array[] = [];
  for (const entry of entries) contents.push(await bytesOf(entry.data));
  const total = contents.reduce((sum, bytes) => sum + bytes.length, 0);
  const encoder = new TextEncoder();
  const files: StoredZipFile[] = [];
  let loaded = 0;
  for (const [index, data] of contents.entries()) {
    let crc = 0;
    for (let offset = 0; offset < data.length; offset += CHUNK_BYTES) {
      const end = Math.min(offset + CHUNK_BYTES, data.length);
      crc = crc32(data.subarray(offset, end), crc);
      loaded += end - offset;
      onProgress?.({ loaded, total });
      await new Promise((resolve) => setTimeout(resolve, 0));
      throwIfAborted(signal);
    }
    files.push({ name: encoder.encode(entries[index].path), data, crc });
  }
  onProgress?.({ loaded: total, total });
  return buildStoredZip(files);
}
