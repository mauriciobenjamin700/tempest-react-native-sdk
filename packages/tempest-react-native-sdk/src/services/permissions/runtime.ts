import type { PermissionDriver, PermissionKind, RawPermissionResponse } from './types';

export { normalizePermissionResponse } from './normalize';
export type { NormalizedPermissionResult } from './types';

type PermissionCall = (() => Promise<RawPermissionResponse>) | undefined;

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
 * npm package behind each permission, named in
 * {@link PermissionModuleUnavailableError}.
 */
export const PERMISSION_PACKAGES: Record<PermissionKind, string> = {
  camera: 'expo-camera',
  microphone: 'expo-audio',
  location: 'expo-location',
  notifications: 'expo-notifications',
  mediaLibrary: 'expo-image-picker',
};

function toDriver(permission: PermissionKind, get: PermissionCall, request: PermissionCall): PermissionDriver {
  if (typeof get !== 'function' || typeof request !== 'function') {
    throw new PermissionModuleUnavailableError(permission, PERMISSION_PACKAGES[permission]);
  }
  return { get, request };
}

type ModuleLoader = () => Record<string, unknown>;

/**
 * One loader per peer. Each `require` sits directly inside its own `try`:
 * Metro (`transformer.allowOptionalDependencies`) only treats a require as
 * optional at that depth, so nesting it in an `if` would make the peer a hard
 * dependency of every app.
 */
const MODULE_LOADERS: Record<PermissionKind, ModuleLoader> = {
  camera: () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('expo-camera') as Record<string, unknown>;
    } catch (error) {
      throw new PermissionModuleUnavailableError('camera', PERMISSION_PACKAGES.camera, error);
    }
  },
  microphone: () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('expo-audio') as Record<string, unknown>;
    } catch (error) {
      throw new PermissionModuleUnavailableError('microphone', PERMISSION_PACKAGES.microphone, error);
    }
  },
  location: () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('expo-location') as Record<string, unknown>;
    } catch (error) {
      throw new PermissionModuleUnavailableError('location', PERMISSION_PACKAGES.location, error);
    }
  },
  notifications: () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('expo-notifications') as Record<string, unknown>;
    } catch (error) {
      throw new PermissionModuleUnavailableError('notifications', PERMISSION_PACKAGES.notifications, error);
    }
  },
  mediaLibrary: () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('expo-image-picker') as Record<string, unknown>;
    } catch (error) {
      throw new PermissionModuleUnavailableError('mediaLibrary', PERMISSION_PACKAGES.mediaLibrary, error);
    }
  },
};

function bound(target: unknown, name: string): PermissionCall {
  const holder = target as Record<string, unknown> | null | undefined;
  const fn = holder?.[name];
  return typeof fn === 'function' ? () => (fn as () => Promise<RawPermissionResponse>).call(holder) : undefined;
}

/**
 * Loads the optional Expo permission driver on demand so apps that only use
 * other exports do not crash when a native module is absent.
 *
 * `mediaLibrary` reads the
 * photo library (read and write) through `expo-image-picker`.
 *
 * @param permission Which permission.
 * @returns Its `get`/`request` pair.
 * @throws {PermissionModuleUnavailableError} When the peer is missing or lacks the calls.
 */
export function loadPermissionDriver(permission: PermissionKind): PermissionDriver {
  const mod = MODULE_LOADERS[permission]();
  if (permission === 'camera') {
    return toDriver(
      permission,
      bound(mod.Camera, 'getCameraPermissionsAsync'),
      bound(mod.Camera, 'requestCameraPermissionsAsync'),
    );
  }
  if (permission === 'microphone') {
    return toDriver(permission, bound(mod, 'getRecordingPermissionsAsync'), bound(mod, 'requestRecordingPermissionsAsync'));
  }
  if (permission === 'location') {
    return toDriver(
      permission,
      bound(mod, 'getForegroundPermissionsAsync'),
      bound(mod, 'requestForegroundPermissionsAsync'),
    );
  }
  if (permission === 'mediaLibrary') {
    return toDriver(
      permission,
      bound(mod, 'getMediaLibraryPermissionsAsync'),
      bound(mod, 'requestMediaLibraryPermissionsAsync'),
    );
  }
  return toDriver(permission, bound(mod, 'getPermissionsAsync'), bound(mod, 'requestPermissionsAsync'));
}
