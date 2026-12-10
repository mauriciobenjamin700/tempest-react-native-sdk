import type { ComponentType } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Linking,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export type CameraBarcodeResult = {
  type: string;
  data: string;
};

export type CameraPreviewPermissionStatus =
  | 'checking'
  | 'undetermined'
  | 'granted'
  | 'denied'
  | 'blocked';

type RawPermissionResponse = {
  status?: string;
  granted?: boolean;
  canAskAgain?: boolean;
};

type RawBarcodeEvent = {
  type?: string;
  data?: string;
};

export type NativeCameraViewProps = {
  style?: StyleProp<ViewStyle>;
  facing?: 'back' | 'front';
  barcodeScannerSettings?: {
    barcodeTypes: string[];
  };
  onBarcodeScanned?: (result: RawBarcodeEvent) => void;
  testID?: string;
};

type ExpoCameraModule = {
  CameraView?: ComponentType<NativeCameraViewProps> & {
    isAvailableAsync?: () => Promise<boolean>;
  };
  Camera?: {
    getCameraPermissionsAsync?: () => Promise<RawPermissionResponse>;
    requestCameraPermissionsAsync?: () => Promise<RawPermissionResponse>;
  };
  getCameraPermissionsAsync?: () => Promise<RawPermissionResponse>;
  requestCameraPermissionsAsync?: () => Promise<RawPermissionResponse>;
};

const DEFAULT_BARCODE_TYPES = ['qr'];
const BARCODE_THROTTLE_MS = 800;

function loadExpoCamera(): ExpoCameraModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-camera') as ExpoCameraModule | null | undefined;
    if (!mod || !mod.CameraView) {
      return null;
    }
    return mod;
  } catch {
    return null;
  }
}

function getPermissionMethods(mod: ExpoCameraModule | null) {
  if (!mod) {
    return null;
  }

  return {
    getAsync: mod.Camera?.getCameraPermissionsAsync ?? mod.getCameraPermissionsAsync,
    requestAsync:
      mod.Camera?.requestCameraPermissionsAsync ?? mod.requestCameraPermissionsAsync,
  };
}

function mapPermissionResponse(
  response: RawPermissionResponse | null | undefined
): Exclude<CameraPreviewPermissionStatus, 'checking'> {
  if (!response) {
    return 'undetermined';
  }
  if (response.granted || response.status === 'granted') {
    return 'granted';
  }
  if (response.canAskAgain === false) {
    return 'blocked';
  }
  if (response.status === 'denied') {
    return 'denied';
  }
  return 'undetermined';
}

function normalizeAppState(state: string | null | undefined): AppStateStatus {
  if (state === 'background' || state === 'inactive' || state === 'extension') {
    return state;
  }
  return 'active';
}

function getInitialAppState(): AppStateStatus {
  return normalizeAppState(AppState.currentState);
}

type UseCameraLifecycleParams = {
  active: boolean;
  enableBarcodeScanner: boolean;
  barcodeTypes?: string[];
  onBarcodeScanned?: (result: CameraBarcodeResult) => void;
};

export function useCameraLifecycle({
  active,
  enableBarcodeScanner,
  barcodeTypes,
  onBarcodeScanned,
}: UseCameraLifecycleParams) {
  const [cameraModule] = useState<ExpoCameraModule | null>(() => loadExpoCamera());
  const [isAvailable, setIsAvailable] = useState<boolean>(() =>
    Boolean(cameraModule?.CameraView)
  );
  const [permissionStatus, setPermissionStatus] =
    useState<CameraPreviewPermissionStatus>(() =>
      cameraModule?.CameraView ? 'checking' : 'undetermined'
    );
  const [appState, setAppState] = useState<AppStateStatus>(getInitialAppState);

  const mountedRef = useRef(true);
  const lastScanTimestampRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshPermission = useCallback(async () => {
    if (!cameraModule?.CameraView) {
      if (mountedRef.current) {
        setIsAvailable(false);
      }
      return;
    }

    const methods = getPermissionMethods(cameraModule);

    try {
      if (
        Platform.OS === 'web' &&
        typeof cameraModule.CameraView.isAvailableAsync === 'function'
      ) {
        const availableOnWeb = await cameraModule.CameraView.isAvailableAsync();
        if (!availableOnWeb) {
          if (mountedRef.current) {
            setIsAvailable(false);
          }
          return;
        }
      }

      if (!methods?.getAsync) {
        if (mountedRef.current) {
          setIsAvailable(false);
        }
        return;
      }

      const response = await methods.getAsync();
      if (mountedRef.current) {
        setIsAvailable(true);
        setPermissionStatus(mapPermissionResponse(response));
      }
    } catch {
      if (!mountedRef.current) {
        return;
      }
      if (Platform.OS === 'web') {
        setPermissionStatus('undetermined');
        return;
      }
      setIsAvailable(false);
    }
  }, [cameraModule]);

  useEffect(() => {
    void refreshPermission();
  }, [refreshPermission]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const normalized = normalizeAppState(nextState);
      setAppState(normalized);
      if (normalized === 'active') {
        void refreshPermission();
      }
    });

    return () => {
      subscription?.remove?.();
    };
  }, [refreshPermission]);

  const requestPermission = useCallback(async () => {
    const methods = getPermissionMethods(cameraModule);
    if (!methods?.requestAsync) {
      if (mountedRef.current) {
        setIsAvailable(false);
      }
      return;
    }

    try {
      const response = await methods.requestAsync();
      if (mountedRef.current) {
        setPermissionStatus(mapPermissionResponse(response));
      }
    } catch {
      if (mountedRef.current) {
        setPermissionStatus('denied');
      }
    }
  }, [cameraModule]);

  const openSettings = useCallback(async () => {
    try {
      await Linking.openSettings();
    } catch {
      // System settings may not be available on every runtime environment.
    }
  }, []);

  const isCameraActive =
    isAvailable &&
    permissionStatus === 'granted' &&
    active &&
    appState === 'active';

  useEffect(() => {
    if (!isCameraActive) {
      lastScanTimestampRef.current = 0;
    }
  }, [isCameraActive]);

  const barcodeScannerSettings = useMemo(() => {
    if (!enableBarcodeScanner) {
      return undefined;
    }

    return {
      barcodeTypes:
        barcodeTypes && barcodeTypes.length > 0
          ? barcodeTypes
          : DEFAULT_BARCODE_TYPES,
    };
  }, [enableBarcodeScanner, barcodeTypes]);

  const handleBarcodeScanned = useCallback(
    (event: RawBarcodeEvent) => {
      if (!enableBarcodeScanner || !onBarcodeScanned || !isCameraActive) {
        return;
      }
      if (event?.data === undefined || event?.data === null) {
        return;
      }

      const now = Date.now();
      if (now - lastScanTimestampRef.current < BARCODE_THROTTLE_MS) {
        return;
      }
      lastScanTimestampRef.current = now;

      onBarcodeScanned({
        type: String(event.type ?? 'unknown'),
        data: String(event.data),
      });
    },
    [enableBarcodeScanner, onBarcodeScanned, isCameraActive]
  );

  return {
    CameraView: cameraModule?.CameraView ?? null,
    isAvailable,
    permissionStatus,
    isCameraActive,
    requestPermission,
    openSettings,
    barcodeScannerSettings,
    handleBarcodeScanned:
      enableBarcodeScanner && onBarcodeScanned ? handleBarcodeScanned : undefined,
  };
}
