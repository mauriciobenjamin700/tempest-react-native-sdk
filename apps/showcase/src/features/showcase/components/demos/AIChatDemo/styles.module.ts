import { StyleSheet } from 'react-native';

import type { AppTheme } from 'tempest-react-native-sdk';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    frame: { height: 460 },
    stack: { gap: theme.spacing.lg },
    controlGroup: { gap: theme.spacing.xs },
  });
