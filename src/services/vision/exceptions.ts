/**
 * Base class of every error raised by the vision helpers, ported from
 * `tempest-react-sdk/vision` (vendored `ort-vision-sdk-web`). Catch it to
 * handle any vision failure uniformly.
 *
 * Only the errors the pure helpers can raise are ported; the session,
 * provider and image-loading errors belong to the ONNX runtime part, which is
 * not available on React Native yet.
 */
export class OrtVisionError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** Raised when class labels cannot be resolved from the supplied spec. */
export class LabelMapError extends OrtVisionError {}
