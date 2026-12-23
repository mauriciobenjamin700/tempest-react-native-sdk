import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { createExpoImagePickerAdapter } from '../../services/camera/expoImagePickerAdapter';
import {
  type CameraAdapter,
  type CameraCaptureOptions,
  type CameraPermissionStatus,
  type CapturedMedia,
} from '../../services/camera/types';

/**
 * Supplies the {@link CameraAdapter} every `useCamera` below it uses when no
 * adapter is passed to the hook. Default `null` (the `expo-image-picker` adapter).
 */
export const CameraContext = createContext<CameraAdapter | null>(null);

/** Return value of {@link useCamera}. */
export type UseCameraResult = {
  /** The adapter in use. */
  adapter: CameraAdapter;
  /** Last known camera permission. `'undetermined'` until the first check settles. */
  status: CameraPermissionStatus;
  /** Whether a camera can be used. `false` until the first check settles. */
  isAvailable: boolean;
  /** `true` while `capturePhoto` or `pickFromLibrary` runs. */
  isCapturing: boolean;
  /** Message of the last failure, or `null`. Cleared when the next action starts. */
  error: string | null;
  /** The last photo taken or picked (a cancel keeps the previous one). */
  lastCapture: CapturedMedia | null;
  /** Re-reads availability and permission (e.g. after returning from settings). */
  refreshStatus: () => Promise<CameraPermissionStatus>;
  /** Prompts for the permission; resolves `'denied'` and sets `error` when the prompt fails. */
  requestPermission: () => Promise<CameraPermissionStatus>;
  /** Opens the system settings; a failure sets `error`. */
  openSettings: () => Promise<void>;
  /**
   * Takes a photo. Never rejects: a failure resolves `null`, sets `error` and
   * refreshes `status`; a cancel resolves `null` without an error.
   */
  capturePhoto: (options?: CameraCaptureOptions) => Promise<CapturedMedia | null>;
  /**
   * Picks an image from the library. Never rejects: resolves `null` and sets
   * `error` on failure or when the adapter has no `pickFromLibrary`.
   */
  pickFromLibrary: (
    options?: CameraCaptureOptions
  ) => Promise<CapturedMedia | null>;
  /** Forgets `lastCapture` and `error`. */
  clearCapture: () => void;
};

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/**
 * Take a photo or pick one from the library through a {@link CameraAdapter},
 * with the permission status, a busy flag, the last error and the last
 * capture as state. Availability and permission are read on mount and when
 * the adapter changes. Error messages are fixed English text from the
 * adapter or the hook. Native-only: the web SDK has no counterpart.
 *
 * @param overrideAdapter - Adapter for this call. Default: the `CameraContext`
 *   value, else `createExpoImagePickerAdapter()`.
 * @returns State and actions, see {@link UseCameraResult}.
 *
 * @example
 * const { status, capturePhoto, lastCapture, error } = useCamera();
 * <Button label="Tirar foto" onPress={() => capturePhoto({ quality: 0.7 })} />
 */
export function useCamera(overrideAdapter?: CameraAdapter): UseCameraResult {
  const contextAdapter = useContext(CameraContext);

  const adapter = useMemo<CameraAdapter>(
    () => overrideAdapter ?? contextAdapter ?? createExpoImagePickerAdapter(),
    [overrideAdapter, contextAdapter]
  );

  const [status, setStatus] = useState<CameraPermissionStatus>('undetermined');
  const [isAvailable, setIsAvailable] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCapture, setLastCapture] = useState<CapturedMedia | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function syncInitialState() {
      try {
        const [available, nextStatus] = await Promise.all([
          adapter.isAvailable(),
          adapter.getPermissionStatus(),
        ]);

        if (!cancelled) {
          setIsAvailable(available);
          setStatus(nextStatus);
        }
      } catch (err) {
        if (!cancelled) {
          setIsAvailable(false);
          setStatus('denied');
          setError(toErrorMessage(err, 'Failed to check camera availability.'));
        }
      }
    }

    void syncInitialState();

    return () => {
      cancelled = true;
    };
  }, [adapter]);

  const refreshStatus = useCallback(async (): Promise<CameraPermissionStatus> => {
    try {
      const [available, nextStatus] = await Promise.all([
        adapter.isAvailable(),
        adapter.getPermissionStatus(),
      ]);
      setIsAvailable(available);
      setStatus(nextStatus);
      return nextStatus;
    } catch (err) {
      setIsAvailable(false);
      setStatus('denied');
      setError(toErrorMessage(err, 'Failed to refresh camera status.'));
      return 'denied';
    }
  }, [adapter]);

  const requestPermission =
    useCallback(async (): Promise<CameraPermissionStatus> => {
      setError(null);
      try {
        const nextStatus = await adapter.requestPermission();
        setStatus(nextStatus);
        return nextStatus;
      } catch (err) {
        setError(toErrorMessage(err, 'Failed to request camera permission.'));
        return 'denied';
      }
    }, [adapter]);

  const openSettings = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      await adapter.openSettings();
    } catch (err) {
      setError(toErrorMessage(err, 'Failed to open device settings.'));
    }
  }, [adapter]);

  const capturePhoto = useCallback(
    async (options?: CameraCaptureOptions): Promise<CapturedMedia | null> => {
      setIsCapturing(true);
      setError(null);
      try {
        const media = await adapter.capturePhoto(options);
        if (media !== null) {
          setLastCapture(media);
        }
        try {
          const nextStatus = await adapter.getPermissionStatus();
          setStatus(nextStatus);
        } catch {
          // Ignore secondary status refresh errors after capture.
        }
        return media;
      } catch (err) {
        setError(toErrorMessage(err, 'Failed to capture photo.'));
        try {
          const nextStatus = await adapter.getPermissionStatus();
          setStatus(nextStatus);
        } catch {
          // Ignore secondary status refresh errors.
        }
        return null;
      } finally {
        setIsCapturing(false);
      }
    },
    [adapter]
  );

  const pickFromLibrary = useCallback(
    async (options?: CameraCaptureOptions): Promise<CapturedMedia | null> => {
      if (!adapter.pickFromLibrary) {
        setError('Photo library is not supported by the active camera adapter.');
        return null;
      }

      setIsCapturing(true);
      setError(null);
      try {
        const media = await adapter.pickFromLibrary(options);
        if (media !== null) {
          setLastCapture(media);
        }
        return media;
      } catch (err) {
        setError(toErrorMessage(err, 'Failed to pick media from library.'));
        return null;
      } finally {
        setIsCapturing(false);
      }
    },
    [adapter]
  );

  const clearCapture = useCallback(() => {
    setLastCapture(null);
    setError(null);
  }, []);

  return {
    adapter,
    status,
    isAvailable,
    isCapturing,
    error,
    lastCapture,
    refreshStatus,
    requestPermission,
    openSettings,
    capturePhoto,
    pickFromLibrary,
    clearCapture,
  };
}
