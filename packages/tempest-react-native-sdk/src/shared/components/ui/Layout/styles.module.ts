import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      width: '100%',
      alignSelf: 'center',
      paddingHorizontal: theme.spacing.lg,
    },
    container_tablet: {
      paddingHorizontal: theme.spacing.xl,
    },
    container_desktop: {
      paddingHorizontal: theme.spacing.xxl,
    },
    size_sm: { maxWidth: 640 },
    size_md: { maxWidth: 768 },
    size_lg: { maxWidth: 1024 },
    size_xl: { maxWidth: 1280 },
    size_full: { maxWidth: '100%' },
    vertical: { flexDirection: 'column' },
    horizontal: { flexDirection: 'row' },
    align_start: { alignItems: 'flex-start' },
    align_center: { alignItems: 'center' },
    align_end: { alignItems: 'flex-end' },
    align_stretch: { alignItems: 'stretch' },
    justify_start: { justifyContent: 'flex-start' },
    justify_center: { justifyContent: 'center' },
    justify_end: { justifyContent: 'flex-end' },
    justify_between: { justifyContent: 'space-between' },
    wrap: { flexWrap: 'wrap' },
    gridRow: { flexDirection: 'row' },
    gridCell: { flexBasis: 0, minWidth: 0 },
  });
}
