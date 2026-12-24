/**
 * Why a capture or a light reading was refused or failed:
 *
 * - `not-ready`: the preview is not live yet (`onCameraReady` has not fired,
 *   permission still being checked, `active={false}`, app in background).
 * - `unavailable`: `expo-camera` (or, for the adapters, `expo-image-picker`)
 *   is missing, there is no camera, or the preview failed to start
 *   (`onMountError`).
 * - `permission`: camera permission (or, for `pickFromLibrary`, photo
 *   library permission) is not granted and can still be asked for.
 * - `permission-blocked`: the permission was refused for good; only the
 *   system settings can grant it (`CameraAdapter.openSettings`). Raised by the
 *   camera adapters; `CameraPreview` reports every refusal as `permission`.
 * - `capture-failed`: the native capture rejected; the original error is on
 *   `cause`.
 * - `flash-active`: a light reading was asked while `flash` is not `off` or
 *   `enableTorch` is on; the flash would fire on the metering capture and the
 *   lamp would skew the reading.
 * - `no-exposure-data`: the capture carried no exposure metadata to estimate
 *   light from (for example on web, where `exif` is `MediaTrackSettings`).
 */
export type CameraCaptureErrorCode =
  | 'not-ready'
  | 'unavailable'
  | 'permission'
  | 'permission-blocked'
  | 'capture-failed'
  | 'flash-active'
  | 'no-exposure-data';

/**
 * Error rejected by `CameraPreviewHandle.takePicture` and `measureLight`, and
 * by `capturePhoto`/`pickFromLibrary` of the camera adapters. Its `message` is
 * English for logs; show the user a text chosen from `code`.
 *
 * `name` is a literal string: minifiers rename classes.
 */
export class CameraCaptureError extends Error {
  /** Machine-readable reason; branch on this, not on `message`. */
  readonly code: CameraCaptureErrorCode;

  constructor(code: CameraCaptureErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'CameraCaptureError';
    this.code = code;
  }
}
