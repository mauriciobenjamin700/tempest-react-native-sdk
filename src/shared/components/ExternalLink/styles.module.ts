import { type StyleProp, StyleSheet, type TextStyle } from 'react-native';

export const styles = StyleSheet.create({
  link: {
    alignSelf: 'flex-start',
  },
});

export function resolveExternalLinkStyle(
  asChild: boolean | undefined,
  style: StyleProp<TextStyle>
): StyleProp<TextStyle> {
  return asChild ? style : [styles.link, style];
}
