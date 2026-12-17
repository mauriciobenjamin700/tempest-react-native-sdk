import { useCallback, useState } from 'react';

/**
 * Tracks whether the current image `source` has failed to load.
 *
 * The failure state is cleared during render (rather than in an effect)
 * whenever `source` changes, so switching to a new source — or returning to one
 * that failed earlier — always gets a fresh load attempt.
 *
 * @param source Current image URI or source string.
 * @returns Tuple `[failed, markFailed]` for the active `source`.
 */
export function useSourceFailure(
  source: string | undefined
): [failed: boolean, markFailed: () => void] {
  const [failed, setFailed] = useState(false);
  const [trackedSource, setTrackedSource] = useState(source);

  if (trackedSource !== source) {
    setTrackedSource(source);
    setFailed(false);
  }

  const markFailed = useCallback(() => setFailed(true), []);

  return [failed, markFailed];
}
