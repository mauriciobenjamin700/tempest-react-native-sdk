import {
  validateWithSchema,
  type SchemaIssue,
  type SchemaLike,
} from '@/services/utils/schema-like';

/** Outcome of decoding one frame. */
export interface DecodedFrame<T> {
  /** Whether the message should reach `onMessage`. */
  delivered: boolean;
  /** The decoded payload. Only meaningful when `delivered` is `true`. */
  data: T;
}

/** How one frame should be turned into `T`, and who hears about failures. */
export interface DecodeFrameOptions<T> {
  /** Caller-supplied decoder, which owns the frame completely. */
  parser?: (raw: string) => T;
  /** Caller-supplied handler for a frame that is not valid JSON. */
  onParseError?: (error: unknown, raw: string) => void;
  /** Caller-supplied schema the decoded payload must satisfy. */
  schema?: SchemaLike<T>;
  /** Caller-supplied handler for a payload the schema refused. */
  onValidationError?: (issues: SchemaIssue[], raw: string) => void;
}

const warned = new Set<string>();

/**
 * Whether the app runs a development build. Reads React Native's `__DEV__`
 * global instead of the web SDK's `process.env.NODE_ENV` probe.
 *
 * @returns `true` in development builds.
 */
function isDevBuild(): boolean {
  return typeof __DEV__ !== 'undefined' && __DEV__;
}

/**
 * Warn once per key, in development builds only, so a stream of bad frames
 * does not bury the one console line that mattered.
 *
 * @param key - Deduplication key.
 * @param message - The warning text.
 */
function warnOnce(key: string, message: string): void {
  if (!isDevBuild() || warned.has(key)) return;
  warned.add(key);
  console.warn(`[tempest-react-native-sdk] ${message}`);
}

/**
 * Decode one frame of `createWebSocket` / `createEventStream`, reporting
 * whether it should be delivered. Ported from the web SDK `decodeFrame`.
 *
 * A `parser` owns the frame. Without one the frame is parsed as JSON; when
 * that throws, `onParseError` drops it, a `schema` refuses it, and with
 * neither the raw string is delivered as `T` (with a one-time development
 * warning). A payload the schema refuses is never delivered.
 *
 * @param raw - The frame body as text.
 * @param transport - Label used in the development warnings.
 * @param options - Decoder, schema and failure handlers.
 * @returns Whether to deliver, and the payload.
 */
export function decodeFrame<T>(
  raw: string,
  transport: string,
  options: DecodeFrameOptions<T>
): DecodedFrame<T> {
  const { parser, onParseError, schema, onValidationError } = options;

  function gate(value: unknown): DecodedFrame<T> {
    if (!schema) return { delivered: true, data: value as T };
    const result = validateWithSchema(schema, value);
    if (result.ok) return { delivered: true, data: result.data };
    if (onValidationError) onValidationError(result.issues, raw);
    else
      warnOnce(
        `${transport}:schema`,
        `${transport}: a frame did not match \`schema\` and was dropped (${result.issues
          .map((issue) => `${issue.path}: ${issue.message}`)
          .join('; ')}). Pass \`onValidationError\` to handle it.`
      );
    return { delivered: false, data: undefined as T };
  }

  if (parser) return gate(parser(raw));
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (onParseError) {
      onParseError(error, raw);
      return { delivered: false, data: undefined as T };
    }
    if (schema) return gate(raw);
    warnOnce(
      transport,
      `${transport}: a frame was not valid JSON, so the raw string is being delivered as your message type. Pass \`parser\` or \`onParseError\`.`
    );
    return { delivered: true, data: raw as unknown as T };
  }
  return gate(parsed);
}

/**
 * Forget which transports have already warned. Exists for tests.
 */
export function resetFrameWarnings(): void {
  warned.clear();
}
