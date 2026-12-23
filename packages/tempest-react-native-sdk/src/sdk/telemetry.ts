/**
 * `tempest-react-native-sdk/telemetry` entry.
 */
export { combineTelemetryAdapters } from '../services/telemetry/combineAdapters';
export { consoleTelemetryAdapter } from '../services/telemetry/consoleAdapter';
export {
  createAppErrorReporter,
  type AppErrorFlushResult,
  type AppErrorReporter,
  type CreateAppErrorReporterOptions,
} from '../services/telemetry/appErrorReporter';
export {
  createAppErrorTelemetryAdapter,
  type CreateAppErrorTelemetryAdapterOptions,
} from '../services/telemetry/appErrorAdapter';
export {
  createDeviceFacts,
  type CreateDeviceFactsOptions,
} from '../services/telemetry/deviceFacts';
export {
  createPostHogTelemetryAdapter,
  type CreatePostHogTelemetryAdapterOptions,
  type PostHogLike,
} from '../services/telemetry/posthogAdapter';
export {
  createSentryTelemetryAdapter,
  type CreateSentryTelemetryAdapterOptions,
  type SentryLike,
} from '../services/telemetry/sentryAdapter';
export { describeAppError, type AppErrorDescription } from '../services/telemetry/describeAppError';
export {
  TelemetryProvider,
  useTelemetry,
  type TelemetryProviderProps,
} from '../services/telemetry/TelemetryProvider';
export {
  type AppErrorDeviceSchema,
  type AppErrorPlatform,
  type AppErrorReportSchema,
} from '../services/telemetry/appErrorSchema';
export {
  type AppErrorQueueEntry,
  type AppErrorQueueStorage,
} from '../services/telemetry/appErrorQueue';
export {
  type TelemetryAdapter,
  type TelemetryEvent,
  type TelemetryUser,
} from '../services/telemetry/types';
