import { type PropsWithChildren, useMemo } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/shared/hooks';
import { colorsByType, type PokemonTypeName } from '@/shared/types';

import { createStyles } from './styles.module';

export type PokemonCardProps = PropsWithChildren<{
  type: string;
  style?: StyleProp<ViewStyle>;
}>;

export function PokemonCard({ type, style, children }: PokemonCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const typeColor =
    colorsByType[type as PokemonTypeName] ?? colorsByType.normal;

  return (
    <View style={[styles.card, { backgroundColor: `${typeColor}70` }, style]}>
      {children}
    </View>
  );
}
