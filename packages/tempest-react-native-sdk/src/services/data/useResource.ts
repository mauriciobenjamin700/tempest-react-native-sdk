import {
  useMutation,
  type UseMutationOptions,
  type UseMutationResult,
} from '../query/client/useMutation';
import { useQuery, type UseQueryOptions, type UseQueryResult } from '../query/client/useQuery';
import { useQueryClient } from '../query/client/context';
import { type QueryClient } from '../query/client/QueryClient';
import { type OffsetPage } from '../query/pagination';

import { deleteEach, type DeleteManyResult, type GetListParams } from './createDataProvider';
import { useDataProvider } from './TempestDataProvider';

/** Options of `useList`. */
export type UseListOptions<T> = Omit<UseQueryOptions<OffsetPage<T>>, 'queryKey' | 'queryFn'>;

/** Options of `useOne`. */
export type UseOneOptions<T> = Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'>;

/**
 * Cache key of a resource list (`["data", resource, "list", params?]`).
 *
 * @param resource - The resource.
 * @param params - List params; omitted for the prefix of every list.
 * @returns The key.
 */
export function listQueryKey(resource: string, params?: GetListParams): unknown[] {
  return params === undefined ? ['data', resource, 'list'] : ['data', resource, 'list', params];
}

/**
 * Cache key of one record (`["data", resource, "one", id]`).
 *
 * @param resource - The resource.
 * @param id - The record id.
 * @returns The key.
 */
export function oneQueryKey(resource: string, id: string | number | null | undefined): unknown[] {
  return ['data', resource, 'one', id];
}

/**
 * Lists a resource through the `DataProvider`.
 *
 * @param resource - The resource.
 * @param params - Pagination, sort and filters.
 * @param options - `useQuery` options.
 * @returns The query.
 */
export function useList<T>(resource: string, params?: GetListParams, options?: UseListOptions<T>): UseQueryResult<OffsetPage<T>> {
  const provider = useDataProvider();
  return useQuery<OffsetPage<T>>({
    queryKey: listQueryKey(resource, params),
    queryFn: () => provider.getList<T>(resource, params),
    ...options,
  });
}

/**
 * Reads one record; disabled while `id` is `null`/`undefined`.
 *
 * @param resource - The resource.
 * @param id - The record id.
 * @param options - `useQuery` options.
 * @returns The query.
 */
export function useOne<T>(resource: string, id: string | number | null | undefined, options?: UseOneOptions<T>): UseQueryResult<T> {
  const provider = useDataProvider();
  const { enabled, ...rest } = options ?? {};
  return useQuery<T>({
    queryKey: oneQueryKey(resource, id),
    queryFn: () => provider.getOne<T>(resource, id as string | number),
    enabled: id != null && (enabled ?? true),
    ...rest,
  });
}

/**
 * Drops a deleted record's {@link oneQueryKey} so no screen reads it back as
 * live, then refetches it for the `useOne` still mounted on it.
 *
 * `removeQueries` alone resets an observed key to the empty `pending` state
 * and, by design of the SDK `QueryClient`, never refetches it, so a detail
 * screen that stays mounted after the delete would spin forever. The exact
 * `invalidateQueries` that follows only reaches the key when an enabled
 * observer kept it in the cache: that `useOne` asks the backend again and
 * settles on what it answers (usually a 404 as `error`, with `data`
 * `undefined`). An unobserved key is gone and costs no request; a disabled
 * `useOne` stays empty.
 *
 * @param client - The query client.
 * @param resource - The resource.
 * @param id - The deleted record id.
 */
function dropDeletedRecord(client: QueryClient, resource: string, id: string | number): void {
  const queryKey = oneQueryKey(resource, id);
  client.removeQueries({ queryKey, exact: true });
  void client.invalidateQueries({ queryKey, exact: true });
}

/** Options of `useCreate`. */
export type UseCreateOptions<T> = Omit<UseMutationOptions<T, unknown>, 'mutationFn'>;

/** Variables of `useUpdate`. */
export interface UpdateVariables {
  id: string | number;
  data: unknown;
}

/** Options of `useUpdate`. */
export type UseUpdateOptions<T> = Omit<UseMutationOptions<T, UpdateVariables>, 'mutationFn'>;

