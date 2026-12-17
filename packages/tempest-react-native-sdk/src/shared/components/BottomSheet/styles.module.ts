import { StyleSheet } from 'react-native';

import { MAX_CONTENT_WIDTH } from '../../../core/constants/app';
import type { AppTheme } from '../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    modalRoot: {
      flex: 1,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor:
        theme.mode === 'dark'
          ? 'rgba(0, 0, 0, 0.56)'
          : 'rgba(15, 23, 42, 0.36)',
    },
    sheetPositioner: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'flex-end',
      alignItems: 'center',
    },
    sheet: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      maxHeight: '90%',
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.xl + 8,
      borderTopRightRadius: theme.radius.xl + 8,
      borderTopWidth: 1,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      gap: theme.spacing.md,
      ...theme.shadows.md,
    },
    dragArea: {
      gap: theme.spacing.md,
    },
    grabberWrapper: {
      alignItems: 'center',
      paddingVertical: theme.spacing.xs,
    },
    grabber: {
      width: 38,
      height: 4,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.border,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    headerText: {
      flex: 1,
      gap: 2,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    closeButton: {
      width: 36,
      height: 36,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surfaceSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeButtonPressed: {
      opacity: 0.7,
    },
    closeGlyph: {
      lineHeight: 22,
      textAlign: 'center',
    },
    body: {
      flexShrink: 1,
    },
    bodyScroll: {
      flexShrink: 1,
    },
    bodyContent: {
      gap: theme.spacing.md,
    },
    footer: {
      paddingTop: theme.spacing.xs,
    },
  });
}
