import { CameraCaptureError } from './errors';
import type {
  CameraAdapter,
  CameraCaptureOptions,
  CameraPermissionStatus,
  CapturedMedia,
  MockCameraAdapterConfig,
} from './types';

const DEFAULT_MOCK_MEDIA: CapturedMedia = {
  uri: 'mock://tempest-camera/photo-1.jpg',
  width: 1080,
  height: 1440,
  mimeType: 'image/jpeg',
  fileSize: 245760,
};

/**
 * An in-memory {@link CameraAdapter} for tests, Storybook-like screens and
 * simulators without a camera. `requestPermission` grants unless the status
 * is `blocked` (or the camera is unavailable, which answers `denied`); the
 * first capture also grants an `undetermined` status; `openSettings` does
 * nothing. `pickFromLibrary` ignores permission and availability.
 *
 * @param config - Availability, starting permission, returned media and a one-shot cancel.
 * @returns The adapter.
 *
 * @example
 * const camera = useCamera(createMockCameraAdapter({ initialStatus: 'granted' }));
 */
export function createMockCameraAdapter(
  config?: MockCameraAdapterConfig
): CameraAdapter {
  const available = config?.available ?? true;
  let status: CameraPermissionStatus = config?.initialStatus ?? 'undetermined';
  let shouldCancelNext = config?.cancelNext ?? false;
  const mockMedia: CapturedMedia = config?.mockMedia ?? DEFAULT_MOCK_MEDIA;

  function buildMedia(options?: CameraCaptureOptions): CapturedMedia {
    if (options?.base64 && !mockMedia.base64) {
      return { ...mockMedia, base64: 'bW9jay1pbWFnZQ==' };
    }
    return { ...mockMedia };
  }

  return {
    async isAvailable(): Promise<boolean> {
      return available;
    },

    async getPermissionStatus(): Promise<CameraPermissionStatus> {
      return status;
    },

    async requestPermission(): Promise<CameraPermissionStatus> {
      if (status === 'blocked') {
        return 'blocked';
      }
      if (!available) {
        status = 'denied';
        return status;
      }
      status = 'granted';
      return status;
    },

    async openSettings(): Promise<void> {
      // Deterministic no-op for Jest, Web, and simulator environments.
    },

    async capturePhoto(
      options?: CameraCaptureOptions
    ): Promise<CapturedMedia | null> {
      if (!available) {
        throw new CameraCaptureError('unavailable', 'Camera is not available on this device.');
      }

      if (status === 'undetermined') {
        status = 'granted';
      }

      if (status !== 'granted') {
        throw status === 'blocked'
          ? new CameraCaptureError(
              'permission-blocked',
              'Camera permission is blocked. Open settings to enable access.'
            )
          : new CameraCaptureError('permission', 'Camera permission was denied.');
      }

      if (shouldCancelNext) {
        shouldCancelNext = false;
        return null;
      }

      return buildMedia(options);
    },

    async pickFromLibrary(
      options?: CameraCaptureOptions
    ): Promise<CapturedMedia | null> {
      if (shouldCancelNext) {
        shouldCancelNext = false;
        return null;
      }

      return buildMedia(options);
    },
  };
}
