import { lazy, type ComponentType } from 'react';

type AnyComponent = ComponentType<any>;

/** Options of {@link lazyWithRetry}. */
export interface LazyWithRetryOptions {
  /** Total attempts, the first included. Default: 3. */
  retries?: number;
  /** Delay before the second attempt, doubled each time, in ms. Default: 400. */
  initialDelay?: number;
  /**
   * Accepted for API parity and ignored on Android/iOS, where there is no page
   * to reload; on web it reloads the page after the last failure. Default: true.
   */
  reloadOnFinalFailure?: boolean;
}

/** A `React.lazy` component that can also be loaded ahead of render. */
export type PreloadableLazy<T extends AnyComponent> = ReturnType<typeof lazy<T>> & {
  /** Start (or join) the load without rendering. */
  preload: () => Promise<{ default: T }>;
};

/**
 * `React.lazy` with retries and exponential backoff, plus `preload()`. Same
 * options as the web SDK. A failed load is forgotten by `preload()`, so the
 * next `preload()` tries again. The rendered component is not reset:
 * `React.lazy` caches the final rejection in its own payload, so an error
 * boundary that re-renders the same component rethrows that error without a
 * new attempt. To retry after the final failure, create a new
 * `lazyWithRetry` component (e.g. keyed by the boundary's reset count).
 *
 * Native divergence: `reloadOnFinalFailure` only acts on web (there is no
 * page to reload in an app); on Android/iOS the last error reaches the
 * nearest error boundary.
 *
 * @param factory - The dynamic `import()`.
 * @param options - Retry configuration.
 * @returns The lazy component with `preload`.
 */
export function lazyWithRetry<T extends AnyComponent>(
  factory: () => Promise<{ default: T }>,
  options: LazyWithRetryOptions = {}
): PreloadableLazy<T> {
  const { retries = 3, initialDelay = 400, reloadOnFinalFailure = true } = options;

  async function load(attempt = 1): Promise<{ default: T }> {
    try {
      return await factory();
    } catch (error) {
      if (attempt >= retries) {
        const location = (globalThis as { location?: { reload?: () => void } }).location;
        if (reloadOnFinalFailure && typeof location?.reload === 'function') location.reload();
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, initialDelay * 2 ** (attempt - 1)));
      return load(attempt + 1);
    }
  }

  let pending: Promise<{ default: T }> | null = null;

  function loadOnce(): Promise<{ default: T }> {
    if (!pending) {
      pending = load();
      pending.catch(() => {
        pending = null;
      });
    }
    return pending;
  }

  const component = lazy(loadOnce) as PreloadableLazy<T>;
  component.preload = loadOnce;
  return component;
}
