import { StyleSheet } from 'react-native';

import { MAX_CONTENT_WIDTH } from '@/core/constants/app';
import type { AppTheme } from '@/styles';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    modalRoot: {
      flex: 1,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(15, 23, 42, 0.36)',
    },
    sheetPositioner: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
    sheet: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      borderTopWidth: 1,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      gap: theme.spacing.lg,
      ...theme.shadows.md,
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
    },
    headerText: {
      gap: 2,
    },
    closeButton: {
      width: 44,
      height: 44,
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
    closeButtonPressed: {
      opacity: 0.7,
    },
    section: {
      gap: theme.spacing.sm,
    },
    sectionLabel: {
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    optionsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    chipActive: {
      backgroundColor: theme.colors.accentTint,
      borderColor: theme.colors.accent,
    },
    chipPressed: {
      opacity: 0.75,
    },
    typeDot: {
      width: 8,
      height: 8,
      borderRadius: theme.radius.full,
    },
    typesScrollContent: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    typesMaxHeight: {
      maxHeight: 168,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.xs,
    },
    footerAction: {
      flex: 1,
    },
  });
}
