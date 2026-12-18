/**
 * Base class of every error raised by the vision module, ported from
 * `tempest-react-sdk/vision` (vendored `ort-vision-sdk-web`). Catch it to
 * handle any vision failure uniformly.
 *
 * A missing `onnxruntime-react-native` is reported as
 * `OrtRuntimeUnavailableError`, which is not a subclass: it is shared with
 * `/tabular` and means the binary lacks the runtime, not that a model failed.
 * `FusionError` is not ported because `DetectClassify` is not.
 */
export class OrtVisionError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** Raised when an ONNX model cannot be loaded into an inference session. */
export class ModelLoadError extends OrtVisionError {}

/** Raised when ONNX Runtime fails while executing a model. */
export class InferenceError extends OrtVisionError {}

/**
 * Raised when a requested execution provider is not available.
 *
 * Kept for API parity with the web SDK. On React Native the runtime picks the
 * providers when the session is created and reports an unsupported one as a
 * {@link ModelLoadError}.
 */
export class ProviderNotAvailableError extends OrtVisionError {}

/** Raised when an input image cannot be turned into the canonical format. */
export class ImageLoadError extends OrtVisionError {}

/** Raised when class labels cannot be resolved from the supplied spec. */
export class LabelMapError extends OrtVisionError {}

/**
 * Raised when a detection task finds nothing and was asked to treat that as an error.
 *
 * Only raised when the caller opts in with `raiseOnEmpty: true`. The default
 * stays an empty result, because "the model looked and found nothing" is a
 * successful inference, not a failure. The flag is for a pipeline step whose
 * precondition is that something is there, where an empty result means the
 * caller should stop rather than carry on with zero rows.
 */
export class NoDetectionsError extends OrtVisionError {}
