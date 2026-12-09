import { useMemo } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning';

export type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  style?: StyleProp<ViewStyle>;
};

export function Badge({ label, tone = 'neutral', style }: BadgeProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={[styles.base, styles[`tone_${tone}`], style]}>
      <Text style={[styles.label, styles[`label_${tone}`]]}>{label}</Text>
    </View>
  );
}
