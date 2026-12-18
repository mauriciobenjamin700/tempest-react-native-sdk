import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: {
      gap: theme.spacing.md,
    },
    text: {
      color: theme.colors.text,
      fontSize: theme.typography.default.fontSize,
      lineHeight: theme.typography.default.lineHeight,
    },
    h1: { fontSize: 24, lineHeight: 32, fontWeight: '600', color: theme.colors.text },
    h2: { fontSize: 20, lineHeight: 28, fontWeight: '600', color: theme.colors.text },
    h3: { fontSize: 18, lineHeight: 26, fontWeight: '600', color: theme.colors.text },
    h4: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: theme.colors.text },
    strong: { fontWeight: '700' },
    em: { fontStyle: 'italic' },
    del: { textDecorationLine: 'line-through' },
    link: {
      color: theme.colors.accent,
      textDecorationLine: 'underline',
    },
    inlineCode: {
      fontFamily: theme.fonts.mono,
      fontSize: theme.typography.small.fontSize,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    image: {
      width: '100%',
      aspectRatio: 16 / 9,
      borderRadius: theme.radius.sm,
    },
    pre: {
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    preText: {
      fontFamily: theme.fonts.mono,
      fontSize: theme.typography.small.fontSize,
      lineHeight: 22,
      color: theme.colors.text,
    },
    quote: {
      gap: theme.spacing.sm,
      paddingLeft: theme.spacing.md,
      borderLeftWidth: 3,
      borderLeftColor: theme.colors.border,
    },
    rule: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.colors.border,
    },
    list: {
      gap: theme.spacing.xs,
    },
    item: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    marker: {
      minWidth: 18,
      textAlign: 'right',
      color: theme.colors.textSecondary,
      fontSize: theme.typography.default.fontSize,
      lineHeight: theme.typography.default.lineHeight,
    },
    itemBody: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    table: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.sm,
    },
    row: {
      flexDirection: 'row',
    },
    cell: {
      minWidth: 96,
      maxWidth: 240,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    headCell: {
      backgroundColor: theme.colors.surfaceSubtle,
      borderTopWidth: 0,
    },
    headText: {
      fontWeight: '600',
    },
  });
}
