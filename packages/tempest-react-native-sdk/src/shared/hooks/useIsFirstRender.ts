/* eslint-disable react-hooks/refs -- flipping the flag during render IS this hook */
import { useRef } from 'react';

/**
 * Returns `true` on the first render of the component and `false` afterwards.
 *
 * Reads and flips a ref during render. Under StrictMode's double render the
 * second pass already sees `false`, so treat the result as "first committed
 * render", not as a render counter. Same API as the web SDK's
 * `useIsFirstRender`.
 *
 * @returns Whether the current render is the first one.
 */
export function useIsFirstRender(): boolean {
  const isFirst = useRef(true);
  if (isFirst.current) {
    isFirst.current = false;
    return true;
  }
  return false;
}
