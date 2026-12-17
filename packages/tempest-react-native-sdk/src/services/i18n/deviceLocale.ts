import { getLocales } from 'expo-localization';

/**
 * Picks the device locale that best matches `availableLocales`, reading the
 * user's ordered preferences from `expo-localization` (`getLocales()`).
 *
 * Each preference is tried as an exact `languageTag` (`pt-BR`), then by
 * `languageCode` against an available tag with the same language (`pt` matches
 * `pt-PT`). Native-only addition: the web SDK has no device-locale helper.
 * On Android the user can change the language while the app runs; call it again
 * when the app returns to the foreground if that matters.
 *
 * @param availableLocales - Locales the catalog supports. When empty, the first
 *   device tag is returned as is.
 * @returns The matching locale, or `null` when nothing matches or the native
 *   module is unavailable.
 */
export function resolveDeviceLocale(availableLocales: readonly string[] = []): string | null {
  let preferences: { languageTag: string; languageCode: string | null }[];
  try {
    preferences = getLocales();
  } catch {
    return null;
  }
  if (availableLocales.length === 0) return preferences[0]?.languageTag ?? null;
  const lowered = availableLocales.map((locale) => locale.toLowerCase());
  for (const { languageTag, languageCode } of preferences) {
    const exact = lowered.indexOf(languageTag.toLowerCase());
    if (exact >= 0) return availableLocales[exact];
    if (!languageCode) continue;
    const language = languageCode.toLowerCase();
    const partial = lowered.findIndex((locale) => locale.split('-')[0] === language);
    if (partial >= 0) return availableLocales[partial];
  }
  return null;
}
