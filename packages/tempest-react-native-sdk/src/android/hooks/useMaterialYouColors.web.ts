import { assertAndroidPlatform } from '../platform';
import type {
  MaterialYouColorsOptions,
  MaterialYouColorsResult,
  MaterialYouThemeOverrides,
} from './useMaterialYouColors';

export type {
  MaterialYouColorsOptions,
  MaterialYouColorsResult,
  MaterialYouThemeOverrides,
} from './useMaterialYouColors';

const INERT_COLORS: MaterialYouColorsResult = { colors: null, isDynamic: false };

/**
 * Web build of `useMaterialYouColors`. `@expo/ui/jetpack-compose` has no web
 * build, so this variant never imports it: it throws the Android-only error
 * in development and returns `{ colors: null, isDynamic: false }` in
 * production.
 *
 * @param _options - Accepted for API parity; ignored on the web.
 * @returns The inert result.
 */
export function useMaterialYouColors(_options: MaterialYouColorsOptions = {}): MaterialYouColorsResult {
  assertAndroidPlatform('useMaterialYouColors');
  return INERT_COLORS;
}

/**
 * Web build of `useMaterialYouThemeOverrides`: throws the Android-only error
 * in development and returns `undefined` ("no overrides") in production.
 *
 * @param _options - Accepted for API parity; ignored on the web.
 * @returns `undefined`.
 */
export function useMaterialYouThemeOverrides(
  _options: Omit<MaterialYouColorsOptions, 'colorScheme'> = {}
): MaterialYouThemeOverrides | undefined {
  assertAndroidPlatform('useMaterialYouThemeOverrides');
  return undefined;
}
