import { isApiError, isRetriableStatus } from '@/services/http';

const MAX_RETRIES = 1;

/**
 * Default `retry` of `createQueryClient`: one retry, and only for errors that
 * can succeed on a second try (network failures, 408/425/429/5xx). A 4xx
 * `ApiError` fails immediately.
 *
 * @param failureCount - Failures so far.
 * @param error - The last error.
 * @returns Whether to retry.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount > MAX_RETRIES) return false;
  if (!isApiError(error)) return true;
  return isRetriableStatus(error.status);
}
