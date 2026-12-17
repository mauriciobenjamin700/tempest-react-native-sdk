import type { UseBoundStore } from './types';

/**
 * A bound store augmented with one selector hook per top-level state key under
 * `.use`. Same shape as the web SDK.
 */
export type WithSelectors<S> = S extends { getState: () => infer T }
  ? S & { use: { [K in keyof T]: () => T[K] } }
  : never;

/**
 * Attaches per-field selector hooks to a store, so `useCart.use.items()`
 * subscribes the component only to `items`.
 *
 * @param store - The bound hook returned by `createStore`.
 * @returns The same hook with a `.use` namespace of field selectors.
 */
export function createSelectors<S extends UseBoundStore<object>>(store: S): WithSelectors<S> {
  const bound = store as WithSelectors<S>;
  bound.use = {} as WithSelectors<S>['use'];
  for (const key of Object.keys(store.getState())) {
    (bound.use as Record<string, () => unknown>)[key] = () =>
      store((state) => (state as Record<string, unknown>)[key]);
  }
  return bound;
}
