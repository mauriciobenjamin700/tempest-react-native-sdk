import { useCallback, useMemo, useState } from 'react';

/** Bounds accepted by {@link useCounter}. */
export interface UseCounterOptions {
  min?: number;
  max?: number;
}

/** Handlers returned by {@link useCounter}. */
export interface CounterHandlers {
  increment: () => void;
  decrement: () => void;
  set: (value: number) => void;
  reset: () => void;
}

function clamp(value: number, min: number | undefined, max: number | undefined): number {
  let next = value;
  if (typeof min === 'number') next = Math.max(min, next);
  if (typeof max === 'number') next = Math.min(max, next);
  return next;
}

/**
 * Numeric counter clamped to an optional `[min, max]` range.
 *
 * The initial value, every `set` and `reset` are clamped too. Same API as the
 * web SDK's `useCounter`.
 *
 * @param initial Initial value, `0` by default.
 * @param options Optional `min` / `max` bounds.
 * @returns Tuple `[count, { increment, decrement, set, reset }]`.
 */
export function useCounter(
  initial = 0,
  options: UseCounterOptions = {}
): [number, CounterHandlers] {
  const { min, max } = options;
  const [count, setCount] = useState(() => clamp(initial, min, max));

  const increment = useCallback(
    () => setCount((current) => clamp(current + 1, min, max)),
    [min, max]
  );
  const decrement = useCallback(
    () => setCount((current) => clamp(current - 1, min, max)),
    [min, max]
  );
  const set = useCallback(
    (value: number) => setCount(clamp(value, min, max)),
    [min, max]
  );
  const reset = useCallback(
    () => setCount(clamp(initial, min, max)),
    [initial, min, max]
  );

  const handlers = useMemo<CounterHandlers>(
    () => ({ increment, decrement, set, reset }),
    [increment, decrement, set, reset]
  );

  return [count, handlers];
}
