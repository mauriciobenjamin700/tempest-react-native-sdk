import { useCallback, useState } from 'react';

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

  const mutateAsync = async (variables: TVariables): Promise<TData> => {
    const defaults = client.defaultOptions.mutations ?? {};
    setState({ data: undefined, error: null, variables, status: 'pending' });
    let context: TContext | undefined;
    try {
      context = await options.onMutate?.(variables);
      const data = await runWithRetry(
        () => options.mutationFn(variables),
        options.retry ?? defaults.retry ?? 0,
        options.retryDelay ?? defaults.retryDelay
      );
      await options.onSuccess?.(data, variables, context);
      await options.onSettled?.(data, null, variables, context);
      setState({ data, error: null, variables, status: 'success' });
      return data;
    } catch (raw) {
      const error = toError(raw);
      await options.onError?.(error, variables, context);
      await options.onSettled?.(undefined, error, variables, context);
      setState({ data: undefined, error, variables, status: 'error' });
      throw error;
    }
  };

  const reset = useCallback(() => setState({ data: undefined, error: null, variables: undefined, status: 'idle' }), []);

  return {
    mutate: (variables, callbacks) => {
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
    mutateAsync,
    reset,
    ...state,
    isIdle: state.status === 'idle',
    isPending: state.status === 'pending',
    isSuccess: state.status === 'success',
    isError: state.status === 'error',
  };
}
