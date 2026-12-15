import { StyleSheet } from 'react-native';

import type { AppTheme } from '@/styles';

export function createPickerStyles(theme: AppTheme) {
  return StyleSheet.create({
    frame: {
      gap: theme.spacing.xs,
    },
    frameOpen: {
      zIndex: 1000,
    },
    helper: {
      color: theme.colors.textMuted,
      marginLeft: 2,
    },
    anchor: {
      position: 'relative',
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
      minHeight: 46,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    fieldChip: {
      alignSelf: 'flex-start',
      minHeight: 32,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.full,
    },
    fieldBare: {
      minHeight: 0,
      paddingHorizontal: 0,
      paddingVertical: 0,
      backgroundColor: 'transparent',
      borderWidth: 0,
      borderRadius: 0,
    },
    fieldFocused: {
      borderColor: theme.colors.accent,
    },
    fieldError: {
      borderColor: theme.colors.danger,
    },
    fieldDisabled: {
      opacity: 0.6,
    },
    fieldPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    valueText: {
      flexShrink: 1,
      flexGrow: 1,
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    placeholderText: {
      color: theme.colors.textMuted,
    },
    input: {
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 80,
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
      paddingVertical: theme.spacing.sm,
    },
    triggerInline: {
      flexGrow: 1,
      minWidth: 80,
      alignSelf: 'stretch',
    },
    caret: {
      marginLeft: 'auto',
      paddingLeft: theme.spacing.xs,
    },
    dropdown: {
      position: 'absolute',
      top: '100%',
      left: 0,
      right: 0,
      marginTop: theme.spacing.xs,
      maxHeight: 280,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.shadows.md,
      zIndex: 1000,
    },
    sheetRoot: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.colors.text,
      opacity: theme.mode === 'dark' ? 0.56 : 0.36,
    },
    sheet: {
      maxHeight: '75%',
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xxl,
      gap: theme.spacing.sm,
    },
    sheetHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      gap: theme.spacing.sm,
    },
    sheetTitle: {
      flex: 1,
    },
    sheetSearch: {
      marginHorizontal: theme.spacing.lg,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
    },
    optionActive: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    optionSelected: {
      backgroundColor: theme.colors.accentTint,
    },
    optionDisabled: {
      opacity: 0.45,
    },
    optionCheck: {
      width: 16,
      color: theme.colors.accent,
      fontWeight: '700',
    },
    optionLabel: {
      flex: 1,
      color: theme.colors.text,
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    empty: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      color: theme.colors.textMuted,
    },
  });
}
