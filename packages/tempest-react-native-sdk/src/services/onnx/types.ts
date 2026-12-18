/**
 * The slice of `onnxruntime-react-native` the SDK talks to, declared
 * structurally.
 *
 * The runtime is an optional peer dependency, so the SDK's published
 * declarations must not name its types: an app that never installs it would
 * then fail to type-check any file importing `tempest-react-native-sdk/vision`
 * or `/tabular`. These interfaces describe only what the SDK calls; the real
 * module satisfies them, which a type test in this package pins.
 */

/** Element types a tensor can carry, as ONNX Runtime names them. */
export type OrtTensorType =
  | 'float32'
  | 'float64'
  | 'float16'
  | 'int8'
  | 'int16'
  | 'int32'
  | 'int64'
  | 'uint8'
  | 'uint16'
  | 'uint32'
  | 'uint64'
  | 'bool'
  | 'string';

/** Typed buffers a tensor can be built from. */
export type OrtTensorData =
  | Float32Array
  | Float64Array
  | Int8Array
  | Int16Array
  | Int32Array
  | BigInt64Array
  | Uint8Array
  | Uint16Array
  | Uint32Array
  | BigUint64Array
  | readonly string[]
  | readonly boolean[];

/** A tensor as the runtime hands it back from `run()`. */
export interface OrtTensor {
  /** Element type. */
  readonly type: string;
  /** Flat element buffer, row-major. */
  readonly data: unknown;
  /** Shape. */
  readonly dims: readonly number[];
}

/** Input or output description reported by a loaded session. */
export interface OrtValueMetadata {
  /** Value name in the graph. */
  readonly name: string;
  /** Whether the value is a tensor (a ZipMap output is not). */
  readonly isTensor: boolean;
  /** Element type, for a tensor. */
  readonly type?: string;
  /** Declared shape, symbolic axes as strings, for a tensor. */
  readonly shape?: readonly (number | string)[];
}

/** A loaded model, ready to run. */
export interface OrtInferenceSession {
  /** Graph input names, in order. */
  readonly inputNames: readonly string[];
  /** Graph output names, in order. */
  readonly outputNames: readonly string[];
  /** Input descriptions, in order. */
  readonly inputMetadata?: readonly OrtValueMetadata[];
  /** Output descriptions, in order. */
  readonly outputMetadata?: readonly OrtValueMetadata[];
  /**
   * Run the graph.
   *
   * @param feeds Input name to tensor.
   * @returns Output name to tensor.
   */
  run(feeds: Record<string, OrtTensor>): Promise<Record<string, OrtTensor>>;
  /** Free the native session. */
  release(): Promise<void>;
}

/** Constructor of the runtime's tensor class. */
export interface OrtTensorConstructor {
  new (type: OrtTensorType, data: OrtTensorData, dims?: readonly number[]): OrtTensor;
}

/**
 * The `onnxruntime-react-native` module namespace, as far as the SDK uses it.
 *
 * `InferenceSession.create` takes a local file path (`file://` URIs are
 * accepted and stripped by the native side) or the model bytes; it does not
 * download URLs, which is why the SDK fetches them first.
 */
export interface OrtRuntime {
  /** Session factory. */
  readonly InferenceSession: {
    create(path: string, options?: Record<string, unknown>): Promise<OrtInferenceSession>;
    create(bytes: Uint8Array, options?: Record<string, unknown>): Promise<OrtInferenceSession>;
  };
  /** Tensor class. */
  readonly Tensor: OrtTensorConstructor;
}
