import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/shared/hooks';
import type { ThemeColor } from '@/styles';

import { styles } from './styles.module';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemeColor;
};

export function ThemedView({
  style,
  lightColor,
  darkColor,
  type,
  ...otherProps
}: ThemedViewProps) {
  const theme = useTheme();
  const overrideColor = theme.mode === 'light' ? lightColor : darkColor;
  const backgroundColor = overrideColor ?? theme.colors[type ?? 'background'];

  return <View style={[styles.base, { backgroundColor }, style]} {...otherProps} />;
}
