import { useCallback, useState } from 'react';

import { useInterval } from './useInterval';

/** Options for {@link useCountdown}. */
export interface UseCountdownOptions {
  /**
   * How often the remaining time is recomputed, in ms. `1000` by default;
   * drop it to ~50 to drive a progress bar.
   */
  tickMs?: number;
}

/**
 * Counts down the time left on a window that started at a known instant.
 *
 * The remaining time is recomputed from `Date.now()` on every tick, so a
 * throttled JS thread, an app that went to the background or a drifting
 * timer cannot make it disagree with the clock, and a remount resumes
 * instead of restarting. The interval stops at zero.
 *
 * Same API as the web SDK's `useCountdown`.
 *
 * @param durationMs Length of the window.
 * @param startedAt Epoch ms the window opened.
 * @param options Tick cadence.
 * @returns Milliseconds remaining, never below `0`.
 */
export function useCountdown(
  durationMs: number,
  startedAt: number,
  options: UseCountdownOptions = {}
): number {
  const { tickMs = 1000 } = options;

  const compute = useCallback(
    () => Math.max(0, durationMs - (Date.now() - startedAt)),
    [durationMs, startedAt]
  );

  const [remaining, setRemaining] = useState(compute);
  const [computedFor, setComputedFor] = useState(() => compute);

  if (computedFor !== compute) {
    setComputedFor(() => compute);
    setRemaining(compute());
  }

  useInterval(() => setRemaining(compute()), remaining > 0 ? tickMs : null);

  return remaining;
}
