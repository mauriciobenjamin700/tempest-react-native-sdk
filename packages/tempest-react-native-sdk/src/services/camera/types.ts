export type CameraPermissionStatus =
  | 'undetermined'
  | 'granted'
  | 'denied'
  | 'blocked';

export type CameraCaptureOptions = {
  facing?: 'back' | 'front';
  quality?: number;
  allowsEditing?: boolean;
  aspect?: [number, number];
  base64?: boolean;
};

export type CapturedMedia = {
  uri: string;
  width?: number;
  height?: number;
  mimeType?: string;
  fileSize?: number;
  base64?: string;
};

export interface CameraAdapter {
  isAvailable(): Promise<boolean>;
  getPermissionStatus(): Promise<CameraPermissionStatus>;
  requestPermission(): Promise<CameraPermissionStatus>;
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

export type MockCameraAdapterConfig = {
  available?: boolean;
  initialStatus?: CameraPermissionStatus;
  mockMedia?: CapturedMedia;
  cancelNext?: boolean;
};
