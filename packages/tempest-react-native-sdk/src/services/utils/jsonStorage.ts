import { createExpoStorage } from '../../storage/expoStorage';
import { type StorageAdapter } from '../../storage/types';

/** How a {@link createJsonStorage} store turns values into text and back. */
export interface StorageCodec {
  serialize: <T>(value: T) => string;
  deserialize: <T>(raw: string) => T;
}

/**
 * The surface every store built by {@link createJsonStorage} exposes. Same
 * members as the web SDK, but every method returns a `Promise`: native
 * storage (AsyncStorage) is asynchronous, so a synchronous `localStorage`
 * contract cannot be kept.
 */
export interface JsonStorage {
  get<T>(key: string, fallback: T): Promise<T>;
  set<T>(key: string, value: T): Promise<void>;
  getRaw(key: string): Promise<string | null>;
  setRaw(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

const jsonCodec: StorageCodec = {
  serialize: (value) => JSON.stringify(value),
  deserialize: (raw) => JSON.parse(raw),
};

/**
 * Encodes with the codec, falling back to plain JSON, then to `null`.
 *
 * @param codec - The store codec.
 * @param value - Value to encode.
 * @returns The text, or `null` when nothing can encode it.
 */
function encode<T>(codec: StorageCodec, value: T): string | null {
  try {
    return codec.serialize(value);
  } catch {
    try {
      return JSON.stringify(value) ?? null;
    } catch {
      return null;
    }
  }
}

/**
 * Builds a typed, best-effort key/value store around a codec. Same contract
 * as the web SDK: `get` returns `fallback` when the key is missing, unreadable
 * or undecodable; writes that fail are dropped (a persisted preference has no
 * recovery to run). `getRaw`/`setRaw` skip the codec, for keys shared with
 * code that does not speak JSON.
 *
 * Divergences: methods are async (see {@link JsonStorage}), and a second
 * argument picks the backend; the default is AsyncStorage through
 * `createExpoStorage()`, resolved on first use.
 *
 * @example
 * const drafts = createJsonStorage();
 * await drafts.set('draft', { title: 'Sem título' });
 * const draft = await drafts.get('draft', { title: '' });
 *
 * @param codec - Encoder pair. Defaults to plain JSON.
 * @param adapter - Backend. Defaults to AsyncStorage.
 * @returns A store with `get` / `set` / `getRaw` / `setRaw` / `remove`.
 */
export function createJsonStorage(codec: StorageCodec = jsonCodec, adapter?: StorageAdapter): JsonStorage {
  let backend = adapter;
  const resolve = (): StorageAdapter => (backend ??= createExpoStorage());
  const getRaw = async (key: string): Promise<string | null> => {
    try {
      return await resolve().getItem(key);
    } catch {
      return null;
    }
  };
  const setRaw = async (key: string, value: string): Promise<void> => {
    try {
      await resolve().setItem(key, value);
    } catch {
      return;
    }
  };
  return {
    async get<T>(key: string, fallback: T): Promise<T> {
      const raw = await getRaw(key);
      if (raw === null) return fallback;
      try {
        return codec.deserialize<T>(raw);
      } catch {
        return fallback;
      }
    },
    async set<T>(key: string, value: T): Promise<void> {
      const encoded = encode(codec, value);
      if (encoded !== null) await setRaw(key, encoded);
    },
    getRaw,
    setRaw,
    async remove(key: string): Promise<void> {
      try {
        await resolve().removeItem(key);
      } catch {
        return;
      }
    },
  };
}

/**
 * Default JSON store on AsyncStorage (see {@link createJsonStorage}). The
 * native module is loaded on the first call, not at import time.
 */
export const storage: JsonStorage = createJsonStorage();
