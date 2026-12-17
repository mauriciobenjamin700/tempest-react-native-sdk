import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';

export type DividerSpacing = 'none' | 'sm' | 'md' | 'lg';

export type DividerProps = {
  spacing?: DividerSpacing;
  style?: StyleProp<ViewStyle>;
};

export function Divider({ spacing = 'md', style }: DividerProps) {
  const styles = useStyles(createStyles);

  return <View style={[styles.line, styles[`spacing_${spacing}`], style]} />;
}
