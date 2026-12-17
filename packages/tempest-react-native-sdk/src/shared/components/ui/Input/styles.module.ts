import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/**
 * Minimum height of the `md` field in density-independent pixels. `sm` and
 * `lg` step down/up by `theme.spacing.sm`, keeping the 8dp rhythm of the web
 * SDK `--tempest-control-height-*` scale while the native `md` stays at the
 * historical 46dp touch-friendly height.
 */
export const INPUT_MD_MIN_HEIGHT = 46;

/**
 * Builds the {@link Input} styles from the active theme.
 *
 * @param theme - Active app theme.
 * @returns The style sheet, including one `field_<size>`/`input_<size>` pair
 *   per input size (`sm`, `md`, `lg`).
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.xs,
    },
    label: {
      marginLeft: 2,
    },
    fieldContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    field_sm: {
      paddingHorizontal: theme.spacing.sm,
      minHeight: INPUT_MD_MIN_HEIGHT - theme.spacing.sm,
    },
    field_md: {
      paddingHorizontal: theme.spacing.md,
      minHeight: INPUT_MD_MIN_HEIGHT,
    },
    field_lg: {
      paddingHorizontal: theme.spacing.lg,
      minHeight: INPUT_MD_MIN_HEIGHT + theme.spacing.sm,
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
    input: {
      flex: 1,
      color: theme.colors.text,
      paddingVertical: theme.spacing.sm,
    },
    input_sm: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      paddingVertical: theme.spacing.xs,
    },
    input_md: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    input_lg: {
      fontSize: theme.typography.default.fontSize,
      lineHeight: theme.typography.default.lineHeight,
    },
    hintText: {
      color: theme.colors.textMuted,
      marginLeft: 2,
    },
    errorText: {
      color: theme.colors.danger,
      marginLeft: 2,
    },
  });
}
