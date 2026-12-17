import { useCallback, useEffect, useRef, useState } from 'react';

import { useLatestRef } from './useLatestRef';

/** Lifecycle of a {@link useAsync} call. */
export type AsyncStatus = 'idle' | 'pending' | 'success' | 'error';

/** Value returned by {@link useAsync}. */
export interface UseAsyncResult<T> {
  status: AsyncStatus;
  data: T | undefined;
  error: unknown;
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  /** Triggers the async function. Resolves with the new data or rejects. */
  run: () => Promise<T>;
  /** Resets the state back to `idle` and discards any in-flight run. */
  reset: () => void;
}

interface AsyncState<T> {
  status: AsyncStatus;
  data: T | undefined;
  error: unknown;
}

/**
 * Runs an async function and tracks its `idle / pending / success / error`
 * state.
 *
 * Results of stale runs (an older call finishing after a newer one, or a run
 * finishing after `reset()` or unmount) are discarded. With `immediate: true`
 * the function runs on mount and whenever `deps` change; its rejection is
 * captured in state instead of surfacing as an unhandled rejection.
 *
 * Same API as the web SDK's `useAsync`. For cached server data prefer a query
 * library; this is the minimal one-shot primitive.
 *
 * @param asyncFn The function to run. The latest closure is always used.
 * @param deps Re-run triggers when `immediate` is on.
 * @param options `immediate` (default `false`).
 * @returns The state plus `run` and `reset`.
 */
export function useAsync<T>(
  asyncFn: () => Promise<T>,
  deps: readonly unknown[] = [],
  options: { immediate?: boolean } = {}
): UseAsyncResult<T> {
  const { immediate = false } = options;
  const [state, setState] = useState<AsyncState<T>>({
    status: 'idle',
    data: undefined,
    error: undefined,
  });
  const fnRef = useLatestRef(asyncFn);
  const callIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const run = useCallback(async (): Promise<T> => {
    const callId = ++callIdRef.current;
    setState((current) => ({ ...current, status: 'pending', error: undefined }));
    try {
      const data = await fnRef.current();
      if (mountedRef.current && callIdRef.current === callId) {
        setState({ status: 'success', data, error: undefined });
      }
      return data;
    } catch (error) {
      if (mountedRef.current && callIdRef.current === callId) {
        setState({ status: 'error', data: undefined, error });
      }
      throw error;
    }
  }, [fnRef]);

  const reset = useCallback(() => {
    callIdRef.current++;
    setState({ status: 'idle', data: undefined, error: undefined });
  }, []);

  useEffect(() => {
    if (!immediate) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starting the run is the external sync this effect exists for
    run().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [immediate, ...deps]);

  return {
    status: state.status,
    data: state.data,
    error: state.error,
    isPending: state.status === 'pending',
    isSuccess: state.status === 'success',
    isError: state.status === 'error',
    run,
    reset,
  };
}
