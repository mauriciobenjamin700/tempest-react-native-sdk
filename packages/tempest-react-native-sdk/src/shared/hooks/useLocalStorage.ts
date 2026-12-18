import { useCallback, useEffect, useRef, useState } from 'react';

import { createExpoStorage } from '../../storage/expoStorage';
import { type StorageAdapter } from '../../storage/types';

import { useLatestRef } from './useLatestRef';

/** Options for {@link useLocalStorage}. */
export type LocalStorageOptions<T> = {
  serialize?: (value: T) => string;
  deserialize?: (raw: string) => T;
  /**
   * Where the value lives. Defaults to one shared `createExpoStorage()`
   * (AsyncStorage). Pass `createMemoryStorage()` in tests or a secure adapter.
   */
  storage?: StorageAdapter;
};

/** Tuple returned by {@link useLocalStorage}. */
export type LocalStorageResult<T> = [
  value: T,
  setValue: (value: T | ((prev: T) => T)) => void,
  remove: () => void,
  hydrated: boolean,
];

type Listener = (raw: string | null, origin: object) => void;

const channels = new WeakMap<StorageAdapter, Map<string, Set<Listener>>>();
let sharedStorage: StorageAdapter | null = null;

function defaultStorage(): StorageAdapter {
  sharedStorage ??= createExpoStorage();
  return sharedStorage;
}

function listenersFor(storage: StorageAdapter, key: string): Set<Listener> {
  let byKey = channels.get(storage);
  if (!byKey) {
    byKey = new Map();
    channels.set(storage, byKey);
  }
  let set = byKey.get(key);
  if (!set) {
    set = new Set();
    byKey.set(key, set);
  }
  return set;
}

interface Entry<T> {
  key: string;
  value: T;
  hydrated: boolean;
  touched: boolean;
}

function fresh<T>(key: string, value: T): Entry<T> {
  return { key, value, hydrated: false, touched: false };
}

/**
 * State persisted in a `StorageAdapter`, the native counterpart of the web
 * SDK's `useLocalStorage` (same name, arguments and first three tuple items).
 *
 * Native storage is asynchronous, so the hook behaves like the web SDK's SSR
 * path: the first render returns `defaultValue` and the stored value arrives
 * after the read resolves. The 4th tuple item, `hydrated`, says when that
 * happened, so a screen can wait for it instead of flashing the default. A
 * `setValue` made before hydration wins over the stored value.
 *
 * Writes go to React state at once and to storage in the background; a
 * failed write (or a value that cannot be deserialized) is swallowed, as in
 * the web SDK, keeping the session working without persistence. Every hook
 * instance using the same adapter and key stays in sync, the in-app
 * counterpart of the web `storage` event between tabs.
 *
 * @param key Storage key.
 * @param defaultValue Value used before hydration and when nothing is stored.
 * @param options `serialize` / `deserialize` (JSON by default) and `storage`.
 * @returns `[value, setValue, remove, hydrated]`.
 */
export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  options: LocalStorageOptions<T> = {}
): LocalStorageResult<T> {
  const storage = options.storage ?? defaultStorage();
  const [entry, setEntry] = useState<Entry<T>>(() => fresh(key, defaultValue));
  const entryRef = useRef<Entry<T>>(entry);
  const originRef = useRef({});
  const configRef = useLatestRef({
    defaultValue,
    serialize: options.serialize ?? JSON.stringify,
    deserialize: options.deserialize ?? ((raw: string) => JSON.parse(raw) as T),
  });

  const commit = useCallback((next: Entry<T>) => {
    entryRef.current = next;
    setEntry(next);
  }, []);

  const latest = useCallback((): Entry<T> => {
    const value = entryRef.current;
    return value.key === key ? value : fresh(key, configRef.current.defaultValue);
  }, [configRef, key]);

  const decode = useCallback(
    (raw: string | null, fallback: T): T => {
      if (raw === null) return configRef.current.defaultValue;
      try {
        return configRef.current.deserialize(raw);
      } catch {
        return fallback;
      }
    },
    [configRef]
  );

  useEffect(() => {
    let cancelled = false;
    const listeners = listenersFor(storage, key);
    const onRemote: Listener = (raw, from) => {
      if (from === originRef.current) return;
      commit({ key, value: decode(raw, latest().value), hydrated: true, touched: true });
    };
    listeners.add(onRemote);
    storage
      .getItem(key)
      .catch(() => null)
      .then((raw) => {
        if (cancelled) return;
        const prev = latest();
        commit(
          prev.touched
            ? { ...prev, hydrated: true }
            : { key, value: decode(raw, prev.value), hydrated: true, touched: false }
        );
      });
    return () => {
      cancelled = true;
      listeners.delete(onRemote);
    };
  }, [commit, decode, key, latest, storage]);

  const broadcast = useCallback(
    (raw: string | null) => {
      listenersFor(storage, key).forEach((listener) => listener(raw, originRef.current));
    },
    [key, storage]
  );

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = latest();
      const value = typeof next === 'function' ? (next as (prev: T) => T)(prev.value) : next;
      commit({ ...prev, value, touched: true });
      let raw: string;
      try {
        raw = configRef.current.serialize(value);
      } catch {
        return;
      }
      storage.setItem(key, raw).catch(() => undefined);
      broadcast(raw);
    },
    [broadcast, commit, configRef, key, latest, storage]
  );

  const remove = useCallback(() => {
    commit({ ...latest(), value: configRef.current.defaultValue, touched: true });
    storage.removeItem(key).catch(() => undefined);
    broadcast(null);
  }, [broadcast, commit, configRef, key, latest, storage]);

  const current = entry.key === key ? entry : fresh(key, defaultValue);
  return [current.value, setValue, remove, current.hydrated];
}
