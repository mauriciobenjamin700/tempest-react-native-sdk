/**
 * Camera (or photo library) permission as the SDK reports it: `undetermined`
 * (never asked), `granted`, `denied` (can be asked again) and `blocked`
 * (denied for good: only the system settings can grant it).
 */
export type CameraPermissionStatus =
  | 'undetermined'
  | 'granted'
  | 'denied'
  | 'blocked';

/** Options of {@link CameraAdapter.capturePhoto} and {@link CameraAdapter.pickFromLibrary}. Omitted keys keep the picker's defaults. */
export type CameraCaptureOptions = {
  /** Camera to open. Capture only; ignored by `pickFromLibrary`. */
  facing?: 'back' | 'front';
  /** JPEG quality from `0` to `1`. */
  quality?: number;
  /** Show the system crop/edit step after picking. */
  allowsEditing?: boolean;
  /** Crop aspect `[width, height]` of the edit step (Android). */
  aspect?: [number, number];
  /** Also return the image as Base64 in {@link CapturedMedia.base64}. */
  base64?: boolean;
};

/** A photo taken or picked. Optional fields are present only when the platform reports them. */
export type CapturedMedia = {
  /** Local `file://` (or `content://`) URI of the image. */
  uri: string;
  /** Width in pixels. */
  width?: number;
  /** Height in pixels. */
  height?: number;
  /** MIME type, e.g. `image/jpeg`. */
  mimeType?: string;
  /** Size in bytes. */
  fileSize?: number;
  /** Base64 of the image, when `base64: true` was asked. */
  base64?: string;
};

/**
 * What `useCamera` drives: availability, permission and capture. The SDK
 * ships `createExpoImagePickerAdapter` (default) and `createMockCameraAdapter`
 * (tests, simulators); provide another through `CameraContext` or pass it to
 * `useCamera`.
 */
export interface CameraAdapter {
  /** Whether a camera can be used at all (the module loads and answers). */
  isAvailable(): Promise<boolean>;
  /** Current camera permission, without prompting. */
  getPermissionStatus(): Promise<CameraPermissionStatus>;
  /** Prompts for the camera permission and returns the outcome. */
  requestPermission(): Promise<CameraPermissionStatus>;
  /** Opens the app's page in the system settings (the way out of `blocked`). */
  openSettings(): Promise<void>;
  /**
   * Take a photo; `null` when the user cancels.
   *
   * @throws {CameraCaptureError} With `code` `unavailable`, `permission` or
   *   `permission-blocked` in the built-in adapters.
   */
  capturePhoto(options?: CameraCaptureOptions): Promise<CapturedMedia | null>;
  /**
   * Pick an image from the library; `null` when the user cancels.
   *
   * @throws {CameraCaptureError} With `code` `unavailable`, `permission` or
   *   `permission-blocked` in the built-in adapters.
   */
  pickFromLibrary?(
    options?: CameraCaptureOptions
  ): Promise<CapturedMedia | null>;
}

/** Configuration of `createMockCameraAdapter`. */
export type MockCameraAdapterConfig = {
  /** What `isAvailable` answers; `false` makes `capturePhoto` throw `unavailable`. Default `true`. */
  available?: boolean;
  /** Starting permission. Default `'undetermined'`. */
  initialStatus?: CameraPermissionStatus;
  /** Media returned by every capture and pick. Default: a 1080×1440 JPEG at `mock://tempest-camera/photo-1.jpg`. */
  mockMedia?: CapturedMedia;
  /** Make the next capture or pick resolve `null` (user cancelled), once. Default `false`. */
  cancelNext?: boolean;
};
