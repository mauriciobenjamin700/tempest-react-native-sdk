import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/**
 * Static styles of `Badge`; tone colors come from `badgePaint`. `md` is the
 * original native size. The `sm` vertical padding `2`, `lg` vertical padding
 * `6` and the `sm` label `11`/`14` are off the spacing/type scales and match
 * the native `Tag` steps.
 *
 * @param theme Active app theme.
 * @returns The component style sheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      borderRadius: theme.radius.full,
    },
    square: {
      borderRadius: theme.radius.sm,
    },
    size_sm: {
      paddingVertical: 2,
      paddingHorizontal: theme.spacing.sm,
    },
    size_md: {
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
    },
    size_lg: {
      paddingVertical: 6,
      paddingHorizontal: theme.spacing.lg,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: theme.radius.full,
    },
    label: {
      fontWeight: '600',
    },
    label_sm: {
      fontSize: 11,
      lineHeight: 14,
    },
    label_md: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
    label_lg: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.small.lineHeight,
    },
  });
}
