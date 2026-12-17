import type { TelemetryAdapter, TelemetryEvent, TelemetryUser } from './types';

/**
 * Minimal subset of a PostHog client used by the adapter: `posthog-react-native`
 * on native, `posthog-js` on web, or a stub in tests. Not bundled.
 */
export interface PostHogLike {
  init?: (apiKey: string, options?: Record<string, unknown>) => void;
  identify: (distinctId: string, properties?: Record<string, unknown>) => void;
  capture: (eventName: string, properties?: Record<string, unknown>) => void;
  captureException?: (error: unknown, properties?: Record<string, unknown>) => void;
  reset?: () => void;
}

/** Options of {@link createPostHogTelemetryAdapter}. */
export interface CreatePostHogTelemetryAdapterOptions {
  /** The PostHog client. Required. */
  posthog: PostHogLike;
  /** Project API key + options. When provided, mount calls `posthog.init(apiKey, options)`. */
  init?: { apiKey: string; options?: Record<string, unknown> };
}

function userToProperties(user: TelemetryUser): Record<string, unknown> {
  const { email, name, traits } = user;
  return {
    ...(email !== undefined ? { email } : null),
    ...(name !== undefined ? { name } : null),
    ...(traits ?? null),
  };
}

/**
 * Build a {@link TelemetryAdapter} backed by a caller-supplied PostHog client.
 *
 * Mapping: `identify(user)` → `posthog.identify(user.id, traits)` (or
 * `reset()` for `null`; a user without `id` is ignored), `track` → `capture`,
 * `captureException` → `captureException` when the client has it, otherwise a
 * `$exception` event. `posthog-react-native` is initialised by its constructor,
 * so on native usually omit `init`.
 */
export function createPostHogTelemetryAdapter(
  options: CreatePostHogTelemetryAdapterOptions
): TelemetryAdapter {
  const { posthog, init } = options;

  return {
    init() {
      if (init && posthog.init) {
        posthog.init(init.apiKey, init.options);
      }
    },
    identify(user: TelemetryUser | null) {
      if (user === null) {
        posthog.reset?.();
        return;
      }
      if (user.id === undefined) return;
      posthog.identify(user.id, userToProperties(user));
    },
    track(event: TelemetryEvent) {
      posthog.capture(event.name, event.properties);
    },
    captureException(error: unknown, context?: Record<string, unknown>) {
      if (posthog.captureException) {
        posthog.captureException(error, context);
        return;
      }
      const err = error instanceof Error ? error : new Error(String(error));
      posthog.capture('$exception', {
        $exception_message: err.message,
        $exception_type: err.name,
        $exception_stack_trace_raw: err.stack,
        ...context,
      });
    },
  };
}
