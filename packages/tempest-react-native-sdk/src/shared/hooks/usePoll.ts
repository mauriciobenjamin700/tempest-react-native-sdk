import { useEffect, useRef, useState } from 'react';

/** Options of {@link usePoll}. Same as the web SDK. */
export interface UsePollOptions<T> {
  interval: number;
  disabled?: boolean;
  stopWhen?: (data: T) => boolean;
  onError?: (error: unknown) => void;
}

/** State and controls returned by {@link usePoll}. */
export interface UsePollResult<T> {
  data: T | null;
  error: unknown;
  loading: boolean;
  stop: () => void;
  start: () => void;
}

interface PollSink<T> {
  read: () => { factory: () => Promise<T>; options: UsePollOptions<T> };
  setData: (data: T) => void;
  setError: (error: unknown) => void;
  setLoading: (loading: boolean) => void;
}

/**
 * Non-React poll loop: one timer, no overlapping calls, a `stopped` flag that
 * the hook flips on unmount, `disabled`, `stopWhen` and `stop()`.
 */
class PollLoop<T> {
  private stopped = true;
  private inFlight = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private sink: PollSink<T> | null = null;

  attach = (sink: PollSink<T>): void => {
    this.sink = sink;
  };

  clear = (): void => {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  };

  tick = async (): Promise<void> => {
    const sink = this.sink;
    if (!sink || this.stopped || this.inFlight) return;
    this.inFlight = true;
    const { factory, options } = sink.read();
    try {
      const next = await factory();
      if (this.stopped) return;
      sink.setData(next);
      sink.setError(null);
      if (options.stopWhen?.(next)) this.stopped = true;
    } catch (caught) {
      if (!this.stopped) {
        sink.setError(caught);
        options.onError?.(caught);
      }
    } finally {
      this.inFlight = false;
      sink.setLoading(false);
      if (!this.stopped) this.timer = setTimeout(() => void this.tick(), sink.read().options.interval);
    }
  };

  begin = (): void => {
    this.stopped = false;
    this.sink?.setLoading(true);
    void this.tick();
  };

  stop = (): void => {
    this.stopped = true;
    this.clear();
  };

  start = (): void => {
    if (!this.stopped) return;
    this.stopped = false;
    void this.tick();
  };
}

/**
 * Polls an async factory every `interval` ms, never overlapping calls. Pause
 * with `disabled`, end with `stopWhen`, or drive it with `stop`/`start`. The
 * latest `factory`, `stopWhen` and `onError` are always used without
 * restarting the loop. Timers only run while the OS lets JS run; pair with
 * `AppState` to pause explicitly in the background.
 *
 * @param factory - Produces the next value.
 * @param options - Interval and controls.
 * @returns The latest data, error, loading flag and controls.
 */
export function usePoll<T>(factory: () => Promise<T>, options: UsePollOptions<T>): UsePollResult<T> {
  const { interval, disabled = false } = options;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState<boolean>(!disabled);
  const [loop] = useState(() => new PollLoop<T>());
  const latest = useRef({ factory, options });

  useEffect(() => {
    latest.current = { factory, options };
  });

  useEffect(() => {
    loop.attach({ read: () => latest.current, setData, setError, setLoading });
    if (disabled) {
      loop.stop();
      return;
    }
    loop.begin();
    return loop.stop;
  }, [interval, disabled, loop]);

  return { data, error, loading, stop: loop.stop, start: loop.start };
}
