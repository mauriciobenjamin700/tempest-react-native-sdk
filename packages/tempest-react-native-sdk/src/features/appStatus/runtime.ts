type ExpoApplicationModule = {
  nativeApplicationVersion?: string | null;
};

type ExpoUpdatesModule = {
  isEnabled?: boolean;
  checkForUpdateAsync?: () => Promise<{ isAvailable: boolean }>;
  fetchUpdateAsync?: () => Promise<{ isNew: boolean }>;
  reloadAsync?: () => Promise<void>;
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
 * Checks, fetches and applies an OTA update via `expo-updates` when available.
 *
 * Follows the safe sequence `isEnabled` -> `checkForUpdateAsync()` ->
 * `fetchUpdateAsync()` -> `reloadAsync()` so `preferOta` never triggers a
 * reload loop when no new bundle exists.
 *
 * @returns `true` if `reloadAsync` was invoked for a newly fetched update,
 *   `false` otherwise (caller should fall back to the store URL).
 */
export async function reloadOtaUpdate(): Promise<boolean> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-updates') as ExpoUpdatesModule | null | undefined;
    if (!mod || mod.isEnabled !== true) return false;
    if (typeof mod.checkForUpdateAsync !== 'function') return false;
    if (typeof mod.fetchUpdateAsync !== 'function') return false;
    if (typeof mod.reloadAsync !== 'function') return false;

    const check = await mod.checkForUpdateAsync();
    if (!check?.isAvailable) return false;

    const fetched = await mod.fetchUpdateAsync();
    if (!fetched?.isNew) return false;

    await mod.reloadAsync();
    return true;
  } catch {
    return false;
  }
}
