import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/**
 * Styles of `Divider`. A solid line is a hairline in `border`; a dashed line
 * is a 1px clip of a 2px dashed box in `borderStrong` (the web `dashed`
 * color). The labelled divider uses the web `--tempest-space-3` gap
 * (`md`) and a `lg` stub for the short side of `align="start" | "end"`.
 *
 * @param theme Active app theme.
 * @returns The component style sheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    horizontal: {
      height: StyleSheet.hairlineWidth,
      width: '100%',
      backgroundColor: theme.colors.border,
    },
    vertical: {
      width: StyleSheet.hairlineWidth,
      alignSelf: 'stretch',
      backgroundColor: theme.colors.border,
    },
    clipHorizontal: {
      height: 1,
      width: '100%',
      overflow: 'hidden',
    },
    clipVertical: {
      width: 1,
      alignSelf: 'stretch',
      overflow: 'hidden',
    },
    dashHorizontal: {
      height: 2,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.colors.borderStrong,
    },
    dashVertical: {
      width: 2,
      flex: 1,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.colors.borderStrong,
    },
    labelled: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      width: '100%',
    },
    grow: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      width: undefined,
    },
    fixed: {
      flexGrow: 0,
      width: theme.spacing.lg,
    },
    label: {
      color: theme.colors.textMuted,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
      fontWeight: '500',
    },
    spacing_none: { marginVertical: 0 },
    spacing_sm: { marginVertical: theme.spacing.sm },
    spacing_md: { marginVertical: theme.spacing.md },
    spacing_lg: { marginVertical: theme.spacing.lg },
    inline_none: { marginHorizontal: 0 },
    inline_sm: { marginHorizontal: theme.spacing.sm },
    inline_md: { marginHorizontal: theme.spacing.md },
    inline_lg: { marginHorizontal: theme.spacing.lg },
  });
}
