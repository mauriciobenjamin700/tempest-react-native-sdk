import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/** Opacity suffix of the dimmed backdrop (55%). */
const BACKDROP_ALPHA = '8C';

export function createStyles(theme: AppTheme) {
  const scrim = theme.mode === 'dark' ? theme.colors.background : theme.colors.text;
  return StyleSheet.create({
    backdrop: {
      position: 'absolute',
      backgroundColor: `${scrim}${BACKDROP_ALPHA}`,
    },
    spotlight: {
      position: 'absolute',
      borderRadius: theme.radius.sm,
      borderWidth: 2,
      borderColor: theme.colors.accent,
    },
    card: {
      position: 'absolute',
      width: 320,
      maxWidth: '92%',
      gap: theme.spacing.sm,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surface,
      ...theme.shadows.md,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    content: {
      gap: theme.spacing.sm,
    },
    progress: {
      color: theme.colors.textMuted,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    close: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeText: {
      color: theme.colors.textSecondary,
      fontSize: 20,
    },
    title: {
      color: theme.colors.text,
      fontSize: theme.typography.heading.fontSize,
      lineHeight: theme.typography.heading.lineHeight,
      fontWeight: theme.typography.heading.fontWeight,
    },
    body: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: theme.spacing.sm,
    },
    actions: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    button: {
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.md,
    },
    primary: {
      backgroundColor: theme.colors.primarySolid,
    },
    secondary: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    primaryText: {
      color: theme.colors.primaryOnSolid,
      fontWeight: '600',
    },
    secondaryText: {
      color: theme.colors.text,
      fontWeight: '600',
    },
    skipText: {
      color: theme.colors.textMuted,
      fontWeight: '600',
    },
  });
}
