import { useEffect, useRef, useState } from 'react';

/**
 * Returns a value that updates at most once every `delay` ms.
 *
 * Emits on the leading edge and again with the trailing value once the
 * interval passes, where `useDebounce` only emits after a period of
 * stillness. Handy for scroll offsets or gesture values. Same API as the web
 * SDK's `useThrottle`.
 *
 * @param value The fast-changing value.
 * @param delay Minimum interval between emissions, in ms.
 * @returns The throttled value.
 */
export function useThrottle<T>(value: T, delay: number): T {
  const [throttled, setThrottled] = useState(value);
  const lastEmitRef = useRef(0);
  const pendingRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const now = Date.now();
    const elapsed = now - lastEmitRef.current;
    if (elapsed >= delay) {
      lastEmitRef.current = now;
      setThrottled(value);
    } else {
      if (pendingRef.current) clearTimeout(pendingRef.current);
      pendingRef.current = setTimeout(() => {
        lastEmitRef.current = Date.now();
        setThrottled(value);
      }, delay - elapsed);
    }
    return () => {
      if (pendingRef.current) clearTimeout(pendingRef.current);
    };
  }, [value, delay]);

  return throttled;
}
