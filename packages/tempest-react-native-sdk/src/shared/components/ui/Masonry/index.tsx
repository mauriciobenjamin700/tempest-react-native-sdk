import { type ReactNode, useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  type StyleProp,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { columnsFor, distribute } from './layout';
import { createStyles } from './styles.module';

/**
 * Props of {@link Masonry}. Mirrors the web SDK `MasonryProps<T>`.
 *
 * Platform divergences: `gap` is a number in dp (default `theme.spacing.lg`)
 * instead of a CSS length, `className` becomes `style`, and the breakpoints
 * of `columns` are read against the container width reported by `onLayout`.
 */
export type MasonryProps<T> = Omit<ViewProps, 'style' | 'children'> & {
  /** What to lay out. */
  items: readonly T[];
  /** Render one card. Text is wrapped in a themed `Text`. */
  children: (item: T, index: number) => ReactNode;
  /** Stable key per item. Index is a fallback nobody should rely on. */
  itemKey?: (item: T, index: number) => string | number;
  /** Fixed column count, or a `width → columns` map read as "from this width up". Default `{ 0: 1, 640: 2, 1024: 3 }`. */
  columns?: number | Record<number, number>;
  /** Gap between cards, in dp. */
  gap?: number;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_COLUMNS: Record<number, number> = { 0: 1, 640: 2, 1024: 3 };

/**
 * Masonry layout: cards of uneven height packed into columns with an even
 * bottom edge.
 *
 * Each card reports its height through `onLayout` and is dealt into the
 * shortest column. The first pass lays out in source order with weight 1
 * per card (never blank); the measured pass re-deals with real heights, and
 * only a changed height triggers another render. The container width, not
 * the window, picks the breakpoint, so a masonry inside a sheet stays narrow.
 *
 * @example
 * <Masonry items={fotos} itemKey={(f) => f.id} columns={{ 0: 2, 700: 3 }}>
 *   {(foto) => <Image src={foto.url} alt={foto.alt} />}
 * </Masonry>
 */
export function Masonry<T>({
  items,
  children,
  itemKey,
  columns = DEFAULT_COLUMNS,
  gap,
  style,
  onLayout,
  ...rest
}: MasonryProps<T>) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const spacing = gap ?? theme.spacing.lg;
  const columnCount = columnsFor(width, columns);

  const layout = useMemo(
    () => distribute(items.map((_, index) => heights[index] ?? 1), columnCount),
    [items, heights, columnCount]
  );

  const measure = (index: number) => (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    setHeights((current) => (current[index] === next ? current : { ...current, [index]: next }));
  };

  return (
    <View
      style={[styles.wrapper, { gap: spacing }, style]}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
        onLayout?.(event);
      }}
      {...rest}>
      {layout.map((columnItems, column) => (
        <View key={column} style={[styles.column, { gap: spacing }]}>
          {columnItems.map((index) => {
            const item = items[index];
            return (
              <View key={itemKey ? itemKey(item, index) : index} onLayout={measure(index)}>
                {renderTextChildren(children(item, index), styles.text)}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
