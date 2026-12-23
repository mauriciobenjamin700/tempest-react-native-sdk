export { TelemetryProvider, useTelemetry, type TelemetryProviderProps } from './TelemetryProvider';
export { combineTelemetryAdapters } from './combineAdapters';
export { consoleTelemetryAdapter } from './consoleAdapter';
export {
  createSentryTelemetryAdapter,
  type CreateSentryTelemetryAdapterOptions,
  type SentryLike,
} from './sentryAdapter';
export {
  createPostHogTelemetryAdapter,
  type CreatePostHogTelemetryAdapterOptions,
  type PostHogLike,
} from './posthogAdapter';
export {
  createAppErrorReporter,
  type AppErrorFlushResult,
  type AppErrorReporter,
  type CreateAppErrorReporterOptions,
} from './appErrorReporter';
export {
  createAppErrorTelemetryAdapter,
  type CreateAppErrorTelemetryAdapterOptions,
} from './appErrorAdapter';
export { createDeviceFacts, type CreateDeviceFactsOptions } from './deviceFacts';
export { describeAppError, type AppErrorDescription } from './describeAppError';
export type { AppErrorQueueEntry, AppErrorQueueStorage } from './appErrorQueue';
export type {
  AppErrorDeviceSchema,
  AppErrorPlatform,
  AppErrorReportSchema,
} from './appErrorSchema';
export type { TelemetryAdapter, TelemetryEvent, TelemetryUser } from './types';
