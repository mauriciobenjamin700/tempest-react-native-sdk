import { type PropsWithChildren, useMemo } from 'react';
import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export type CardVariant = 'elevated' | 'subtle' | 'outlined';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export type CardProps = PropsWithChildren<
  Omit<ViewProps, 'style'> & {
    variant?: CardVariant;
    padding?: CardPadding;
    style?: StyleProp<ViewStyle>;
  }
>;

export function Card({
  children,
  variant = 'elevated',
  padding = 'md',
  style,
  ...rest
}: CardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View
      style={[
        styles.base,
        styles[`variant_${variant}`],
        styles[`padding_${padding}`],
        style,
      ]}
      {...rest}>
      {children}
    </View>
  );
}
