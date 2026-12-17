import { useCallback, useState } from 'react';

/**
 * Whether an error is a cancellation rather than a failure: an `AbortError`
 * (fetch/AbortController), or an `HttpError` from `createHttpClient` flagged
 * `isCancelledError` (the caller aborted the request).
 *
 * The web SDK also drops its `SessionSupersededError` and
 * `ResumableUploadSupersededError`; those classes are not ported yet, so any
 * error named like them is treated the same way.
 */
function isAbortLikeError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const candidate = error as { name?: unknown; isCancelledError?: unknown };
  if (candidate.isCancelledError === true) return true;
  return (
    candidate.name === 'AbortError' ||
    candidate.name === 'SessionSupersededError' ||
    candidate.name === 'ResumableUploadSupersededError'
  );
}

/**
 * Hook that propagates errors to the nearest {@link ErrorBoundary}.
 *
 * React error boundaries only catch errors thrown during render. Async errors
 * (failed mutations, websocket failures, etc.) need to be re-thrown in a
 * render pass, which is what the returned function does. A non-`Error` value
 * is wrapped in an `Error`.
 *
 * An abort (an `AbortError`, or an `HttpError` with `isCancelledError`) is
 * dropped instead of thrown: a request the person called off is not a crash,
 * and escalating it would replace the screen with the boundary's fallback.
 *
 * @returns A stable function that throws its argument in the next render.
 *
 * @example
 * const throwError = useErrorHandler();
 * useEffect(() => {
 *   load().catch(throwError);
 * }, [throwError]);
 */
export function useErrorHandler(): (error: unknown) => void {
  const [, setState] = useState<Error | null>(null);
  return useCallback((error: unknown) => {
    if (isAbortLikeError(error)) return;
    setState(() => {
      throw error instanceof Error ? error : new Error(String(error));
    });
  }, []);
}
