import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../styles/theme';

/**
 * Styles of `TrajectoryMap`, from the theme tokens the web CSS module uses
 * (`surface2` background, `border`, `radius.lg`). The web `text-muted` role
 * is the native `textSecondary`.
 *
 * @param theme - Active theme.
 * @returns The style sheet.
 */
export function createStyles(theme: AppTheme) {
  const { colors, radius, typography } = theme;
  return StyleSheet.create({
    map: {
      position: 'relative',
      width: '100%',
      overflow: 'hidden',
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      ...typography.small,
      color: colors.textSecondary,
    },
    marker: {
      position: 'absolute',
      width: 44,
      height: 44,
      marginLeft: -22,
      marginTop: -22,
    },
    attribution: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      paddingHorizontal: 6,
      paddingVertical: 2,
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.sm,
    },
    attributionText: {
      ...typography.caption,
      color: colors.textSecondary,
    },
  });
}
