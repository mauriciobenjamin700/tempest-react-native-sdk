import { createContext } from 'react';

import type { CreateThemeOptions } from '../../styles/generateTheme';
import type { ThemeOverrides } from '../../styles/theme';

/** The `themeOverrides` of `TempestProvider`, one entry per scheme. */
export type ThemeOverridesByMode = {
  light?: ThemeOverrides | CreateThemeOptions;
  dark?: ThemeOverrides | CreateThemeOptions;
};

/**
 * The app's `themeOverrides`, published by `TempestProvider` so a
 * `ThemeScope` can build its forced scheme with the same brand. Internal:
 * not exported from a public subpath.
 */
export const ThemeOverridesContext = createContext<ThemeOverridesByMode | undefined>(undefined);
