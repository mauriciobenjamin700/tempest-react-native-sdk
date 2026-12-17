import { Text, type TextProps } from 'react-native';

import { useStyles, useTheme } from '@/shared/hooks';
import type { ThemeColor } from '@/styles';

import { createStyles } from './styles.module';

export type ThemedTextType =
  | 'default'
  | 'title'
  | 'subtitle'
  | 'heading'
  | 'small'
  | 'smallBold'
  | 'caption'
  | 'link'
  | 'linkPrimary'
  | 'code';

export type ThemedTextProps = TextProps & {
  type?: ThemedTextType;
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = 'default',
  themeColor,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);

  const resolvedColor =
    themeColor !== undefined
      ? theme.colors[themeColor]
      : type === 'linkPrimary'
        ? undefined
        : theme.colors.text;

  return (
    <Text
      style={[styles[type], resolvedColor ? { color: resolvedColor } : undefined, style]}
      {...rest}
    />
  );
}
