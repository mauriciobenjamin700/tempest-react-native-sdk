type ExpoApplicationModule = {
  nativeApplicationVersion?: string | null;
};

type ExpoUpdatesModule = {
  reloadAsync?: () => Promise<void>;
  checkForUpdateAsync?: () => Promise<{ isAvailable: boolean }>;
  fetchUpdateAsync?: () => Promise<{ isNew: boolean }>;
};

/**
 * Reads `nativeApplicationVersion` from `expo-application` when installed.
 */
export function getNativeAppVersion(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-application') as ExpoApplicationModule | null | undefined;
    return typeof mod?.nativeApplicationVersion === 'string'
      ? mod.nativeApplicationVersion
      : null;
  } catch {
    return null;
  }
}

/**
 * Reloads the app via `expo-updates` when an OTA update is available.
 *
 * @returns `true` if `reloadAsync` was invoked, `false` otherwise.
 */
export async function reloadOtaUpdate(): Promise<boolean> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-updates') as ExpoUpdatesModule | null | undefined;
    if (typeof mod?.reloadAsync !== 'function') return false;
    await mod.reloadAsync();
    return true;
  } catch {
    return false;
  }
}
