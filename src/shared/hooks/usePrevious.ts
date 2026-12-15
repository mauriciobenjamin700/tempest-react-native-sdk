/* eslint-disable react-hooks/refs -- returning the last commit's value IS this hook's contract */
import { useEffect, useRef } from 'react';

/**
 * Returns the value from the previous render, or `undefined` on the first.
 *
 * The ref is written in an effect, so during render it still holds the value
 * of the previous commit. Same API as the web SDK's `usePrevious`.
 *
 * @param value The current value.
 * @returns The value of the previous commit.
 */
export function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref.current;
}
