import { type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, View, type ViewProps } from 'react-native';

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
import { columnWeights } from './grid';
import { gridItems } from './gridItems';
import { createStyles } from './styles.module';

/**
 * Props of {@link Grid}. Same as the web SDK; a `columns` template string is
 * approximated with flex weights (see `columnWeights`), including
 * `repeat(auto-fill | auto-fit, minmax(Npx, 1fr))`, which is resolved against
 * the measured grid width.
 */
export type GridProps = ViewProps & {
  columns?: ResponsiveValue<number | string>;
  gap?: ResponsiveValue<number | string>;
  children?: ReactNode;
};

/**
 * Column grid. React Native has no CSS grid, so children are laid out in rows
 * of `columns` cells sized by flex weight; the last row is padded with empty
 * cells so its items keep the column width. Each item occupies one cell (no
 * spans). Grid only sees its own children: arrays, `Fragment`s and `For` are
 * expanded into one cell per item (see `gridItems`), any other component
 * returning several elements fills one cell. Plain-text items are wrapped in
 * the theme's body text. Changing the number of columns (for example on
 * rotation) remounts the cells, so any field state should live outside the
 * grid.
 *
 * @example
 * <Grid columns={{ mobile: 2, desktop: 4 }} gap={2}>
 *   <For each={cards}>{(card) => <Card {...card} />}</For>
 * </Grid>
 */
export function Grid({ columns = 2, gap = 4, style, children, onLayout, ...props }: GridProps) {
  const styles = useStyles(createStyles);
  const device = deviceShape(useViewportBreakpoint());
  const [width, setWidth] = useState<number | undefined>(undefined);
  const space = resolveGap('Grid', pickResponsive(gap, device));
  const weights = columnWeights(pickResponsive(columns, device), width, space ?? 0);
  const items = gridItems(children);
  const rows: ReactNode[][] = [];
  for (let index = 0; index < items.length; index += weights.length) {
    rows.push(items.slice(index, index + weights.length));
  }
  const handleLayout = (event: LayoutChangeEvent): void => {
    setWidth(event.nativeEvent.layout.width);
    onLayout?.(event);
  };
  return (
    <View style={[{ gap: space }, style]} onLayout={handleLayout} {...props}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={[styles.gridRow, { gap: space }]}>
          {weights.map((weight, column) => (
            <View key={column} style={[styles.gridCell, { flexGrow: weight }]}>
              {renderTextChildren(row[column] ?? null, themedTextWrap)}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
