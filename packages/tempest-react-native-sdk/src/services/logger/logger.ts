/** Severity of a log entry, from the most verbose to the most severe. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/** One structured record handed to every {@link LoggerSink}. */
export interface LogEntry {
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  timestamp: number;
}

/** Output adapter of a {@link Logger} (console, Sentry, remote ingestion). */
export interface LoggerSink {
  (entry: LogEntry): void;
}

/** Leveled logger returned by {@link createLogger}. */
export interface Logger {
  debug: (message: string, context?: Record<string, unknown>) => void;
  info: (message: string, context?: Record<string, unknown>) => void;
  warn: (message: string, context?: Record<string, unknown>) => void;
  error: (message: string, context?: Record<string, unknown>) => void;
  child: (namespace: string) => Logger;
}

/**
 * Options of {@link createLogger}.
 *
 * `level` defaults to `"info"`, `sinks` to `[consoleSink]` and `namespace` to
 * none.
 */
export interface CreateLoggerOptions {
  level?: LogLevel;
  sinks?: LoggerSink[];
  namespace?: string;
}

const LEVELS: LogLevel[] = ['debug', 'info', 'warn', 'error'];

function shouldLog(threshold: LogLevel, level: LogLevel): boolean {
  return LEVELS.indexOf(level) >= LEVELS.indexOf(threshold);
}

/**
 * Default sink that writes to `console.*`, which Metro forwards to the
 * terminal on Android and iOS and the browser console on web. `debug` goes to
 * `console.log` because some runtimes hide `console.debug`.
 */
export const consoleSink: LoggerSink = ({ level, message, context }) => {
  const method = level === 'debug' ? 'log' : level;
  if (context) {
    console[method](message, context);
  } else {
    console[method](message);
  }
};

/**
 * Creates a structured leveled logger. Same API as the web SDK.
 *
 * A sink that throws is swallowed so it neither crashes the app nor stops the
 * sinks after it: logging is what you reach for when something already went
 * wrong, and a transport failure must not turn a diagnostic into an outage.
 *
 * @param options - Threshold, sinks and namespace.
 * @returns A logger whose `child(ns)` nests namespaces as `parent:ns`.
 */
export function createLogger(options: CreateLoggerOptions = {}): Logger {
  const threshold = options.level ?? 'info';
  const sinks = options.sinks ?? [consoleSink];
  const namespace = options.namespace ?? '';

  function emit(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    if (!shouldLog(threshold, level)) return;
    const entry: LogEntry = {
      level,
      message: namespace ? `[${namespace}] ${message}` : message,
      context,
      timestamp: Date.now(),
    };
    for (const sink of sinks) {
      try {
        sink(entry);
      } catch {}
    }
  }

  return {
    debug: (message, context) => emit('debug', message, context),
    info: (message, context) => emit('info', message, context),
    warn: (message, context) => emit('warn', message, context),
    error: (message, context) => emit('error', message, context),
    child: (childNamespace: string) =>
      createLogger({
        level: threshold,
        sinks,
        namespace: namespace ? `${namespace}:${childNamespace}` : childNamespace,
      }),
  };
}
