import { useMemo } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export type DividerSpacing = 'none' | 'sm' | 'md' | 'lg';

export type DividerProps = {
  spacing?: DividerSpacing;
  style?: StyleProp<ViewStyle>;
};

export function Divider({ spacing = 'md', style }: DividerProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return <View style={[styles.line, styles[`spacing_${spacing}`], style]} />;
}
