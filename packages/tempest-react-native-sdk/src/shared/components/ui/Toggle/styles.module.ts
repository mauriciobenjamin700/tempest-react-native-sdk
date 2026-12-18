import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: 'transparent',
      backgroundColor: theme.colors.surface,
    },
    size_sm: {
      minHeight: 28,
      paddingHorizontal: theme.spacing.sm,
    },
    size_md: {
      minHeight: 36,
      paddingHorizontal: theme.spacing.md,
    },
    size_lg: {
      minHeight: 44,
      paddingHorizontal: theme.spacing.lg,
    },
    outline: {
      backgroundColor: 'transparent',
      borderColor: theme.colors.border,
    },
    on: {
      backgroundColor: theme.colors.accentTint,
      borderColor: theme.colors.accentTint,
    },
    outlineOn: {
      borderColor: theme.colors.accent,
    },
    touching: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.55,
    },
    label: {
      color: theme.colors.text,
      fontWeight: '500',
    },
    label_sm: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    label_md: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    label_lg: {
      fontSize: theme.typography.default.fontSize,
      lineHeight: theme.typography.default.lineHeight,
    },
    labelOn: {
      color: theme.colors.accent,
    },
  });
}
