import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    form: { width: '100%', gap: theme.spacing.lg },
    field: { gap: theme.spacing.xs },
    social: { gap: theme.spacing.sm },
    dividerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    dividerLine: { flex: 1, height: 1, backgroundColor: theme.colors.border },
    dividerText: { color: theme.colors.textMuted, ...theme.typography.caption },
    link: { color: theme.colors.accent, ...theme.typography.smallBold },
    forgot: { alignSelf: 'flex-end' },
    prompt: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    promptText: { color: theme.colors.textMuted, ...theme.typography.small },
    hints: { gap: theme.spacing.xs, paddingLeft: theme.spacing.sm },
    hintText: { color: theme.colors.textMuted, ...theme.typography.small },
    richLabel: { color: theme.colors.textSecondary, ...theme.typography.smallBold },
  });
}
