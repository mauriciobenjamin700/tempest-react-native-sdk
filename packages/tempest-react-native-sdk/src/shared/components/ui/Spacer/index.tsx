import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';

export type SpacerAxis = 'both' | 'x' | 'y';

/**
 * Props of {@link Spacer}. Mirrors the web SDK `SpacerProps`; `className`
 * and the HTML div attributes become `style` plus the React Native `View` props.
 */
export type SpacerProps = Omit<ViewProps, 'style'> & {
  /** Axis to flex along. Default `'both'` (`flex: 1`). */
  axis?: SpacerAxis;
  style?: StyleProp<ViewStyle>;
};

/**
 * Flex spacer that pushes siblings apart inside a flex container. Equivalent
 * to `<View style={{ flex: 1 }} />` but typed and intent-revealing. It is
 * hidden from screen readers because it carries no content.
 *
 * Divergence from the web SDK: `className` becomes `style`.
 *
 * @example
 * <View style={{ flexDirection: 'row' }}>
 *   <Button label="Cancelar" />
 *   <Spacer />
 *   <Button label="Salvar" />
 * </View>
 */
export function Spacer({ axis = 'both', style, ...rest }: SpacerProps) {
  const styles = useStyles(createStyles);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[styles[`axis_${axis}`], style]}
      {...rest}
    />
  );
}
