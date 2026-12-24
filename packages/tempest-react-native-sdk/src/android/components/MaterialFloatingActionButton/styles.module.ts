import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      overflow: 'hidden',
      ...theme.shadows.md,
      elevation: 6,
    },
    round_sm: { width: 40, height: 40, borderRadius: theme.radius.lg },
    round_md: { width: 56, height: 56, borderRadius: theme.radius.lg },
    round_lg: { width: 72, height: 72, borderRadius: theme.radius.xl },
    extended_sm: { height: 40, paddingHorizontal: theme.spacing.md, borderRadius: theme.radius.full },
    extended_md: { height: 56, paddingHorizontal: theme.spacing.lg, borderRadius: theme.radius.full },
    extended_lg: { height: 72, paddingHorizontal: theme.spacing.xl, borderRadius: theme.radius.full },
    variant_primary: { backgroundColor: theme.colors.primarySolid },
    variant_surface: { backgroundColor: theme.colors.surface },
    labelPrimary: { color: theme.colors.primaryOnSolid },
    labelSurface: { color: theme.colors.text },
    fixed: { position: 'absolute', bottom: theme.spacing.lg },
    bottomRight: { right: theme.spacing.lg },
    bottomLeft: { left: theme.spacing.lg },
    pressed: { opacity: 0.9 },
    disabled: { opacity: 0.5, elevation: 0 },
    label: {
      fontSize: theme.typography.smallBold.fontSize,
      lineHeight: theme.typography.smallBold.lineHeight,
      fontWeight: theme.typography.smallBold.fontWeight,
    },
  });
}
