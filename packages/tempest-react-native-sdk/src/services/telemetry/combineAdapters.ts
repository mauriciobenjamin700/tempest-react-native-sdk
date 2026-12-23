import type { TelemetryAdapter } from './types';

/**
 * Report a failure of one adapter without stopping the others. Development
 * builds log it; release builds stay quiet, since telemetry must never crash
 * the app it observes.
 *
 * @param method - The adapter member that failed.
 * @param error - What it threw or rejected with.
 */
function warnAdapterFailure(method: string, error: unknown): void {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[telemetry] an adapter failed in ${method}`, error);
  }
}

/**
 * Run one call on every adapter, isolating each one.
 *
 * @param adapters - The adapters.
 * @param method - The member name, for the warning.
 * @param call - The call to make on one adapter.
 */
function fanOut(
  adapters: readonly TelemetryAdapter[],
  method: string,
  call: (adapter: TelemetryAdapter) => void
): void {
  for (const adapter of adapters) {
    try {
      call(adapter);
    } catch (error) {
      warnAdapterFailure(method, error);
    }
  }
}

/**
 * Run an optional async member on every adapter in parallel and wait for all
 * of them, whether they resolve, reject or throw synchronously.
 *
 * @param adapters - The adapters.
 * @param method - `init` or `flush`.
 * @returns Resolves once every adapter settled.
 */
async function settleAll(
  adapters: readonly TelemetryAdapter[],
  method: 'init' | 'flush'
): Promise<void> {
  const results = await Promise.allSettled(
    adapters.map(async (adapter) => {
      await adapter[method]?.();
    })
  );
  for (const result of results) {
    if (result.status === 'rejected') warnAdapterFailure(method, result.reason);
  }
}

/**
 * Join several telemetry adapters into one, for the single `adapter` the
 * `TelemetryProvider` takes: errors to the Tempest backend and events to
 * PostHog, for example.
 *
 * Every call goes to every adapter, in the order given. One adapter that
 * throws (or whose `init` / `flush` rejects) does not stop the others and does
 * not reach the caller; in development the failure is logged with
 * `console.warn`. `init` and `flush` run in parallel and resolve once every
 * adapter settled.
 *
 * @param adapters - The adapters to fan out to.
 * @returns One adapter that calls them all.
 *
 * @example
 * <TelemetryProvider
 *   adapter={combineTelemetryAdapters(
 *     createAppErrorTelemetryAdapter({ reporter }),
 *     createPostHogTelemetryAdapter({ posthog })
 *   )}>
 *   {children}
 * </TelemetryProvider>
 */
export function combineTelemetryAdapters(...adapters: TelemetryAdapter[]): TelemetryAdapter {
  const list = [...adapters];
  return {
    init: () => settleAll(list, 'init'),
    identify: (user) => fanOut(list, 'identify', (adapter) => adapter.identify(user)),
    track: (event) => fanOut(list, 'track', (adapter) => adapter.track(event)),
    captureException: (error, context) =>
      fanOut(list, 'captureException', (adapter) => adapter.captureException(error, context)),
    flush: () => settleAll(list, 'flush'),
  };
}
