import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/**
 * Styles of {@link Kanban}. `columnDragSource` lifts the column that owns the
 * dragged card with `zIndex` only: an Android `elevation` would also paint a
 * material shadow around the whole (opaque, rounded) column for the length of
 * the drag, and Fabric already honours `zIndex` between siblings.
 *
 * @param theme - Active theme.
 * @returns The board stylesheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    board: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      padding: theme.spacing.xs,
    },
    column: {
      width: 272,
      padding: theme.spacing.sm,
      gap: theme.spacing.sm,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    columnActive: {
      borderColor: theme.colors.accent,
      backgroundColor: theme.colors.accentTint,
    },
    columnLocked: {
      opacity: 0.7,
    },
    columnHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.xs,
    },
    columnTitle: {
      flexShrink: 1,
      color: theme.colors.text,
      fontSize: theme.typography.smallBold.fontSize,
      lineHeight: theme.typography.smallBold.lineHeight,
      fontWeight: '600',
    },
    count: {
      minWidth: 22,
      paddingHorizontal: theme.spacing.xs,
      borderRadius: theme.radius.full,
      overflow: 'hidden',
      textAlign: 'center',
      color: theme.colors.textSecondary,
      backgroundColor: theme.colors.surface,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    columnDragSource: {
      zIndex: 10,
    },
    cards: {
      gap: theme.spacing.sm,
    },
    card: {
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    cardActive: {
      zIndex: 10,
      opacity: 0.9,
      borderColor: theme.colors.accent,
      ...theme.shadows.md,
    },
    cardText: {
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    empty: {
      paddingVertical: theme.spacing.lg,
      textAlign: 'center',
      color: theme.colors.textMuted,
      fontSize: theme.typography.small.fontSize,
    },
  });
}
