import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.colors.background },
    split: { flexDirection: 'row' },
    stacked: { flexDirection: 'column' },
    card: { justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
    aside: { backgroundColor: theme.colors.primarySolid, padding: theme.spacing.xl, gap: theme.spacing.lg },
    asideSplit: { flex: 1, justifyContent: 'center' },
    asideStacked: { paddingBottom: theme.spacing.xxxl },
    asideText: { color: theme.colors.primaryOnSolid, ...theme.typography.heading },
    back: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, alignSelf: 'flex-start' },
    backText: { color: theme.colors.primaryOnSolid, ...theme.typography.smallBold },
    cardBackText: { color: theme.colors.accent, ...theme.typography.smallBold },
    panel: { flex: 1 },
    panelStacked: { marginTop: -theme.spacing.xl },
    scrollContent: { flexGrow: 1 },
    sheet: {
      flexGrow: 1,
      backgroundColor: theme.colors.surface,
      padding: theme.spacing.xl,
      gap: theme.spacing.lg,
    },
    sheetStacked: { borderTopLeftRadius: theme.radius.xl, borderTopRightRadius: theme.radius.xl },
    sheetSplit: { justifyContent: 'center', maxWidth: 480, width: '100%', alignSelf: 'center' },
    sheetCard: {
      flexGrow: 0,
      width: '100%',
      maxWidth: 440,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.shadows.md,
    },
    cardBack: { width: '100%', maxWidth: 440, marginBottom: theme.spacing.md },
    header: { gap: theme.spacing.xs },
    title: { color: theme.colors.text, ...theme.typography.subtitle },
    subtitle: { color: theme.colors.textSecondary, ...theme.typography.default },
    footer: { alignItems: 'center' },
    footerText: { color: theme.colors.textMuted, ...theme.typography.caption, textAlign: 'center' },
  });
}
