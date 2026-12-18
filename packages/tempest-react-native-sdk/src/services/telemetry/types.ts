/**
 * The user a telemetry session is associated with.
 *
 * Same shape as `tempest-react-sdk`'s `TelemetryUser`.
 */
export interface TelemetryUser {
  id?: string;
  email?: string;
  name?: string;
  /** Free-form trait bag (plan, role, region, etc.). */
  traits?: Record<string, unknown>;
}

/** A discrete product event. */
export interface TelemetryEvent {
  name: string;
  properties?: Record<string, unknown>;
}

/**
 * The contract every telemetry backend (Sentry, PostHog, console, the Tempest
 * `/api/app-errors` route) implements, so call sites never change when the
 * backend does.
 */
export interface TelemetryAdapter {
  /** Optional. Called when the provider mounts. */
  init?: () => void | Promise<void>;
  /** Associate the current session with a user. */
  identify: (user: TelemetryUser | null) => void;
  /** Track a discrete event. */
  track: (event: TelemetryEvent) => void;
  /** Report an error / exception with optional context. */
  captureException: (error: unknown, context?: Record<string, unknown>) => void;
  /** Flush queued events (e.g. when the provider unmounts). */
  flush?: () => Promise<void> | void;
}
