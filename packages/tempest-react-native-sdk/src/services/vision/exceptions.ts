/**
 * Base class of every error raised by the vision module, ported from
 * `tempest-react-sdk/vision` (vendored `ort-vision-sdk-web`). Catch it to
 * handle any vision failure uniformly.
 *
 * Loading a model without `onnxruntime-react-native` rejects with
 * {@link ModelLoadError}, as on the web and in `/tabular`, with the shared
 * `OrtRuntimeUnavailableError` as `cause`; `instanceof
 * OrtRuntimeUnavailableError` follows that `cause`, so it matches too.
 * `FusionError` is not ported because `DetectClassify` is not.
 *
 * The YOLO decoders throw {@link InferenceError} for an output of the wrong
 * shape and the preprocess helpers {@link ImageLoadError} for a buffer of the
 * wrong size. `resolveNormalization` (the classifier's `normalization`,
 * `mean` and `std`) keeps throwing a plain `RangeError`, as on the web: a
 * contradictory option is a programming error, not a vision failure, and
 * callers may already match it with `instanceof RangeError`.
 *
 * Every class sets `name` to a **literal** string, like `/tabular` and
 * `/imaging`, instead of the web's `new.target.name`: a release build's
 * minifier renames the classes, so the derived form would ship as
 * `error.name === "t"`.
 */
export class OrtVisionError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'OrtVisionError';
  }
}

/** Raised when an ONNX model cannot be loaded into an inference session. */
export class ModelLoadError extends OrtVisionError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ModelLoadError';
  }
}

/** Raised when ONNX Runtime fails while executing a model. */
export class InferenceError extends OrtVisionError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'InferenceError';
  }
}

/**
 * Raised when a requested execution provider is not available.
 *
 * Kept for API parity with the web SDK. On React Native the runtime picks the
 * providers when the session is created and reports an unsupported one as a
 * {@link ModelLoadError}.
 */
export class ProviderNotAvailableError extends OrtVisionError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ProviderNotAvailableError';
  }
}

/** Raised when an input image cannot be turned into the canonical format. */
export class ImageLoadError extends OrtVisionError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ImageLoadError';
  }
}

/** Raised when class labels cannot be resolved from the supplied spec. */
export class LabelMapError extends OrtVisionError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'LabelMapError';
  }
}

/**
 * Raised when a detection task finds nothing and was asked to treat that as an error.
 *
 * Only raised when the caller opts in with `raiseOnEmpty: true`. The default
 * stays an empty result, because "the model looked and found nothing" is a
 * successful inference, not a failure. The flag is for a pipeline step whose
 * precondition is that something is there, where an empty result means the
 * caller should stop rather than carry on with zero rows.
 */
export class NoDetectionsError extends OrtVisionError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'NoDetectionsError';
  }
}
