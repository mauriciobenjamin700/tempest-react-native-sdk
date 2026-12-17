/* eslint-disable react-hooks/refs -- writing at render time is deliberate; an effect would add a staleness window (see the JSDoc) */
import { useRef, type RefObject } from 'react';

/**
 * Keeps a ref pointing at the most recent value it was given.
 *
 * The escape hatch for reading fresh state inside something that must not be
 * re-created when that state changes: an interval, a subscription, a listener
 * registered once on mount. The ref is a stable object whose `current` is
 * always the value of the latest render.
 *
 * The assignment happens during render on purpose: moving it into an effect
 * opens a one-commit window where an effect declared earlier in the same
 * commit reads the previous render's value. List the returned ref in effect
 * dependencies; it is stable, so it never re-runs the effect.
 *
 * Not for holding the previous value: use `usePrevious` for that.
 *
 * Same API as the web SDK's `useLatestRef`.
 *
 * @param value The value to track. Written on every render.
 * @returns A stable ref whose `current` holds the latest `value`.
 */
export function useLatestRef<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
