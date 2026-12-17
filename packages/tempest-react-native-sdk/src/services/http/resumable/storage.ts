import type AsyncStorageStatic from '@react-native-async-storage/async-storage';

import type { LocalUploadStorage, ResumableUploadRecord, ResumableUploadStorage } from './types';

/** Key/value backend of {@link createLocalUploadStorage}: AsyncStorage's shape. */
export interface UploadKeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
}

const clearGenerations = new Map<string, number>();
const localGenerations = new WeakMap<ResumableUploadStorage, () => number>();

/**
 * The clear-generation reader of a storage built by `createLocalUploadStorage`.
 *
 * @param storage - A storage.
 * @returns The reader, or `undefined` for a custom storage.
 */
export function generationReader(storage: ResumableUploadStorage | null): (() => number) | undefined {
  return storage ? localGenerations.get(storage) : undefined;
}

/**
 * Whether a stored value has the shape of a record, so `clear()` never removes
 * an app key that merely shares the prefix.
 *
 * @param raw - Stored text.
 * @returns Whether it parses as a record.
 */
function isUploadRecord(raw: string | null): boolean {
  if (!raw) return false;
  try {
    const value = JSON.parse(raw) as Partial<ResumableUploadRecord> | null;
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof value.url === 'string' &&
      typeof value.offset === 'number' &&
      typeof value.size === 'number' &&
      typeof value.idempotencyKey === 'string'
    );
  } catch {
    return false;
  }
}

/**
 * AsyncStorage, or an in-memory map when its native module is missing.
 *
 * @returns The backend.
 */
function defaultBackend(): UploadKeyValueStore {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage') as { default?: typeof AsyncStorageStatic };
    const store = (mod.default ?? mod) as typeof AsyncStorageStatic;
    if (typeof store.getAllKeys === 'function') return store as unknown as UploadKeyValueStore;
  } catch {}
  const memory = new Map<string, string>();
  return {
    getItem: async (key) => memory.get(key) ?? null,
    setItem: async (key, value) => void memory.set(key, value),
    removeItem: async (key) => void memory.delete(key),
    getAllKeys: async () => [...memory.keys()],
  };
}

/**
 * Default resume storage, on AsyncStorage (web SDK: `localStorage`). `clear()`
 * forgets every record under the prefix; call it at sign-out so the next
 * account does not find the previous one's upload URLs. It also ends every
 * handle on the same prefix: a run in flight stops with
 * `ResumableUploadSupersededError("cleared")`, a paused one restarts with a
 * fresh `Idempotency-Key`.
 *
 * Divergences: methods are async, and `backend` swaps the key/value store
 * (tests, an encrypted store).
 *
 * @param prefix - Key prefix. Default `"tempest-upload:"`.
 * @param backend - Store. Default AsyncStorage (in-memory when unavailable).
 * @returns The storage.
 */
export function createLocalUploadStorage(prefix = 'tempest-upload:', backend?: UploadKeyValueStore): LocalUploadStorage {
  let resolved = backend;
  const store = (): UploadKeyValueStore => (resolved ??= defaultBackend());
  const storage: LocalUploadStorage = {
    async get(key) {
      const raw = await store().getItem(prefix + key);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as ResumableUploadRecord;
      } catch {
        return null;
      }
    },
    async set(key, record) {
      await store().setItem(prefix + key, JSON.stringify(record));
    },
    async delete(key) {
      await store().removeItem(prefix + key);
    },
    async deleteIf(key, matches) {
      const current = await storage.get(key);
      if (current && matches(current)) await storage.delete(key);
    },
    async clear() {
      clearGenerations.set(prefix, (clearGenerations.get(prefix) ?? 0) + 1);
      const keys = (await store().getAllKeys()).filter((name) => name.startsWith(prefix));
      for (const name of keys) {
        if (isUploadRecord(await store().getItem(name))) await store().removeItem(name);
      }
    },
  };
  localGenerations.set(storage, () => clearGenerations.get(prefix) ?? 0);
  return storage;
}

/**
 * Default resume key: endpoint + name + size + type + mtime, what the tus
 * reference clients fingerprint on (cheap, and it changes with the file).
 *
 * @param endpoint - Creation endpoint.
 * @param file - The blob (a `name`/`lastModified` are used when present).
 * @returns The key.
 */
export function uploadFingerprint(endpoint: string, file: Blob): string {
  const named = file as Blob & { name?: unknown; lastModified?: unknown };
  const name = typeof named.name === 'string' ? named.name : 'blob';
  const modified = typeof named.lastModified === 'number' ? named.lastModified : 0;
  return `${endpoint}|${name}|${file.size}|${file.type}|${modified}`;
}
