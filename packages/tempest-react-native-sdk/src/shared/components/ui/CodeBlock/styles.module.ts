import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    filename: {
      flexShrink: 1,
      fontFamily: theme.fonts.mono,
      fontSize: theme.typography.caption.fontSize,
      color: theme.colors.textMuted,
    },
    body: {
      paddingVertical: theme.spacing.md,
    },
    code: {
      minWidth: '100%',
    },
    line: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.md,
      borderLeftWidth: 3,
      borderLeftColor: 'transparent',
    },
    marked: {
      backgroundColor: theme.colors.accentTint,
      borderLeftColor: theme.colors.accent,
    },
    lineNumber: {
      minWidth: 28,
      paddingRight: theme.spacing.md,
      textAlign: 'right',
      fontFamily: theme.fonts.mono,
      fontSize: theme.typography.small.fontSize,
      lineHeight: 22,
      color: theme.colors.textMuted,
    },
    lineContent: {
      fontFamily: theme.fonts.mono,
      fontSize: theme.typography.small.fontSize,
      lineHeight: 22,
      color: theme.colors.text,
    },
    wrapContent: {
      flexShrink: 1,
    },
    plain: { color: theme.colors.text },
    comment: { color: theme.colors.textMuted, fontStyle: 'italic' },
    string: { color: theme.colors.success },
    number: { color: theme.colors.warning },
    keyword: { color: theme.colors.accent, fontWeight: '600' },
    literal: { color: theme.colors.warning },
    function: { color: theme.colors.accent },
    punctuation: { color: theme.colors.textSecondary },
    tag: { color: theme.colors.danger },
    attribute: { color: theme.colors.warning },
    property: { color: theme.colors.textSecondary },
  });
}
