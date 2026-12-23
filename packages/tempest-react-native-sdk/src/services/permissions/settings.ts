import { Linking } from 'react-native';

/**
 * Opens the app's page in the system settings, where a permission the OS no
 * longer asks for can be turned on. A runtime without a settings app is
 * ignored rather than reported: react-native-web's `Linking` has no
 * `openSettings` at all, and a native call may reject.
 */
export function openAppSettings(): void {
  const open = (Linking as { openSettings?: () => Promise<void> }).openSettings;
  if (typeof open !== 'function') return;
  try {
    Promise.resolve(open.call(Linking)).catch(() => undefined);
  } catch {
    return;
  }
}
