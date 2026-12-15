import { useEffect } from 'react';

import { useLatestRef } from './useLatestRef';

/**
 * Declarative `setInterval`. Pass `null` as `delay` to pause.
 *
 * `fn` is read through a ref, so an inline callback does not reset the
 * interval on every render. Same API as the web SDK's `useInterval`.
 *
 * @param fn Callback run on every tick.
 * @param delay Tick interval in ms, or `null` to pause.
 */
export function useInterval(fn: () => void, delay: number | null): void {
  const fnRef = useLatestRef(fn);

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => fnRef.current(), delay);
    return () => clearInterval(id);
  }, [delay, fnRef]);
}
