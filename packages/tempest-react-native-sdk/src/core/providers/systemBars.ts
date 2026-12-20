import { Platform } from 'react-native';

import type { ThemeMode } from '../../styles/theme';

type NavigationBarStyle = 'auto' | 'inverted' | 'light' | 'dark';

type NavigationBarModule = {
  NavigationBar?: {
    setStyle?: (style: NavigationBarStyle) => void;
  };
};

type SystemUiModule = {
  setBackgroundColorAsync?: (color: string) => Promise<void>;
};

let cachedNavigationBar: NavigationBarModule | null | undefined;
let cachedSystemUi: SystemUiModule | null | undefined;

/**
 * Loads `expo-navigation-bar` on demand so it stays an optional peer.
 *
 * The `require` sits directly inside the `try` block so Metro treats it as an
 * optional dependency when `transformer.allowOptionalDependencies` is enabled.
 */
function loadNavigationBar(): NavigationBarModule | null {
  if (cachedNavigationBar !== undefined) return cachedNavigationBar;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-navigation-bar') as NavigationBarModule | null | undefined;
    cachedNavigationBar = mod ?? null;
  } catch {
    cachedNavigationBar = null;
  }
  return cachedNavigationBar;
}

/**
 * Loads `expo-system-ui` on demand so it stays an optional peer.
 *
 * The `require` sits directly inside the `try` block so Metro treats it as an
 * optional dependency when `transformer.allowOptionalDependencies` is enabled.
 */
function loadSystemUi(): SystemUiModule | null {
  if (cachedSystemUi !== undefined) return cachedSystemUi;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-system-ui') as SystemUiModule | null | undefined;
    cachedSystemUi = mod ?? null;
  } catch {
    cachedSystemUi = null;
  }
  return cachedSystemUi;
}

/**
 * Resets the cached optional module references. Intended for unit tests.
 */
export function resetSystemBarsCache(): void {
  cachedNavigationBar = undefined;
  cachedSystemUi = undefined;
}

/**
 * Synchronizes the native system navigation bar style (Android) and the root
 * window background color with the active Tempest theme.
 *
 * Under Android 15/16 edge-to-edge (enabled by default in Expo SDK 58), the
 * system draws the navigation bar over the app window. On Xiaomi/Redmi devices
 * (MIUI/HyperOS), updating only `StatusBar` leaves the bottom navigation bar
 * buttons and background scrim out of sync with runtime theme switches, causing
 * visual glitches and poor contrast.
 *
 * Both `expo-navigation-bar` and `expo-system-ui` are optional peers loaded
 * lazily; when absent or unsupported, calls are safely ignored.
 *
 * @param mode Resolved theme mode (`light` or `dark`).
 * @param backgroundColor Resolved background color token for the root window.
 */
export function syncSystemBars(mode: ThemeMode, backgroundColor: string): void {
  const systemUi = loadSystemUi();
  if (typeof systemUi?.setBackgroundColorAsync === 'function') {
    Promise.resolve(systemUi.setBackgroundColorAsync(backgroundColor)).catch(() => undefined);
  }

  if (Platform.OS !== 'android') return;

  const navigationBar = loadNavigationBar();
  if (typeof navigationBar?.NavigationBar?.setStyle === 'function') {
    try {
      navigationBar.NavigationBar.setStyle(mode === 'dark' ? 'light' : 'dark');
    } catch {
      return;
    }
  }
}
