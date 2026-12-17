import { useEffect, useState } from 'react';

/**
 * Debounces a fast-changing value: returns the latest value once `delay` ms
 * passed without further changes.
 *
 * Same API as the web SDK's `useDebounce`.
 *
 * @param value The value to debounce.
 * @param delay Delay in milliseconds, `300` by default.
 * @returns The debounced value.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
