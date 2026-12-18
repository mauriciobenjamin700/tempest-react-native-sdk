import type { ReactNode } from 'react';
import {
  type DimensionValue,
  type StyleProp,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

export type CenterAxis = 'both' | 'horizontal' | 'vertical';

/**
 * Props of {@link Center}. Mirrors the web SDK `CenterProps`; `className`
 * becomes `style` and `minHeight` accepts React Native dimension values.
 */
export type CenterProps = Omit<ViewProps, 'style'> & {
  /** Which axis to center on. Default `'both'`. */
  axis?: CenterAxis;
  /** Minimum height of the container: a number (dp/px) or a percentage string such as `'100%'`. */
  minHeight?: DimensionValue;
  /** When `true` (default), takes up `100%` width of the parent. */
  fullWidth?: boolean;
  /** Content. Strings and numbers are wrapped in a themed `Text`; elements render as-is. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Centers children horizontally, vertically, or both. Flex-based and works
 * with any child size; pair with `minHeight` (or a sized parent) when
 * centering vertically.
 *
 * Divergences from the web SDK: `className` becomes `style`; `minHeight`
 * accepts only React Native `DimensionValue` (numbers, `'%'`, `'auto'`), so CSS
 * units such as `'100vh'` are not supported on native. The container keeps the
 * React Native column direction, so `horizontal` maps to `alignItems` and
 * `vertical` to `justifyContent` (the web row layout uses the opposite pair).
 *
 * @example
 * <Center axis="both" minHeight={240}>
 *   <ActivityIndicator />
 * </Center>
 */
export function Center({
  axis = 'both',
  minHeight,
  fullWidth = true,
  children,
  style,
  ...rest
}: CenterProps) {
  const styles = useStyles(createStyles);

  return (
    <View
      style={[
        styles[`axis_${axis}`],
        fullWidth && styles.fullWidth,
        minHeight !== undefined && { minHeight },
        style,
      ]}
      {...rest}>
      {renderTextChildren(children, styles.text)}
    </View>
  );
}
