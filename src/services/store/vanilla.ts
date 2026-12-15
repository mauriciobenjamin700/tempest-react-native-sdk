import type { StateCreator, StoreApi, StoreListener } from './types';

/**
 * Creates a Zustand-compatible vanilla store. Object partials are shallow
 * merged unless `replace` is true, and a `setState` that yields the same
 * reference notifies nobody, matching Zustand semantics.
 *
 * @param initializer - The `(set, get, api) => state` initializer.
 * @returns The vanilla store API.
 */
export function createVanillaStore<T>(initializer: StateCreator<T>): StoreApi<T> {
  let state: T;
  const listeners = new Set<StoreListener<T>>();

  const setState: StoreApi<T>['setState'] = (partial, replace) => {
    const next =
      typeof partial === 'function' ? (partial as (current: T) => T | Partial<T>)(state) : partial;
    if (Object.is(next, state)) return;
    const previous = state;
    state =
      replace || typeof next !== 'object' || next === null
        ? (next as T)
        : (Object.assign({}, state, next) as T);
    listeners.forEach((listener) => listener(state, previous));
  };

  const api: StoreApi<T> = {
    getState: () => state,
    getInitialState: () => initialState,
    setState,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  const initialState = (state = initializer(setState, api.getState, api));
  return api;
}
