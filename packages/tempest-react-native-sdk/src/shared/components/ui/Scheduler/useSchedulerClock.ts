import { useEffect, useState } from 'react';

const TICK_MS = 60_000;

/**
 * The instant the current-time line points at: `now` when given (tests and
 * demos pin it, and no timer runs then), otherwise a clock that ticks every
 * minute while the line is shown.
 *
 * @param now - Fixed "now", if any.
 * @param enabled - Whether the line is drawn.
 * @returns The reference instant.
 */
export function useSchedulerClock(now: Date | undefined, enabled: boolean): Date {
  const [clock, setClock] = useState<Date>(() => now ?? new Date());

  useEffect(() => {
    if (now || !enabled) return;
    const id = setInterval(() => setClock(new Date()), TICK_MS);
    return () => clearInterval(id);
  }, [now, enabled]);

  return now ?? clock;
}
