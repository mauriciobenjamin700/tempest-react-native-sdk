import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/**
 * Styles of `Tag`. Spacing, radius, colors and type use theme tokens where the
 * scale has a matching step. Values off the scale have no token: the `sm`
 * vertical padding `2`, `md` horizontal padding `10`, `lg` vertical padding
 * `6` and the `16` remove hit box are ported verbatim from the web SDK `Tag`
 * CSS; the `sm` label `11`/`14` stands in for the web `--tempest-text-2xs`
 * step, which the native typography scale (smallest: `caption`) lacks.
 *
 * Colors follow the web `Tag`: each tone's tint carries its readable ink
 * (`primaryOnSoft`, `<status>Fg`), not the base color, which measured under
 * 4.5:1 on its own tint (`accent` 3.83:1, `danger` 4.41:1 in light).
 *
 * @param theme Active app theme.
 * @returns The component style sheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      alignSelf: 'flex-start',
      maxWidth: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      borderRadius: theme.radius.full,
    },
    size_sm: {
      paddingVertical: 2,
      paddingHorizontal: theme.spacing.sm,
    },
    size_md: {
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: 10,
    },
    size_lg: {
      paddingVertical: 6,
      paddingHorizontal: theme.spacing.md,
    },
    variant_neutral: {
      backgroundColor: theme.colors.surfaceSubtle,
    },
    variant_primary: {
      backgroundColor: theme.colors.accentTint,
    },
    variant_success: {
      backgroundColor: theme.colors.successTint,
    },
    variant_warning: {
      backgroundColor: theme.colors.warningTint,
    },
    variant_danger: {
      backgroundColor: theme.colors.dangerTint,
    },
    variant_info: {
      backgroundColor: theme.colors.infoTint,
    },
    label: {
      flexShrink: 1,
      fontWeight: '500',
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
    text_neutral: {
      color: theme.colors.text,
    },
    text_primary: {
      color: theme.colors.primaryOnSoft,
    },
    text_success: {
      color: theme.colors.successFg,
    },
    text_warning: {
      color: theme.colors.warningFg,
    },
    text_danger: {
      color: theme.colors.dangerFg,
    },
    text_info: {
      color: theme.colors.infoFg,
    },
    remove: {
      width: 16,
      height: 16,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.full,
    },
    removePressed: {
      backgroundColor: theme.colors.border,
    },
    removeIcon: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
  });
}
