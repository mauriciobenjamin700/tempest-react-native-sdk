import { useMemo } from 'react';
import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/shared/hooks';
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
  const styles = useMemo(() => createStyles(theme), [theme]);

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
