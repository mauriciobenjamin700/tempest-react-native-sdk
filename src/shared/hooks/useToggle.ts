import { useCallback, useMemo, useState } from 'react';

/** Helpers returned by {@link useToggle}. */
export interface ToggleHelpers {
  toggle: () => void;
  setTrue: () => void;
  setFalse: () => void;
  set: (next: boolean) => void;
}

/**
 * Boolean state with `toggle` / `setTrue` / `setFalse` / `set` helpers.
 *
 * Same API as the web SDK's `useToggle`; the helpers object is memoized so it
 * can be passed to children without breaking memoization.
 *
 * @param initial Initial value, `false` by default.
 * @returns Tuple `[value, helpers]`.
 */
export function useToggle(initial = false): [boolean, ToggleHelpers] {
  const [value, setValue] = useState(initial);

  const toggle = useCallback(() => setValue((current) => !current), []);
  const setTrue = useCallback(() => setValue(true), []);
  const setFalse = useCallback(() => setValue(false), []);
  const set = useCallback((next: boolean) => setValue(next), []);

  const helpers = useMemo<ToggleHelpers>(
    () => ({ toggle, setTrue, setFalse, set }),
    [toggle, setTrue, setFalse, set]
  );

  return [value, helpers];
}
