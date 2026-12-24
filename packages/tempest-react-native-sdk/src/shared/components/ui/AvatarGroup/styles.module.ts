import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/**
 * Styles of `AvatarGroup`. Overlaps use the spacing scale where it has a
 * matching step (`md`, `lg`); the `xs` (`-8`), `sm` (`-10`) and `xl` (`-22`)
 * overlaps, the `xs` chip text `10`/`12` and the `2` ring width have no token and are ported verbatim from the web SDK `AvatarGroup` CSS.
 *
 * @param theme Active app theme.
 * @returns The component style sheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    group: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
    },
    slot: {
      borderRadius: theme.radius.full,
      borderWidth: 2,
      borderColor: theme.colors.background,
    },
    overlap_xs: {
      marginStart: -8,
    },
    overlap_sm: {
      marginStart: -10,
    },
    overlap_md: {
      marginStart: -theme.spacing.md,
    },
    overlap_lg: {
      marginStart: -theme.spacing.lg,
    },
    overlap_xl: {
      marginStart: -22,
    },
    overflow: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    overflowPressed: {
      backgroundColor: theme.colors.border,
    },
    chip_xs: {
      width: 24,
      height: 24,
    },
    chip_sm: {
      width: 32,
      height: 32,
    },
    chip_md: {
      width: 44,
      height: 44,
    },
    chip_lg: {
      width: 64,
      height: 64,
    },
    chip_xl: {
      width: 80,
      height: 80,
    },
    overflowText: {
      color: theme.colors.textSecondary,
      fontWeight: '500',
      fontVariant: ['tabular-nums'],
    },
    text_xs: {
      fontSize: 10,
      lineHeight: 12,
    },
    text_sm: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    text_md: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    text_lg: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
    text_xl: {
      fontSize: theme.typography.default.fontSize,
      lineHeight: theme.typography.default.lineHeight,
    },
  });
}
