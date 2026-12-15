import { useEffect, useState } from 'react';

/**
 * Milliseconds left until `deadline`, re-rendering once per second until it
 * reaches zero. `NaN` deadlines return `0` and never tick.
 *
 * @param deadline - Epoch milliseconds, or `NaN` for none.
 * @returns Milliseconds remaining, never negative.
 */
export function useRemaining(deadline: number): number {
  const [now, setNow] = useState(() => Date.now());
  const finite = Number.isFinite(deadline);
  const remaining = finite ? Math.max(0, deadline - now) : 0;
  const running = finite && remaining > 0;

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  return remaining;
}
