import { useEffect } from 'react';

import { useLatestRef } from './useLatestRef';

/**
 * Runs a callback once after `delay` ms. Pass `null` to disable.
 *
 * Restarts when `delay` changes; the latest closure always runs. Same API as
 * the web SDK's `useTimeout`.
 *
 * @param fn Callback to run.
 * @param delay Delay in ms, or `null` to disable.
 */
export function useTimeout(fn: () => void, delay: number | null): void {
  const fnRef = useLatestRef(fn);

  useEffect(() => {
    if (delay === null) return;
    const id = setTimeout(() => fnRef.current(), delay);
    return () => clearTimeout(id);
  }, [delay, fnRef]);
}
