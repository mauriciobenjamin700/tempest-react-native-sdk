import { useCallback, useState } from 'react';

/** Value returned by {@link usePagination}. */
export interface UsePaginationResult {
  page: number;
  size: number;
  setPage: (page: number) => void;
  setSize: (size: number) => void;
  reset: () => void;
}

/**
 * Page / size state for paginated lists. `reset` goes back to page 1 without
 * touching the page size.
 *
 * Same API as the web SDK's `usePagination`.
 *
 * @param initialPage Starting page, `1` by default.
 * @param initialSize Starting page size, `50` by default.
 * @returns Pagination state and setters.
 */
export function usePagination(initialPage = 1, initialSize = 50): UsePaginationResult {
  const [page, setPage] = useState(initialPage);
  const [size, setSize] = useState(initialSize);

  const reset = useCallback(() => setPage(1), []);

  return { page, size, setPage, setSize, reset };
}
