import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import {
  deviceShape,
  pickResponsive,
  type ResponsiveValue,
  useViewportBreakpoint,
} from '../internal/breakpoints';
import { themedTextWrap } from '../internal/themedTextWrap';
import { resolveGap } from './gap';
import { createStyles } from './styles.module';

export type { ResponsiveValue } from '../internal/breakpoints';
export { Grid, type GridProps } from './Grid';
export type ContainerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type StackAlign = 'start' | 'center' | 'end' | 'stretch';
export type StackJustify = 'start' | 'center' | 'end' | 'between';
export type StackDirection = 'vertical' | 'horizontal';

/**
 * Props of {@link Container}. Same as the web SDK; `className` and the HTML
 * attributes become `ViewProps` (`style`, `testID`...).
 */
export type ContainerProps = ViewProps & { size?: ContainerSize };

/**
 * Props of {@link Stack}. Same as the web SDK. `gap` numbers are 4dp steps;
 * strings accept only `px`/`rem` lengths on native (see `resolveGap`).
 */
export type StackProps = ViewProps & {
  direction?: ResponsiveValue<StackDirection>;
  gap?: ResponsiveValue<number | string>;
  align?: StackAlign;
  justify?: StackJustify;
  wrap?: boolean;
  children?: ReactNode;
};

/**
 * Page-level horizontal container: centered, capped at the size preset
 * (640/768/1024/1280dp) with side padding growing at the web breakpoints
 * (16dp mobile, 24dp from 768, 32dp from 1024). Plain-text children are
 * wrapped in the theme's body text.
 */
export function Container({ size = 'lg', style, children, ...props }: ContainerProps) {
  const styles = useStyles(createStyles);
  const device = deviceShape(useViewportBreakpoint());
  return (
    <View
      style={[
        styles.container,
        device !== 'mobile' && styles[`container_${device}`],
        styles[`size_${size}`],
        style,
      ]}
      {...props}>
      {renderTextChildren(children, themedTextWrap)}
    </View>
  );
}

/**
 * Flex stack, vertical or horizontal, with a numeric `gap` on the 4dp scale.
 * `direction` and `gap` accept per-device objects
 * (`{ mobile: 'vertical', desktop: 'horizontal' }`). Plain-text children
 * (`<Stack>Total: {n}</Stack>`) are wrapped in the theme's body text.
 */
export function Stack({
  direction = 'vertical',
  gap = 2,
  align,
  justify,
  wrap = false,
  style,
  children,
  ...props
}: StackProps) {
  const styles = useStyles(createStyles);
  const device = deviceShape(useViewportBreakpoint());
  const finalDirection = pickResponsive(direction, device) ?? 'vertical';
  return (
    <View
      style={[
        styles[finalDirection],
        align && styles[`align_${align}`],
        justify && styles[`justify_${justify}`],
        wrap && styles.wrap,
        { gap: resolveGap('Stack', pickResponsive(gap, device)) },
        style,
      ]}
      {...props}>
      {renderTextChildren(children, themedTextWrap)}
    </View>
  );
}
