/**
 * Async key-value storage the SDK persists through (`createExpoStorage`,
 * `createMemoryStorage`, `createSecureStorage` or your own). Values are strings.
 */
export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  clear?(): Promise<void>;
  /**
   * Whether values survive an app restart. `false` for an in-memory adapter
   * (including `createExpoStorage()` when AsyncStorage is unavailable and it
   * falls back to memory). Omitted means persistent, so existing custom
   * adapters keep their behavior. Read by consumers that report durability,
   * such as `createOfflineSync` (`SyncState.persisted`).
   */
  readonly persistent?: boolean;
}

/** Typed JSON handle on one key, built by `createStorageKey`. */
export interface StorageKey<T> {
  readonly key: string;
  get(): Promise<T>;
  set(value: T): Promise<void>;
  remove(): Promise<void>;
}
