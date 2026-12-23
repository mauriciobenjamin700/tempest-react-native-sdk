/**
 * `tempest-react-native-sdk/query` entry.
 */
export { CACHE_TIME, REFETCH_TIME, STALE_TIME } from '../services/query/constants';
export { createQueryClient } from '../services/query/createQueryClient';
export { createQueryKeys, type QueryKeys } from '../services/query/createQueryKeys';
export {
  emptyOffsetPage,
  isCursorPage,
  isOffsetPage,
  type CursorPage,
  type CursorParams,
  type OffsetPage,
  type OffsetParams,
  type PageFetchContext,
} from '../services/query/pagination';
export { hashKey, matchesKey, type QueryKey } from '../services/query/client/hashKey';
export {
  keepPreviousData,
  useQuery,
  type UseQueryOptions,
  type UseQueryResult,
} from '../services/query/client/useQuery';
export { QueryClient } from '../services/query/client/QueryClient';
export {
  focusManager,
  onlineManager,
  type FocusManager,
  type ManagerEventSetup,
  type OnlineManager,
} from '../services/query/client/managers';
export {
  QueryClientProvider,
  useQueryClient,
  type QueryClientProviderProps,
} from '../services/query/client/context';
export { QueryProvider, type QueryProviderProps } from '../services/query/QueryProvider';
export { removeById, upsertById } from '../services/query/optimistic';
export { shouldRetryQuery } from '../services/query/retryPolicy';
export {
  useCursorQuery,
  type UseCursorQueryOptions,
  type UseCursorQueryResult,
} from '../services/query/useCursorQuery';
export {
  useMutation,
  type MutateOptions,
  type UseMutationOptions,
  type UseMutationResult,
} from '../services/query/client/useMutation';
export {
  usePaginatedQuery,
  type UsePaginatedQueryOptions,
  type UsePaginatedQueryResult,
} from '../services/query/usePaginatedQuery';
export {
  type DefaultOptions,
  type FetchQueryOptions,
  type MutationDefaults,
  type QueryDefaults,
  type QueryFilters,
  type QueryFunction,
  type QueryFunctionContext,
  type QueryState,
  type RefetchTrigger,
  type RetryValue,
} from '../services/query/client/types';
export { MissingProviderError } from '../shared/utils/missingProviderError';
