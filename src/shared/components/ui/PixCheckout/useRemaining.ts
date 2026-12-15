import { useEffect, useLayoutEffect, useState } from 'react';

/**
 * Milliseconds left until `deadline`, re-rendering once per second until it
 * reaches zero. `NaN` deadlines return `0` and never tick.
 *
 * The clock is re-read in a layout effect whenever `deadline` changes, so a
 * fresh charge replacing an expired one is measured against the real time
 * before the frame is painted, never against the timestamp frozen when the
 * previous ticker stopped.
 *
 * @param deadline - Epoch milliseconds, or `NaN` for none.
 * @returns Milliseconds remaining, never negative.
 */
export function useRemaining(deadline: number): number {
  const [now, setNow] = useState(() => Date.now());
  const finite = Number.isFinite(deadline);
  const remaining = finite ? Math.max(0, deadline - now) : 0;
  const running = finite && remaining > 0;

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- re-reading the clock before paint on a new deadline is the point (see the JSDoc)
    setNow(Date.now());
  }, [deadline]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  return remaining;
}