/** Options of `useDelete`. */
export type UseDeleteOptions<T> = Omit<UseMutationOptions<T, string | number>, 'mutationFn'>;

/** Options of `useDeleteMany`. */
export type UseDeleteManyOptions<T> = Omit<UseMutationOptions<DeleteManyResult<T>, (string | number)[]>, 'mutationFn'>;

/**
 * Creates a record and invalidates the resource lists.
 *
 * @param resource - The resource.
 * @param options - `useMutation` options.
 * @returns The mutation.
 */
export function useCreate<T>(resource: string, options?: UseCreateOptions<T>): UseMutationResult<T, unknown> {
  const provider = useDataProvider();
  const client = useQueryClient();
  const { onSuccess, ...rest } = options ?? {};
  return useMutation<T, unknown>({
    ...rest,
    mutationFn: (data) => provider.create<T>(resource, data),
    onSuccess: (...args) => {
      void client.invalidateQueries({ queryKey: listQueryKey(resource) });
      return onSuccess?.(...args);
    },
  });
}

/**
 * Updates a record and invalidates the lists and that record.
 *
 * @param resource - The resource.
 * @param options - `useMutation` options.
 * @returns The mutation.
 */
export function useUpdate<T>(resource: string, options?: UseUpdateOptions<T>): UseMutationResult<T, UpdateVariables> {
  const provider = useDataProvider();
  const client = useQueryClient();
  const { onSuccess, ...rest } = options ?? {};
  return useMutation<T, UpdateVariables>({
    ...rest,
    mutationFn: ({ id, data }) => provider.update<T>(resource, id, data),
    onSuccess: (...args) => {
      void client.invalidateQueries({ queryKey: listQueryKey(resource) });
      void client.invalidateQueries({ queryKey: oneQueryKey(resource, args[1].id) });
      return onSuccess?.(...args);
    },
  });
}

/**
 * Deletes a record, invalidates the resource lists and drops the record's
 * {@link oneQueryKey} from the cache, so no screen reads it back as live.
 *
 * A `useOne` still mounted (and enabled) for the deleted id refetches it and
 * settles on the backend's answer — usually a 404 surfaced as `error`, with
 * `data` `undefined` — instead of staying `pending`.
 *
 * @param resource - The resource.
 * @param options - `useMutation` options.
 * @returns The mutation.
 */
export function useDelete<T>(resource: string, options?: UseDeleteOptions<T>): UseMutationResult<T, string | number> {
  const provider = useDataProvider();
  const client = useQueryClient();
  const { onSuccess, ...rest } = options ?? {};
  return useMutation<T, string | number>({
    ...rest,
    mutationFn: (id) => provider.deleteOne<T>(resource, id),
    onSuccess: (...args) => {
      dropDeletedRecord(client, resource, args[1]);
      void client.invalidateQueries({ queryKey: listQueryKey(resource) });
      return onSuccess?.(...args);
    },
  });
}

/**
 * Deletes several records (provider `deleteMany`, or one by one), invalidates
 * the resource lists and drops the {@link oneQueryKey} of every record that was
 * deleted. Partial failures come back in the result, and their records stay
 * cached.
 *
 * A `useOne` still mounted (and enabled) for one of the deleted ids refetches
 * it and settles on the backend's answer — usually a 404 surfaced as `error`,
 * with `data` `undefined` — instead of staying `pending`.
 *
 * @param resource - The resource.
 * @param options - `useMutation` options.
 * @returns The mutation.
 */
export function useDeleteMany<T>(
  resource: string,
  options?: UseDeleteManyOptions<T>
): UseMutationResult<DeleteManyResult<T>, (string | number)[]> {
  const provider = useDataProvider();
  const client = useQueryClient();
  const { onSuccess, ...rest } = options ?? {};
  return useMutation<DeleteManyResult<T>, (string | number)[]>({
    ...rest,
    mutationFn: (ids) => (provider.deleteMany ? provider.deleteMany<T>(resource, ids) : deleteEach<T>(provider, resource, ids)),
    onSuccess: (...args) => {
      for (const { id } of args[0].deleted) {
        dropDeletedRecord(client, resource, id);
      }
      void client.invalidateQueries({ queryKey: listQueryKey(resource) });
      return onSuccess?.(...args);
    },
  });
}
