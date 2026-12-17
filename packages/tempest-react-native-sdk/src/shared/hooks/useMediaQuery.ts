import { useEffect, useState } from 'react';
import { Platform, useColorScheme, useWindowDimensions } from 'react-native';

import { matchNativeMediaQuery } from './mediaQuery';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

function browserMatchMedia(): ((query: string) => MediaQueryList) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null;
}

/**
 * Subscribes to a CSS media query and re-renders when it starts or stops
 * matching.
 *
 * On the web (react-native-web) the query goes to `window.matchMedia`, so
 * every feature works as in the web SDK. On Android and iOS there is no CSS
 * engine: the query is evaluated against `useWindowDimensions`,
 * `useColorScheme` and the reduced-motion setting, which covers
 * `min/max-width`, `min/max-height`, `orientation`, `prefers-color-scheme`
 * and `prefers-reduced-motion` (combined with `and`, `,` and `not`). Other
 * features (`hover`, `pointer`, resolution) report `false` on native.
 *
 * Same API as the web SDK's `useMediaQuery`.
 *
 * @param query A CSS media query, e.g. `"(max-width: 768px)"`.
 * @returns Whether the query matches.
 */
export function useMediaQuery(query: string): boolean {
  const { width, height } = useWindowDimensions();
  const colorScheme = useColorScheme();
  const reducedMotion = usePrefersReducedMotion();
  const matchMedia = browserMatchMedia();
  const [browser, setBrowser] = useState(() => ({
    query,
    matches: matchMedia ? matchMedia(query).matches : false,
  }));

  useEffect(() => {
    const match = browserMatchMedia();
    if (!match) return;
    const list = match(query);
    const sync = () => setBrowser({ query, matches: list.matches });
    list.addEventListener('change', sync);
    return () => list.removeEventListener('change', sync);
  }, [query]);

  if (matchMedia) {
    return browser.query === query ? browser.matches : matchMedia(query).matches;
  }
  return matchNativeMediaQuery(query, { width, height, colorScheme, reducedMotion });
}
