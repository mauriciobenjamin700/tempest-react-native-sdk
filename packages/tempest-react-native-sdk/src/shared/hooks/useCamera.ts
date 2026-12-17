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

export const CameraContext = createContext<CameraAdapter | null>(null);

export type UseCameraResult = {
  adapter: CameraAdapter;
  status: CameraPermissionStatus;
  isAvailable: boolean;
  isCapturing: boolean;
  error: string | null;
  lastCapture: CapturedMedia | null;
  refreshStatus: () => Promise<CameraPermissionStatus>;
  requestPermission: () => Promise<CameraPermissionStatus>;
  openSettings: () => Promise<void>;
  capturePhoto: (options?: CameraCaptureOptions) => Promise<CapturedMedia | null>;
  pickFromLibrary: (
    options?: CameraCaptureOptions
  ) => Promise<CapturedMedia | null>;
  clearCapture: () => void;
};

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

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
