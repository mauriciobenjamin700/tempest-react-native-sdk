import { useCallback } from 'react';

import { useLatestRef } from './useLatestRef';

/**
 * Returns a function with a stable identity that always invokes the latest
 * `callback`.
 *
 * Use it to pass an inline handler to an effect or a memoized child without
 * re-running the effect or re-rendering the child when the handler identity
 * changes. Built on `useLatestRef`, which owns the render-time assignment.
 *
 * Same API as the web SDK's `useStableCallback`.
 *
 * @param callback The latest callback.
 * @returns A stable function forwarding to the latest `callback`.
 */
export function useStableCallback<TArgs extends unknown[], TReturn>(
  callback: (...args: TArgs) => TReturn
): (...args: TArgs) => TReturn {
  const ref = useLatestRef(callback);
  return useCallback((...args: TArgs) => ref.current(...args), [ref]);
}
