/**
 * Errors thrown by the imaging module.
 *
 * `name` is a literal string on every subclass: minifiers rename classes,
 * and a derived `new.target.name` ships as `error.name === "t"`.
 */

/** Base class for every error this module throws. */
export class ImagingError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ImagingError';
  }
}

/** The source could not be decoded into pixels. */
export class ImageDecodeError extends ImagingError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ImageDecodeError';
  }
}

/** `expo-image-manipulator` could not produce encoded bytes. */
export class ImageEncodeError extends ImagingError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ImageEncodeError';
  }
}

/**
 * The platform cannot encode the requested format — on native, `image/avif`
 * (`expo-image-manipulator` writes JPEG, PNG and WebP). Thrown instead of
 * silently writing another format.
 */
export class UnsupportedImageTypeError extends ImagingError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'UnsupportedImageTypeError';
  }
}

/** `expo-image-manipulator` is not available in this runtime. */
export class ImagingUnavailableError extends ImagingError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ImagingUnavailableError';
  }
}
