import type { NormalizedPermissionResult, PermissionStatus, RawPermissionResponse } from './types';

/**
 * Normalizes heterogeneous Expo permission responses. A granted permission
 * always reports `canAskAgain: true`; a missing `canAskAgain` counts as `true`.
 *
 * @param response What a `get*`/`request*PermissionsAsync` call resolved.
 * @returns The status and whether the OS still shows its dialog.
 */
export function normalizePermissionResponse(response: RawPermissionResponse): NormalizedPermissionResult {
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
