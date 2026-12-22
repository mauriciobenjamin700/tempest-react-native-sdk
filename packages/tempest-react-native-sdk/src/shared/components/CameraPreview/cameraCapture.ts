import type { CameraLightReading } from './lightMeter';

/**
 * Flash used when `CameraPreview` takes a picture: `on` always fires, `auto`
 * lets the camera decide. Independent from `enableTorch`, which keeps the lamp
 * lit for the whole preview.
 */
export type CameraFlashMode = 'off' | 'on' | 'auto';

/**
 * Why a capture or a light reading was refused or failed:
 *
 * - `not-ready`: the preview is not live yet (`onCameraReady` has not fired,
 *   permission still being checked, `active={false}`, app in background).
 * - `unavailable`: `expo-camera` is missing, there is no camera, or the
 *   preview failed to start (`onMountError`).
 * - `permission`: camera permission is not granted.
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
  | 'capture-failed'
  | 'flash-active'
  | 'no-exposure-data';

/**
 * Error rejected by `CameraPreviewHandle.takePicture` and `measureLight`.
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

/** Options of the light meter (`CameraPreview`'s `lightMeter` prop). */
export type CameraLightMeterOptions = {
  /**
   * Time between the end of one metering capture and the start of the next,
   * when `onLightLevel` is set. Defaults to `3000`; values under `1000` are
   * raised to `1000`.
   */
  intervalMs?: number;
  /** Threshold for `isLow`, in approximate lux. Defaults to `DEFAULT_LOW_LIGHT_LUX` (50). */
  lowLightLux?: number;
  /**
   * Called with the URI of each metering capture once its EXIF is read, to
   * delete the file (for example `new File(uri).delete()` from
   * `expo-file-system`). Without it the files stay in the app cache until the
   * OS purges it. Its errors are ignored.
   */
  discardCapture?: (uri: string) => void | Promise<void>;
  /** Failed periodic readings. `no-exposure-data` stops the periodic meter. */
  onError?: (error: CameraCaptureError) => void;
};

/** Options for `CameraPreviewHandle.takePicture`. */
export type CameraTakePictureOptions = {
  /** JPEG compression, `0`–`1`. Defaults to `1`. */
  quality?: number;
  /** Also return the JPEG as Base64 (no `data:` prefix). Defaults to `false`. */
  base64?: boolean;
  /**
   * Also return the EXIF dictionary. Defaults to `false`. On Android, `true`
   * keeps the sensor pixels unrotated and writes the rotation to the EXIF
   * `Orientation` tag instead (see the module docs).
   */
  exif?: boolean;
  /** Play the shutter sound. Defaults to `true`; some regions force it on. */
  shutterSound?: boolean;
};

/** A photo taken from the live preview. */
export type CameraPicture = {
  /** Local `file://` URI in the app cache (a data URI on web). Copy it to keep it. */
  uri: string;
  width: number;
  height: number;
  base64?: string;
  exif?: Record<string, unknown>;
};

/** Imperative API of `CameraPreview`, reached through its `ref`. */
export type CameraPreviewHandle = {
  /**
   * Takes a picture with the current `flash`. Rejects with
   * {@link CameraCaptureError}. Captures are serialized: a call made while
   * another capture (or a light reading) runs waits for it.
   */
  takePicture: (options?: CameraTakePictureOptions) => Promise<CameraPicture>;
  /**
   * Takes one silent, low-quality metering capture and estimates the scene
   * light from its EXIF. Rejects with {@link CameraCaptureError}.
   */
  measureLight: () => Promise<CameraLightReading>;
  /** Whether the preview is live and `onCameraReady` has fired. */
  isReady: () => boolean;
};

/** Options `expo-camera`'s `takePictureAsync` accepts, as far as the SDK uses them. */
export type NativePictureOptions = {
  quality?: number;
  base64?: boolean;
  exif?: boolean;
  skipProcessing?: boolean;
  shutterSound?: boolean;
};

/** What `expo-camera`'s `takePictureAsync` resolves with. */
export type NativeCapturedPicture = {
  uri: string;
  width: number;
  height: number;
  base64?: string;
  exif?: Record<string, unknown>;
};

/** The `CameraView` instance methods the SDK calls. */
export type NativeCameraViewInstance = {
  takePictureAsync: (options?: NativePictureOptions) => Promise<NativeCapturedPicture | undefined>;
};

/**
 * Native options for a user capture. `skipProcessing` stays `false` so the
 * platform rotates the photo to the device orientation and scales it to the
 * preview.
 *
 * @param options - What the caller asked for.
 * @returns Options for `takePictureAsync`.
 */
export function toNativePictureOptions(options: CameraTakePictureOptions = {}): NativePictureOptions {
  return {
    quality: options.quality ?? 1,
    base64: options.base64 ?? false,
    exif: options.exif ?? false,
    shutterSound: options.shutterSound ?? true,
    skipProcessing: false,
  };
}

/**
 * Native options for a metering capture: lowest quality, EXIF on, no shutter
 * sound, and `skipProcessing` so Android writes the sensor JPEG without
 * decoding it (iOS ignores the flag and always processes).
 */
export const METERING_PICTURE_OPTIONS: NativePictureOptions = {
  quality: 0,
  base64: false,
  exif: true,
  shutterSound: false,
  skipProcessing: true,
};

/**
 * Keeps the documented fields of a native capture.
 *
 * @param raw - What `takePictureAsync` resolved with.
 * @returns The public {@link CameraPicture}.
 */
export function toCameraPicture(raw: NativeCapturedPicture): CameraPicture {
  return {
    uri: raw.uri,
    width: raw.width,
    height: raw.height,
    ...(raw.base64 !== undefined ? { base64: raw.base64 } : {}),
    ...(raw.exif ? { exif: raw.exif } : {}),
  };
}
