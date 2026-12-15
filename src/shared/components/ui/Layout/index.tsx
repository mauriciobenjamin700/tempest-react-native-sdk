import { Children, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { useStyles } from '@/shared/hooks';

import {
  deviceShape,
  pickResponsive,
  type ResponsiveValue,
  useViewportBreakpoint,
} from '../internal/breakpoints';
import { resolveGap } from './gap';
import { columnWeights } from './grid';
import { createStyles } from './styles.module';

export type { ResponsiveValue } from '../internal/breakpoints';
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
 * Props of {@link Grid}. Same as the web SDK; a `columns` template string is
 * approximated with flex weights (see `columnWeights`).
 */
export type GridProps = ViewProps & {
  columns?: ResponsiveValue<number | string>;
  gap?: ResponsiveValue<number | string>;
  children?: ReactNode;
};

/**
 * Page-level horizontal container: centered, capped at the size preset
 * (640/768/1024/1280dp) with side padding growing at the web breakpoints
 * (16dp mobile, 24dp from 768, 32dp from 1024).
 */
export function Container({ size = 'lg', style, ...props }: ContainerProps) {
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
      {...props}
    />
  );
}

/**
 * Flex stack, vertical or horizontal, with a numeric `gap` on the 4dp scale.
 * `direction` and `gap` accept per-device objects
 * (`{ mobile: 'vertical', desktop: 'horizontal' }`).
 */
export function Stack({
  direction = 'vertical',
  gap = 2,
  align,
  justify,
  wrap = false,
  style,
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
      {...props}
    />
  );
}

/**
 * Column grid. React Native has no CSS grid, so children are laid out in rows
 * of `columns` cells sized by flex weight; the last row is padded with empty
 * cells so its items keep the column width. Each child occupies one cell
 * (no spans).
 */
export function Grid({ columns = 2, gap = 4, style, children, ...props }: GridProps) {
  const styles = useStyles(createStyles);
  const device = deviceShape(useViewportBreakpoint());
  const weights = columnWeights(pickResponsive(columns, device));
  const space = resolveGap('Grid', pickResponsive(gap, device));
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let index = 0; index < items.length; index += weights.length) {
    rows.push(items.slice(index, index + weights.length));
  }
  return (
    <View style={[{ gap: space }, style]} {...props}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={[styles.gridRow, { gap: space }]}>
          {weights.map((weight, column) => (
            <View key={column} style={[styles.gridCell, { flexGrow: weight }]}>
              {row[column] ?? null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
