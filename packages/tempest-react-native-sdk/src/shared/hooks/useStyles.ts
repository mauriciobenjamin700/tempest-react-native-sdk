import type { AppTheme } from '../../styles/theme';

import { useTheme } from './useTheme';

type StyleFactory<T> = (theme: AppTheme) => T;

const styleCache = new WeakMap<AppTheme, WeakMap<StyleFactory<unknown>, unknown>>();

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
