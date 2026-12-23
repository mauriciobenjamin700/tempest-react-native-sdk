import { useCallback, useState } from 'react';

import { isAbortLikeError } from '../http/errors';

/**
 * Whether an error is a cancellation rather than a failure: what
 * {@link isAbortLikeError} of `/http` recognises (`AbortError`,
 * `SessionSupersededError`, `ResumableUploadSupersededError`), plus the
 * `HttpError` of `createHttpClient` flagged `isCancelledError` (named
 * `RequestCancelledError`, so the name check alone misses it). The web SDK has
 * no `createHttpClient`, so it only needs the first rule.
 *
 * @param error - The value handed to the handler.
 * @returns Whether to drop it instead of throwing it.
 */
function isDroppedError(error: unknown): boolean {
  if (isAbortLikeError(error)) return true;
  if (typeof error !== 'object' || error === null) return false;
  return (error as { isCancelledError?: unknown }).isCancelledError === true;
}

/**
 * Hook that propagates errors to the nearest {@link ErrorBoundary}.
 *
 * React error boundaries only catch errors thrown during render. Async errors
 * (failed mutations, websocket failures, etc.) need to be re-thrown in a
 * render pass, which is what the returned function does. A non-`Error` value
 * is wrapped in an `Error`.
 *
 * An abort (an `AbortError`, a `SessionSupersededError`, a
 * `ResumableUploadSupersededError`, or an `HttpError` with
 * `isCancelledError`) is dropped instead of thrown: a request the person
 * called off, or one that belonged to a session that already ended, is not a
 * crash, and escalating it would replace the screen with the boundary's
 * fallback.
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
    if (isDroppedError(error)) return;
    setState(() => {
      throw error instanceof Error ? error : new Error(String(error));
    });
  }, []);
}
