import { Platform, StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    default: {
      ...theme.typography.default,
    },
    title: {
      ...theme.typography.title,
    },
    subtitle: {
      ...theme.typography.subtitle,
    },
    heading: {
      ...theme.typography.heading,
    },
    small: {
      ...theme.typography.small,
    },
    smallBold: {
      ...theme.typography.smallBold,
    },
    caption: {
      ...theme.typography.caption,
    },
    link: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: 24,
      fontWeight: '500',
    },
    linkPrimary: {
      fontSize: theme.typography.small.fontSize,
      lineHeight: 24,
      fontWeight: '600',
      color: theme.colors.accent,
    },
    code: {
      fontFamily: theme.fonts.mono,
      fontWeight: Platform.select({ android: '700' }) ?? '500',
      fontSize: 12,
      lineHeight: 18,
    },
  });
}
