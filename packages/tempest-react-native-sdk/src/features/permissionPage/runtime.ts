import type { PermissionKind, PermissionStatus } from './types';

type RawPermissionResponse = {
  status?: string;
  granted?: boolean;
  canAskAgain?: boolean;
};

type PermissionDriver = {
  get: () => Promise<RawPermissionResponse>;
  request: () => Promise<RawPermissionResponse>;
};

export type NormalizedPermissionResult = {
  status: PermissionStatus;
  canAskAgain: boolean;
};

/**
 * Thrown when the Expo module backing a permission is not installed or
 * unavailable in the current binary.
 */
export class PermissionModuleUnavailableError extends Error {
  constructor(permission: PermissionKind, pkg: string, cause?: unknown) {
    super(
      `Permission "${permission}" requires the optional peer dependency ${pkg}. ` +
        `Install it with \`npx expo install ${pkg}\`.`,
      cause !== undefined ? { cause } : undefined,
    );
    this.name = 'PermissionModuleUnavailableError';
  }
}

/**
 * Loads the optional Expo permission driver on demand so apps that only use
 * other `/screens` exports do not crash when a native module is absent.
 */
export function loadPermissionDriver(permission: PermissionKind): PermissionDriver {
  if (permission === 'camera') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('expo-camera') as {
        Camera?: {
          getCameraPermissionsAsync?: () => Promise<RawPermissionResponse>;
          requestCameraPermissionsAsync?: () => Promise<RawPermissionResponse>;
        };
      };
      if (
        typeof mod?.Camera?.getCameraPermissionsAsync === 'function' &&
        typeof mod?.Camera?.requestCameraPermissionsAsync === 'function'
      ) {
        return {
          get: () => mod.Camera!.getCameraPermissionsAsync!(),
          request: () => mod.Camera!.requestCameraPermissionsAsync!(),
        };
      }
      throw new PermissionModuleUnavailableError(permission, 'expo-camera');
    } catch (error) {
      if (error instanceof PermissionModuleUnavailableError) throw error;
      throw new PermissionModuleUnavailableError(permission, 'expo-camera', error);
    }
  }

  if (permission === 'microphone') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('expo-audio') as {
        getRecordingPermissionsAsync?: () => Promise<RawPermissionResponse>;
        requestRecordingPermissionsAsync?: () => Promise<RawPermissionResponse>;
      };
      if (
        typeof mod?.getRecordingPermissionsAsync === 'function' &&
        typeof mod?.requestRecordingPermissionsAsync === 'function'
      ) {
        return {
          get: () => mod.getRecordingPermissionsAsync!(),
          request: () => mod.requestRecordingPermissionsAsync!(),
        };
      }
      throw new PermissionModuleUnavailableError(permission, 'expo-audio');
    } catch (error) {
      if (error instanceof PermissionModuleUnavailableError) throw error;
      throw new PermissionModuleUnavailableError(permission, 'expo-audio', error);
    }
  }

  if (permission === 'location') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('expo-location') as {
        getForegroundPermissionsAsync?: () => Promise<RawPermissionResponse>;
        requestForegroundPermissionsAsync?: () => Promise<RawPermissionResponse>;
      };
      if (
        typeof mod?.getForegroundPermissionsAsync === 'function' &&
        typeof mod?.requestForegroundPermissionsAsync === 'function'
      ) {
        return {
          get: () => mod.getForegroundPermissionsAsync!(),
          request: () => mod.requestForegroundPermissionsAsync!(),
        };
      }
      throw new PermissionModuleUnavailableError(permission, 'expo-location');
    } catch (error) {
      if (error instanceof PermissionModuleUnavailableError) throw error;
      throw new PermissionModuleUnavailableError(permission, 'expo-location', error);
    }
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-notifications') as {
      getPermissionsAsync?: () => Promise<RawPermissionResponse>;
      requestPermissionsAsync?: () => Promise<RawPermissionResponse>;
    };
    if (
      typeof mod?.getPermissionsAsync === 'function' &&
      typeof mod?.requestPermissionsAsync === 'function'
    ) {
      return {
        get: () => mod.getPermissionsAsync!(),
        request: () => mod.requestPermissionsAsync!(),
      };
    }
    throw new PermissionModuleUnavailableError(permission, 'expo-notifications');
  } catch (error) {
    if (error instanceof PermissionModuleUnavailableError) throw error;
    throw new PermissionModuleUnavailableError(permission, 'expo-notifications', error);
  }
}

/** Normalizes heterogeneous Expo permission responses. */
export function normalizePermissionResponse(
  response: RawPermissionResponse,
): NormalizedPermissionResult {
  const status: PermissionStatus =
    response.granted || response.status === 'granted'
      ? 'granted'
      : response.status === 'denied'
        ? 'denied'
        : 'undetermined';
  return {
    status,
    canAskAgain: status === 'granted' ? true : response.canAskAgain !== false,
  };
}
