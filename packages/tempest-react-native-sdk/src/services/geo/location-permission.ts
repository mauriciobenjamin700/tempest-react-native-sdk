import { askThroughGate } from '../permissions/gate';
import type { PermissionPromptGate } from '../permissions/promptTypes';
import type { PermissionDriver } from '../permissions/types';

import type { LocationModule } from './location-runtime';

/**
 * The foreground location permission as a prompt driver.
 *
 * @param expoLocation The loaded `expo-location`.
 * @returns Its read/request pair.
 */
export function locationPermissionDriver(expoLocation: LocationModule): PermissionDriver {
  return {
    get: () => expoLocation.getForegroundPermissionsAsync(),
    request: () => expoLocation.requestForegroundPermissionsAsync(),
  };
}

/**
 * Asks for the foreground location permission, through the prompt when the
 * app opted in.
 *
 * @param expoLocation The loaded `expo-location`.
 * @param gate The prompt gate, or `null`/`undefined` for the system dialog only.
 * @returns Whether the permission is granted.
 */
export async function requestLocationPermission(
  expoLocation: LocationModule,
  gate: PermissionPromptGate | null | undefined,
): Promise<boolean> {
  if (gate) {
    return (await askThroughGate(gate, 'location', locationPermissionDriver(expoLocation))) === 'granted';
  }
  const permission = await expoLocation.requestForegroundPermissionsAsync();
  return Boolean(permission?.granted);
}
