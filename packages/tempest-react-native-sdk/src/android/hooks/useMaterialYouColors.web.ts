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
 * build, so this variant never imports it: it returns `{ colors: null,
 * isDynamic: false }` in development and production alike, like the native
 * build does off Android.
 *
 * @param _options - Accepted for API parity; ignored on the web.
 * @returns The inert result.
 */
export function useMaterialYouColors(_options: MaterialYouColorsOptions = {}): MaterialYouColorsResult {
  return INERT_COLORS;
}

/**
 * Web build of `useMaterialYouThemeOverrides`: returns `undefined` ("no
 * overrides") in development and production alike, so a root `_layout`
 * shared with Android can call it.
 *
 * @param _options - Accepted for API parity; ignored on the web.
 * @returns `undefined`.
 */
export function useMaterialYouThemeOverrides(
  _options: Omit<MaterialYouColorsOptions, 'colorScheme'> = {}
): MaterialYouThemeOverrides | undefined {
  return undefined;
}
