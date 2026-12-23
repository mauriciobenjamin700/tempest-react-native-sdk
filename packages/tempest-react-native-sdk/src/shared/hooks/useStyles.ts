import type { AppTheme } from '../../styles/theme';

import { useTheme } from './useTheme';

type StyleFactory<T> = (theme: AppTheme) => T;

const styleCache = new WeakMap<AppTheme, WeakMap<StyleFactory<unknown>, unknown>>();

/**
 * Build a component's styles from the current theme, once per theme.
 *
 * The result is cached by theme and by `factory` identity, so declare the
 * factory at module level (an inline arrow builds a new cache entry on every
 * render and defeats the cache). A theme change (mode or overrides) runs the
 * factory again.
 *
 * @param factory - Receives the {@link AppTheme} and returns the styles, typically `StyleSheet.create(...)`.
 * @returns The styles for the current theme.
 *
 * @example
 * const createStyles = (theme: AppTheme) =>
 *   StyleSheet.create({ card: { backgroundColor: theme.colors.surface } });
 *
 * function Card() {
 *   const styles = useStyles(createStyles);
 *   return <View style={styles.card} />;
 * }
 */
export function useStyles<T>(factory: StyleFactory<T>): T {
  const theme = useTheme();
  let themeEntries = styleCache.get(theme);

  if (!themeEntries) {
    themeEntries = new WeakMap<StyleFactory<unknown>, unknown>();
    styleCache.set(theme, themeEntries);
  }

  if (themeEntries.has(factory)) {
    return themeEntries.get(factory) as T;
  }

  const styles = factory(theme);
  themeEntries.set(factory, styles);
  return styles;
}
