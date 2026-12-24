import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    fab: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.full,
      ...theme.shadows.md,
    },
    size_sm: { minWidth: 40, height: 40 },
    size_md: { minWidth: 56, height: 56 },
    size_lg: { minWidth: 72, height: 72 },
    round: { aspectRatio: 1 },
    extended_sm: { paddingHorizontal: theme.spacing.md },
    extended_md: { paddingHorizontal: theme.spacing.lg },
    extended_lg: { paddingHorizontal: theme.spacing.xl },
    variant_primary: { backgroundColor: theme.colors.primarySolid },
    variant_surface: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    bottomRight: { position: 'absolute', right: theme.spacing.xl, bottom: theme.spacing.xl },
    bottomLeft: { position: 'absolute', left: theme.spacing.xl, bottom: theme.spacing.xl },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.5 },
    icon: { alignItems: 'center', justifyContent: 'center' },
    iconText: {
      fontSize: theme.typography.heading.fontSize,
      lineHeight: theme.typography.heading.lineHeight,
    },
    label: {
      fontWeight: '600',
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    label_primary: { color: theme.colors.primaryOnSolid },
    label_surface: { color: theme.colors.text },
  });
}
