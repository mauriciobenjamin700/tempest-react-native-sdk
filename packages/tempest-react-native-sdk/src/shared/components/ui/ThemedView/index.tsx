import { View, type ViewProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import type { ThemeColor } from '../../../../styles/theme';

import { createStyles } from './styles.module';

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
  const styles = useStyles(createStyles);
  const overrideColor = theme.mode === 'light' ? lightColor : darkColor;
  const backgroundColor = overrideColor ?? theme.colors[type ?? 'background'];

  return <View style={[styles.base, { backgroundColor }, style]} {...otherProps} />;
}
