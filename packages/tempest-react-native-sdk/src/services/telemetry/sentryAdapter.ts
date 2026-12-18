import type { TelemetryAdapter, TelemetryEvent, TelemetryUser } from './types';

/**
 * Minimal subset of the Sentry SDK used by the adapter. On native pass
 * `@sentry/react-native` (same surface as `@sentry/browser` for these calls),
 * or a stub in tests. The SDK does not depend on Sentry.
 */
export interface SentryLike {
  init?: (options: Record<string, unknown>) => void;
  setUser: (user: Record<string, unknown> | null) => void;
  addBreadcrumb: (breadcrumb: {
    category?: string;
    message?: string;
    level?: string;
    data?: Record<string, unknown>;
  }) => void;
  captureException: (
    error: unknown,
    hint?: { extra?: Record<string, unknown>; contexts?: Record<string, unknown> }
  ) => void;
  flush?: (timeout?: number) => Promise<boolean>;
}

/** Options of {@link createSentryTelemetryAdapter}. */
export interface CreateSentryTelemetryAdapterOptions {
  /** The Sentry SDK namespace. Required. */
  sentry: SentryLike;
  /** Optional init payload, passed verbatim to `Sentry.init` when the provider mounts. */
  initOptions?: Record<string, unknown>;
  /** Flush timeout in ms (default `2000`). */
  flushTimeout?: number;
  /** Breadcrumb category for `track` events (default `"app"`). */
  breadcrumbCategory?: string;
}

function userToSentry(user: TelemetryUser | null): Record<string, unknown> | null {
  if (user === null) return null;
  const { id, email, name, traits } = user;
  return {
    ...(id !== undefined ? { id } : null),
    ...(email !== undefined ? { email } : null),
    ...(name !== undefined ? { username: name } : null),
    ...(traits ?? null),
  };
}

/**
 * Build a {@link TelemetryAdapter} backed by a caller-supplied Sentry SDK.
 *
 * Mapping: `identify` → `setUser` (`name` becomes `username`), `track` →
 * `addBreadcrumb`, `captureException` → `captureException(err, { extra })`,
 * `flush` → `flush(flushTimeout)`.
 *
 * @example
 * import * as Sentry from '@sentry/react-native';
 * const adapter = createSentryTelemetryAdapter({ sentry: Sentry, initOptions: { dsn } });
 */
export function createSentryTelemetryAdapter(
  options: CreateSentryTelemetryAdapterOptions
): TelemetryAdapter {
  const { sentry, initOptions, flushTimeout = 2000, breadcrumbCategory = 'app' } = options;

  return {
    init() {
      if (initOptions && sentry.init) {
        sentry.init(initOptions);
      }
    },
    identify(user: TelemetryUser | null) {
      sentry.setUser(userToSentry(user));
    },
    track(event: TelemetryEvent) {
      sentry.addBreadcrumb({
        category: breadcrumbCategory,
        message: event.name,
        level: 'info',
        ...(event.properties ? { data: event.properties } : null),
      });
    },
    captureException(error: unknown, context?: Record<string, unknown>) {
      sentry.captureException(error, context ? { extra: context } : undefined);
    },
    async flush() {
      if (sentry.flush) {
        await sentry.flush(flushTimeout);
      }
    },
  };
}
