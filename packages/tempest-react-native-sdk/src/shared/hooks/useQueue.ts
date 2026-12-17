import { useCallback, useMemo, useState } from 'react';

/** Options for {@link useQueue}. */
export interface UseQueueOptions<T> {
  initialValues?: T[];
  limit?: number;
}

/** Value returned by {@link useQueue}. */
export interface UseQueueResult<T> {
  /** Items currently held within the queue (up to `limit`). */
  queue: T[];
  /** Appends items; overflow beyond `limit` is held back, not dropped. */
  add: (...items: T[]) => void;
  /** Replaces the held queue via a mapper over the current held items. */
  update: (fn: (state: T[]) => T[]) => void;
  /** Drops the visible items, letting held-back overflow surface. */
  cleanQueue: () => void;
  /** Number of visible items. */
  size: number;
}

interface QueueState<T> {
  queue: T[];
  overflow: T[];
}

function split<T>(all: T[], limit: number): QueueState<T> {
  return { queue: all.slice(0, limit), overflow: all.slice(limit) };
}

/**
 * FIFO queue with an optional `limit`.
 *
 * Items beyond `limit` wait in an internal overflow buffer and surface into
 * `queue` as room frees up (after `cleanQueue` or an `update` that shrinks
 * it). Same API as the web SDK's `useQueue`, which loosely mirrors Mantine's.
 *
 * @param options `initialValues` and `limit` (`Infinity` by default).
 * @returns `{ queue, add, update, cleanQueue, size }`.
 */
export function useQueue<T>(options: UseQueueOptions<T> = {}): UseQueueResult<T> {
  const { initialValues = [], limit = Infinity } = options;
  const [state, setState] = useState<QueueState<T>>(() => split(initialValues, limit));

  const add = useCallback(
    (...items: T[]) => {
      setState((current) => split([...current.queue, ...current.overflow, ...items], limit));
    },
    [limit]
  );

  const update = useCallback(
    (fn: (queueState: T[]) => T[]) => {
      setState((current) => split([...fn(current.queue), ...current.overflow], limit));
    },
    [limit]
  );

  const cleanQueue = useCallback(() => {
    setState((current) => split(current.overflow, limit));
  }, [limit]);

  return useMemo<UseQueueResult<T>>(
    () => ({ queue: state.queue, add, update, cleanQueue, size: state.queue.length }),
    [state.queue, add, update, cleanQueue]
  );
}
