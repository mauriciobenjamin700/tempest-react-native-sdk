import type { ComponentType, Ref } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Linking,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { askThroughGate, gateFromSetting } from '../../../services/permissions/gate';
import type { PermissionPromptSetting } from '../../../services/permissions/promptTypes';
import { useOptionalPermissionAsk } from '../PermissionPrompt/useOptionalPermissionAsk';

import type { CameraFlashMode, NativeCameraViewInstance } from './cameraCapture';

/**
 * One barcode read by `CameraPreview`. `bounds` and `cornerPoints` are
 * forwarded from `expo-camera` only when the platform reports them (iOS omits
 * corners for some symbologies).
 */
export type CameraBarcodeResult = {
  type: string;
  data: string;
  bounds?: CameraBarcodeBounds;
  cornerPoints?: CameraBarcodePoint[];
};

/** A corner of a read barcode, in preview coordinates. */
export type CameraBarcodePoint = { x: number; y: number };

/** Box of a read barcode, in preview coordinates. */
export type CameraBarcodeBounds = {
  origin: CameraBarcodePoint;
  size: { width: number; height: number };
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
  bounds?: CameraBarcodeBounds;
  cornerPoints?: CameraBarcodePoint[];
};

export type NativeCameraViewProps = {
  ref?: Ref<NativeCameraViewInstance>;
  style?: StyleProp<ViewStyle>;
  facing?: 'back' | 'front';
  enableTorch?: boolean;
  flash?: CameraFlashMode;
  animateShutter?: boolean;
  onCameraReady?: () => void;
  onMountError?: (event: { message?: string }) => void;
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
  permissionPrompt?: PermissionPromptSetting;
};

type PermissionCheck =
  | { kind: 'checked'; status: Exclude<CameraPreviewPermissionStatus, 'checking'> }
  | { kind: 'unavailable' }
  | { kind: 'web-error' }
  | { kind: 'error' }
  | { kind: 'skipped' };

/**
 * Reads the camera permission without touching React state.
 *
 * Returns `skipped` when the module cannot read permissions at all (the
 * initial state already marks it unavailable), `unavailable` when the web
 * runtime has no camera, and `error`/`web-error` when the check rejects, so
 * the caller decides how a failure affects the current state.
 */
async function checkPermission(
  cameraModule: ExpoCameraModule | null
): Promise<PermissionCheck> {
  const methods = getPermissionMethods(cameraModule);
  if (!cameraModule?.CameraView || !methods?.getAsync) {
    return { kind: 'skipped' };
  }

  try {
    if (
      Platform.OS === 'web' &&
      typeof cameraModule.CameraView.isAvailableAsync === 'function'
    ) {
      const availableOnWeb = await cameraModule.CameraView.isAvailableAsync();
      if (!availableOnWeb) {
        return { kind: 'unavailable' };
      }
    }

    const response = await methods.getAsync();
    return { kind: 'checked', status: mapPermissionResponse(response) };
  } catch {
    return { kind: Platform.OS === 'web' ? 'web-error' : 'error' };
  }
}

/**
 * Whether the loaded module can render a preview and read permissions.
 *
 * Computed once from the module shape so the initial state already reflects
 * a missing module or permission getter, instead of flipping it from an
 * effect.
 */
function canUseCameraModule(mod: ExpoCameraModule | null): boolean {
  return Boolean(mod?.CameraView && getPermissionMethods(mod)?.getAsync);
}

/**
 * Drives `CameraPreview` availability, permission and AppState lifecycle.
 * With `permissionPrompt`, `requestPermission` goes through the styled
 * pre-permission prompt and re-reads the status once it closes.
 *
 * Availability starts from the module shape (`canUseCameraModule`), and
 * `refreshPermission` splits the async read (`checkPermission`) from the
 * state update (`applyPermissionCheck`, run in a promise callback), so no
 * state is set synchronously from an effect. A rejected permission check
 * only marks the camera unavailable when no check has succeeded yet; after
 * one success, a transient rejection (e.g. while resuming from background)
 * keeps the previous availability and permission status until the next
 * check.
 */
export function useCameraLifecycle({
  active,
  enableBarcodeScanner,
  barcodeTypes,
  onBarcodeScanned,
  permissionPrompt,
}: UseCameraLifecycleParams) {
  const ask = useOptionalPermissionAsk();
  const [cameraModule] = useState<ExpoCameraModule | null>(() => loadExpoCamera());
  const [isAvailable, setIsAvailable] = useState<boolean>(() =>
    canUseCameraModule(cameraModule)
  );
  const [permissionStatus, setPermissionStatus] =
    useState<CameraPreviewPermissionStatus>(() =>
      cameraModule?.CameraView ? 'checking' : 'undetermined'
    );
  const [appState, setAppState] = useState<AppStateStatus>(getInitialAppState);

  const mountedRef = useRef(true);
  const hasCheckedPermissionRef = useRef(false);
  const lastScanTimestampRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const applyPermissionCheck = useCallback((result: PermissionCheck) => {
    if (!mountedRef.current) {
      return;
    }
    switch (result.kind) {
      case 'checked':
        hasCheckedPermissionRef.current = true;
        setIsAvailable(true);
        setPermissionStatus(result.status);
        return;
      case 'unavailable':
        setIsAvailable(false);
        return;
      case 'web-error':
        setPermissionStatus('undetermined');
        return;
      case 'error':
        if (!hasCheckedPermissionRef.current) {
          setIsAvailable(false);
        }
        return;
      case 'skipped':
        return;
    }
  }, []);

  const refreshPermission = useCallback(
    () => checkPermission(cameraModule).then(applyPermissionCheck),
    [applyPermissionCheck, cameraModule]
  );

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

    if (permissionPrompt && methods.getAsync) {
      const { getAsync, requestAsync } = methods;
      try {
        const gate = gateFromSetting(permissionPrompt, ask, 'CameraPreview');
        if (gate) await askThroughGate(gate, 'camera', { get: getAsync, request: requestAsync });
      } catch (error) {
        if (__DEV__) console.warn('[CameraPreview] The permission prompt failed.', error);
      }
      await refreshPermission();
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
  }, [ask, cameraModule, permissionPrompt, refreshPermission]);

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
        ...(event.bounds ? { bounds: event.bounds } : {}),
        ...(event.cornerPoints?.length ? { cornerPoints: event.cornerPoints } : {}),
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
