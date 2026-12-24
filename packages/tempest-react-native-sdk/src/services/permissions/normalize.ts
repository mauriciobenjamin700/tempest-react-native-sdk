import type { NormalizedPermissionResult, PermissionStatus, RawPermissionResponse } from './types';

/** Ported from expo-notifications' `IosAuthorizationStatus.PROVISIONAL`. */
const IOS_PROVISIONAL_AUTHORIZATION = 3;

/**
 * Whether the response carries iOS provisional notification authorization
 * (`ios.status` of `expo-notifications`). Other modules' `ios` details have no
 * `status` and read as `false`.
 *
 * @param response A raw Expo permission response.
 * @returns `true` for provisional notification authorization.
 */
function isIosProvisional(response: RawPermissionResponse): boolean {
  const ios = response.ios as { status?: unknown } | undefined;
  return ios?.status === IOS_PROVISIONAL_AUTHORIZATION;
}

/**
 * Normalizes heterogeneous Expo permission responses. A granted permission
 * always reports `canAskAgain: true`; a missing `canAskAgain` counts as `true`.
 * iOS provisional notification authorization counts as granted, as in the
 * push client, so the pre-permission prompt does not show for it.
 *
 * @param response What a `get*`/`request*PermissionsAsync` call resolved.
 * @returns The status and whether the OS still shows its dialog.
 */
export function normalizePermissionResponse(response: RawPermissionResponse): NormalizedPermissionResult {
  const status: PermissionStatus =
    response.granted || response.status === 'granted' || isIosProvisional(response)
      ? 'granted'
      : response.status === 'denied'
        ? 'denied'
        : 'undetermined';
  return {
    status,
    canAskAgain: status === 'granted' ? true : response.canAskAgain !== false,
  };
}
