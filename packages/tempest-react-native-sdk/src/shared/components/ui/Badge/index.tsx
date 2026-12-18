import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  style?: StyleProp<ViewStyle>;
};

export function Badge({ label, tone = 'neutral', style }: BadgeProps) {
  const styles = useStyles(createStyles);

  return (
    <View style={[styles.base, styles[`tone_${tone}`], style]}>
      <Text style={[styles.label, styles[`label_${tone}`]]}>{label}</Text>
    </View>
  );
}
