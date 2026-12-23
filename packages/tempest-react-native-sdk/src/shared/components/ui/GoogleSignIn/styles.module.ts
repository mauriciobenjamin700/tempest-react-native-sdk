import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      borderWidth: 1,
      borderColor: 'transparent',
      alignSelf: 'flex-start',
    },
    size_small: { minHeight: 32, paddingHorizontal: theme.spacing.sm },
    size_medium: { minHeight: 40, paddingHorizontal: theme.spacing.md },
    size_large: { minHeight: 48, paddingHorizontal: theme.spacing.lg },
    shape_rectangular: { borderRadius: theme.radius.sm },
    shape_square: { borderRadius: theme.radius.sm, aspectRatio: 1, paddingHorizontal: 0 },
    shape_pill: { borderRadius: 999 },
    shape_circle: { borderRadius: 999, aspectRatio: 1, paddingHorizontal: 0 },
    theme_outline: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
    theme_filled_blue: { backgroundColor: theme.colors.primarySolid },
    theme_filled_black: { backgroundColor: theme.colors.text },
    mark: { ...theme.typography.smallBold, fontWeight: '700' },
    label: { ...theme.typography.smallBold },
    text_outline: { color: theme.colors.text },
    text_filled_blue: { color: theme.colors.primaryOnSolid },
    text_filled_black: { color: theme.colors.background },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.5 },
  });
}
