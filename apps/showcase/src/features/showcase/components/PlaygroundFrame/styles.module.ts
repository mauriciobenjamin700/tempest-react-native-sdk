import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      gap: theme.spacing.lg,
      width: '100%',
      maxWidth: 920,
    },
    header: {
      gap: theme.spacing.sm,
    },
    metaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    importPill: {
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    importText: {
      fontSize: 12,
      lineHeight: 16,
      color: theme.colors.textSecondary,
    },
    previewCard: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      overflow: 'hidden',
    },
    sectionBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    sectionLabel: {
      textTransform: 'uppercase',
      letterSpacing: 0.9,
    },
    previewStage: {
      padding: theme.spacing.xl,
      gap: theme.spacing.lg,
    },
    controlsCard: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      overflow: 'hidden',
    },
    controlsBody: {
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    codeCard: {
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      overflow: 'hidden',
    },
    codeBody: {
      padding: theme.spacing.lg,
    },
    codeText: {
      fontSize: 12,
      lineHeight: 20,
      color: theme.colors.text,
    },
  });
