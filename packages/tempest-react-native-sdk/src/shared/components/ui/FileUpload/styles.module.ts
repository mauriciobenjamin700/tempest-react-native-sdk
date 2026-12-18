import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.sm,
    },
    label: {
      color: theme.colors.text,
      fontWeight: '600',
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    dropzone: {
      alignItems: 'center',
      gap: theme.spacing.xs,
      padding: theme.spacing.xl,
      borderRadius: theme.radius.md,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    pressed: {
      borderColor: theme.colors.accent,
      backgroundColor: theme.colors.accentTint,
    },
    disabled: {
      opacity: 0.5,
    },
    title: {
      color: theme.colors.text,
      textAlign: 'center',
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    subtitle: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    file: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    fileInfo: {
      flex: 1,
    },
    fileName: {
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    fileMeta: {
      color: theme.colors.textMuted,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    remove: {
      padding: theme.spacing.xs,
    },
  });
}
