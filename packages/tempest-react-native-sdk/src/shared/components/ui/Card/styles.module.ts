import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

/**
 * Styles of `Card`. A sectioned card (title, actions or footer) drops its
 * own padding; header and footer get `md` vertical padding plus the
 * `inset_*` horizontal step and the body the `padding_*` step. The `128`
 * title floor ports the web `--tempest-card-title-min` (`8rem`).
 *
 * @param theme Active app theme.
 * @returns The component style sheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    variant_elevated: {
      backgroundColor: theme.colors.surface,
      ...theme.shadows.sm,
    },
    variant_subtle: {
      backgroundColor: theme.colors.surfaceSubtle,
      borderColor: 'transparent',
    },
    variant_outlined: {
      backgroundColor: theme.colors.surface,
    },
    padding_none: {
      padding: 0,
    },
    padding_sm: {
      padding: theme.spacing.md,
    },
    padding_md: {
      padding: theme.spacing.lg,
    },
    padding_lg: {
      padding: theme.spacing.xl,
    },
    inset_none: { paddingHorizontal: 0 },
    inset_sm: { paddingHorizontal: theme.spacing.md },
    inset_md: { paddingHorizontal: theme.spacing.lg },
    inset_lg: { paddingHorizontal: theme.spacing.xl },
    header: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    titleSlot: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      minWidth: 128,
    },
    title: {
      fontWeight: '600',
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: theme.spacing.sm,
      maxWidth: '100%',
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.md,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
  });
}
