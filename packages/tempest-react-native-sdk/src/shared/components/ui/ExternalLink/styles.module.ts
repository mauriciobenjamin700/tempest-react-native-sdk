import { type StyleProp, StyleSheet, type TextStyle } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

export function createStyles(_theme: AppTheme) {
  return StyleSheet.create({
    link: {
      alignSelf: 'flex-start',
    },
  });
}

export function resolveExternalLinkStyle(
  asChild: boolean | undefined,
  style: StyleProp<TextStyle>,
  linkStyle: TextStyle
): StyleProp<TextStyle> {
  return asChild ? style : [linkStyle, style];
}
