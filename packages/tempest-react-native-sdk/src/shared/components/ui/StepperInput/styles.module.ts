import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/**
 * Styles of `StepperInput`, mirroring the web SDK `StepperInput.module.css`:
 * a bordered row with square 28/36/44px buttons per size.
 *
 * @param theme - Active theme.
 * @returns The style sheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      alignSelf: 'flex-start',
      gap: theme.spacing.xs,
    },
    label: {
      ...theme.typography.small,
      fontWeight: '500',
      color: theme.colors.text,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    disabled: {
      opacity: 0.5,
    },
    button: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    button_sm: { width: 28, height: 28 },
    button_md: { width: 36, height: 36 },
    button_lg: { width: 44, height: 44 },
    buttonPressed: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    glyph: {
      fontWeight: '600',
      color: theme.colors.text,
    },
    glyphDisabled: {
      color: theme.colors.textMuted,
    },
    value: {
      minWidth: 24,
      paddingHorizontal: theme.spacing.md,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
      color: theme.colors.text,
    },
    text_sm: { fontSize: theme.typography.small.fontSize },
    text_md: { fontSize: theme.typography.default.fontSize },
    text_lg: { fontSize: theme.typography.heading.fontSize },
  });
}
