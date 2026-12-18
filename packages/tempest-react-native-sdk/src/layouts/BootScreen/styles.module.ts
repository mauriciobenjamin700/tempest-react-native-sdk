import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../styles/theme';

/**
 * Builds the {@link BootScreen} styles from the active theme.
 *
 * @param theme - Active app theme.
 * @returns A full-screen, centered container painted with the theme
 *   background.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.background,
    },
  });
}
