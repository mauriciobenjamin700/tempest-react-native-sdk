import { useCallback, useState } from 'react';

import { useLatestRef } from '../../../shared/hooks/useLatestRef';

import { useQueryClient } from './context';
import { runWithRetry } from './QueryClient';
import type { RetryValue } from './types';

/** Options of `useMutation`, TanStack Query style. */
export interface UseMutationOptions<TData, TVariables, TContext = unknown> {
  mutationFn: (variables: TVariables) => Promise<TData> | TData;
  onMutate?: (variables: TVariables) => Promise<TContext> | TContext;
  onSuccess?: (data: TData, variables: TVariables, context: TContext | undefined) => unknown;
  onError?: (error: Error, variables: TVariables, context: TContext | undefined) => unknown;
  onSettled?: (data: TData | undefined, error: Error | null, variables: TVariables, context: TContext | undefined) => unknown;
  retry?: RetryValue;
  retryDelay?: number | ((attempt: number) => number);
}

/** Per-call callbacks of `mutate`. */
export interface MutateOptions<TData, TVariables> {
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: Error, variables: TVariables) => void;
  onSettled?: (data: TData | undefined, error: Error | null, variables: TVariables) => void;
}

/** What `useMutation` returns. */
export interface UseMutationResult<TData, TVariables> {
  mutate: (variables: TVariables, options?: MutateOptions<TData, TVariables>) => void;
  mutateAsync: (variables: TVariables) => Promise<TData>;
  reset: () => void;
  data: TData | undefined;
  error: Error | null;
  variables: TVariables | undefined;
  status: 'idle' | 'pending' | 'success' | 'error';
  isIdle: boolean;
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
}

interface MutationState<TData, TVariables> {
  data: TData | undefined;
  error: Error | null;
  variables: TVariables | undefined;
  status: 'idle' | 'pending' | 'success' | 'error';
}

const toError = (error: unknown): Error => (error instanceof Error ? error : new Error(String(error)));

/**
 * Runs a write with lifecycle callbacks (`onMutate` -> `onSuccess`/`onError`
 * -> `onSettled`), the TanStack Query contract. Retries default to the
 * client's `defaultOptions.mutations.retry` (0 with `createQueryClient`).
 *
 * `mutate` and `mutateAsync` keep their identity across renders and always run
 * the latest options, so they are safe in effect and memo dependencies.
 *
 * `onError` runs only when `onMutate` or `mutationFn` fails. Once `mutationFn`
 * resolved, the write happened: an error thrown by `onSuccess` or `onSettled`
 * does not call `onError`, `onSettled` still runs exactly once, and the error
 * rejects `mutateAsync` and becomes the mutation's `error` (#93).
 *
 * When `onMutate` or `mutationFn` fails, `onError` and then `onSettled` run,
 * each guarded: an error thrown by `onError` does not skip `onSettled`, and
 * the first callback error (otherwise the mutation error) is both what
 * rejects `mutateAsync` and the mutation's `error`.
 *
 * The options are read through a ref written during render, so a child
 * effect calling `mutate` in the same commit already runs the new options.
 *
 * @param options - Mutation function and callbacks.
 * @returns State plus `mutate`/`mutateAsync`/`reset`.
 */
export function useMutation<TData = unknown, TVariables = void, TContext = unknown>(
  options: UseMutationOptions<TData, TVariables, TContext>
): UseMutationResult<TData, TVariables> {
  const client = useQueryClient();
  const [state, setState] = useState<MutationState<TData, TVariables>>({
    data: undefined,
    error: null,
    variables: undefined,
    status: 'idle',
  });

  const optionsRef = useLatestRef(options);

  const mutateAsync = useCallback(
    async (variables: TVariables): Promise<TData> => {
      const current = optionsRef.current;
      const defaults = client.defaultOptions.mutations ?? {};
      setState({ data: undefined, error: null, variables, status: 'pending' });
      let context: TContext | undefined;
      let data: TData;
      try {
        context = await current.onMutate?.(variables);
        data = await runWithRetry(
          () => current.mutationFn(variables),
          current.retry ?? defaults.retry ?? 0,
          current.retryDelay ?? defaults.retryDelay
        );
      } catch (raw) {
        const error = toError(raw);
        let failure: Error = error;
        let callbackFailed = false;
        try {
          await current.onError?.(error, variables, context);
        } catch (callbackRaw) {
          failure = toError(callbackRaw);
          callbackFailed = true;
        }
        try {
          await current.onSettled?.(undefined, error, variables, context);
        } catch (callbackRaw) {
          if (!callbackFailed) failure = toError(callbackRaw);
        }
        setState({ data: undefined, error: failure, variables, status: 'error' });
        throw failure;
      }
      let callbackError: Error | null = null;
      try {
        await current.onSuccess?.(data, variables, context);
      } catch (raw) {
        callbackError = toError(raw);
      }
      try {
        await current.onSettled?.(data, null, variables, context);
      } catch (raw) {
        callbackError ??= toError(raw);
      }
      if (callbackError) {
        setState({ data: undefined, error: callbackError, variables, status: 'error' });
        throw callbackError;
      }
      setState({ data, error: null, variables, status: 'success' });
      return data;
    },
    [client, optionsRef]
  );

  const reset = useCallback(() => setState({ data: undefined, error: null, variables: undefined, status: 'idle' }), []);

  const mutate = useCallback(
    (variables: TVariables, callbacks?: MutateOptions<TData, TVariables>): void => {
      mutateAsync(variables).then(
        (data) => {
          callbacks?.onSuccess?.(data, variables);
          callbacks?.onSettled?.(data, null, variables);
        },
        (error: Error) => {
          callbacks?.onError?.(error, variables);
          callbacks?.onSettled?.(undefined, error, variables);
        }
      );
    },
    [mutateAsync]
  );

  return {
    mutate,
    mutateAsync,
    reset,
    ...state,
    isIdle: state.status === 'idle',
    isPending: state.status === 'pending',
    isSuccess: state.status === 'success',
    isError: state.status === 'error',
  };
}
