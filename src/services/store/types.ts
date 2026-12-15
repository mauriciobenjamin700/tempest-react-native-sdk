/** Listener called after every state change with the new and previous state. */
export type StoreListener<T> = (state: T, previousState: T) => void;

/**
 * Zustand-compatible vanilla store API. Same member names as Zustand's
 * `StoreApi`, so code written against the web SDK store keeps working.
 */
export interface StoreApi<T> {
  getState: () => T;
  getInitialState: () => T;
  setState: (partial: T | Partial<T> | ((state: T) => T | Partial<T>), replace?: boolean) => void;
  subscribe: (listener: StoreListener<T>) => () => void;
}

/** Zustand-compatible `(set, get, api) => state` initializer. */
export type StateCreator<T> = (
  setState: StoreApi<T>['setState'],
  getState: StoreApi<T>['getState'],
  api: StoreApi<T>
) => T;

/** Hydration controls attached as `useStore.persist` when persistence is on. */
export interface StorePersistApi {
  hasHydrated: () => boolean;
  rehydrate: () => Promise<void>;
  onFinishHydration: (listener: () => void) => () => void;
  clearStorage: () => Promise<void>;
}

/**
 * Bound hook returned by `createStore`: call it with no argument for the whole
 * state or with a selector for a slice, and use the `StoreApi` members on it
 * outside React. `persist` exists only when persistence was configured.
 */
export type UseBoundStore<T> = {
  (): T;
  <U>(selector: (state: T) => U): U;
  persist?: StorePersistApi;
} & StoreApi<T>;
