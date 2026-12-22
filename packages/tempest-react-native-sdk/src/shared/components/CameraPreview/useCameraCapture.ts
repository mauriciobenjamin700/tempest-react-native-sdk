import { type Ref, useCallback, useImperativeHandle, useRef, useState } from 'react';

import {
  CameraCaptureError,
  type CameraFlashMode,
  type CameraLightMeterOptions,
  type CameraPicture,
  type CameraPreviewHandle,
  type CameraTakePictureOptions,
  type NativeCameraViewInstance,
  type NativeCapturedPicture,
  METERING_PICTURE_OPTIONS,
  type NativePictureOptions,
  toCameraPicture,
  toNativePictureOptions,
} from './cameraCapture';
import { type CameraLightReading, estimateSceneLight } from './lightMeter';
import type { CameraPreviewPermissionStatus } from './useCameraLifecycle';

type UseCameraCaptureParams = {
  ref?: Ref<CameraPreviewHandle>;
  canRender: boolean;
  permissionStatus: CameraPreviewPermissionStatus;
  isCameraActive: boolean;
  flash: CameraFlashMode;
  enableTorch: boolean;
  lightMeter?: CameraLightMeterOptions;
};

/**
 * Owns the native `CameraView` ref, its readiness and the capture queue, and
 * exposes {@link CameraPreviewHandle} on `ref`.
 *
 * Readiness is set by `onCameraReady` and cleared by the callback ref when
 * the `CameraView` unmounts (paused, background, permission lost), so every
 * new preview session waits for its own `onCameraReady`. Preconditions are
 * checked when a capture is requested; when it actually runs (after the
 * queue) only the live ref and readiness are re-checked, because those are
 * what the native call needs. Captures run one at a time: iOS rejects a
 * second `takePictureAsync` while one is in flight.
 *
 * `measureLight` refuses while `flash` is not `'off'` or the torch is on:
 * the flash prop applies to every capture, so a metering capture would fire
 * it, and a lit lamp makes the camera expose for the lamp, not the room.
 */
export function useCameraCapture({
  ref,
  canRender,
  permissionStatus,
  isCameraActive,
  flash,
  enableTorch,
  lightMeter,
}: UseCameraCaptureParams) {
  const cameraRef = useRef<NativeCameraViewInstance | null>(null);
  const readyRef = useRef(false);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const [isReady, setIsReady] = useState(false);
  const [mountError, setMountError] = useState<string | null>(null);

  const setCameraRef = useCallback((instance: NativeCameraViewInstance | null) => {
    cameraRef.current = instance;
    if (!instance) {
      readyRef.current = false;
      setIsReady(false);
    }
  }, []);

  const handleCameraReady = useCallback(() => {
    readyRef.current = true;
    setIsReady(true);
    setMountError(null);
  }, []);

  const handleMountError = useCallback((event: { message?: string } | undefined) => {
    readyRef.current = false;
    setIsReady(false);
    setMountError(event?.message ?? 'Camera preview could not start.');
  }, []);

  const assertCanCapture = useCallback(() => {
    if (!canRender) {
      throw new CameraCaptureError('unavailable', 'expo-camera or a camera is not available.');
    }
    if (mountError !== null) {
      throw new CameraCaptureError('unavailable', `Camera preview failed to start: ${mountError}`);
    }
    if (permissionStatus !== 'granted' && permissionStatus !== 'checking') {
      throw new CameraCaptureError('permission', 'Camera permission is not granted.');
    }
    if (!isCameraActive || !readyRef.current) {
      throw new CameraCaptureError('not-ready', 'Camera preview is not ready yet.');
    }
  }, [canRender, isCameraActive, mountError, permissionStatus]);

  const capture = useCallback(
    (nativeOptions: NativePictureOptions): Promise<NativeCapturedPicture> => {
      assertCanCapture();
      const run = async (): Promise<NativeCapturedPicture> => {
        const camera = cameraRef.current;
        if (!camera || !readyRef.current) {
          throw new CameraCaptureError('not-ready', 'Camera preview stopped before the capture.');
        }
        let raw: NativeCapturedPicture | undefined;
        try {
          raw = await camera.takePictureAsync(nativeOptions);
        } catch (error) {
          throw new CameraCaptureError('capture-failed', 'The camera failed to take the picture.', {
            cause: error,
          });
        }
        if (!raw?.uri) {
          throw new CameraCaptureError('capture-failed', 'The camera returned no picture.');
        }
        return raw;
      };
      const result = queueRef.current.then(run, run);
      queueRef.current = result.catch(() => undefined);
      return result;
    },
    [assertCanCapture]
  );

  const takePicture = useCallback(
    async (options?: CameraTakePictureOptions): Promise<CameraPicture> =>
      toCameraPicture(await capture(toNativePictureOptions(options))),
    [capture]
  );

  const lowLightLux = lightMeter?.lowLightLux;
  const discardCapture = lightMeter?.discardCapture;

  const measureLight = useCallback(async (): Promise<CameraLightReading> => {
    if (flash !== 'off' || enableTorch) {
      throw new CameraCaptureError(
        'flash-active',
        'Light cannot be measured while the flash or the torch is on.'
      );
    }
    const raw = await capture(METERING_PICTURE_OPTIONS);
    if (discardCapture) {
      Promise.resolve()
        .then(() => discardCapture(raw.uri))
        .catch(() => undefined);
    }
    const reading = estimateSceneLight(raw.exif, { lowLightLux });
    if (!reading) {
      throw new CameraCaptureError(
        'no-exposure-data',
        'The capture has no exposure metadata to estimate light from.'
      );
    }
    return reading;
  }, [capture, discardCapture, enableTorch, flash, lowLightLux]);

  useImperativeHandle(
    ref,
    () => ({
      takePicture,
      measureLight,
      isReady: () => readyRef.current,
    }),
    [measureLight, takePicture]
  );

  return {
    setCameraRef,
    isReady,
    measureLight,
    handleCameraReady,
    handleMountError,
  };
}
