import { memo, type ReactNode, useCallback } from 'react';
import {
  type DimensionValue,
  FlatList,
  type ListRenderItemInfo,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { BoundedScrollScope } from './boundedScroll';
import { createStyles } from './styles.module';
import { windowSizeFor } from './windowSize';

/**
 * Props of {@link VirtualList}. Mirrors the web SDK `VirtualListProps<T>`.
 *
 * Platform divergences: `height` takes a React Native `DimensionValue`
 * (number, `"50%"`, `"auto"`) instead of any CSS length, `className` is
 * dropped in favour of `style`, and `overscan` is converted into the
 * `FlatList` `windowSize` (viewport units) because `FlatList` renders whole
 * viewports, not rows.
 *
 * Nesting: like the web version the list is a fixed-height scroller meant to
 * sit inside a scrolling screen, so it always sets `nestedScrollEnabled`
 * (without it Android hands every vertical drag to the outer `ScrollView`
 * and the list never scrolls). Give it a **numeric** `height` when it sits
 * in a same-direction `ScrollView`: that bounded viewport keeps windowing
 * intact and silences React Native's nesting error. With a percent or
 * `"auto"` height inside a scroller the error is logged on purpose — make
 * the list the screen's scroller instead of nesting it.
 */
export type VirtualListProps<T> = {
  items: readonly T[];
  /** Fixed height of every row, in dp. Feeds `getItemLayout`, so no row is measured. */
  itemHeight: number;
  /** Render a single row. Text is wrapped in a themed `Text`. */
  renderItem: (item: T, index: number) => ReactNode;
  /**
   * Height of the scroll viewport. Applied after `style`, so a `height` in
   * `style` cannot unbound a numeric viewport that silenced the nesting check.
   */
  height: DimensionValue;
  /** Rows rendered above/below the viewport. Default `4`. */
  overscan?: number;
  /** Stable key derivation; defaults to the index. */
  getKey?: (item: T, index: number) => string | number;
  style?: StyleProp<ViewStyle>;
  /** Accessible name of the list. */
  label?: string;
};

type VirtualRowProps<T> = {
  item: T;
  index: number;
  height: number;
  render: (item: T, index: number) => ReactNode;
  textStyle: object;
};

/**
 * One windowed row, memoised so a scroll only renders the rows that enter
 * the window. `render` stays in the props on purpose: an inline `renderItem`
 * re-renders every row, a `useCallback` one gets the skip.
 */
function VirtualRowImpl<T>({ item, index, height, render, textStyle }: VirtualRowProps<T>) {
  return (
    <View role="listitem" style={{ height }}>
      {renderTextChildren(render(item, index), textStyle)}
    </View>
  );
}

const VirtualRow = memo(VirtualRowImpl) as typeof VirtualRowImpl;

/**
 * Fixed-height virtual list over `FlatList`: only the visible window plus an
 * overscan buffer is mounted, so thousands of identical rows stay cheap on
 * Android, iOS and web.
 *
 * `getItemLayout` is derived from `itemHeight`, which lets `FlatList` jump
 * anywhere without measuring. For rows of different heights use `FlatList`
 * directly.
 *
 * @example
 * <VirtualList items={logs} itemHeight={44} height={400} label="Logs"
 *   getKey={(log) => log.id} renderItem={(log) => <LogRow log={log} />} />
 */
export function VirtualList<T>({
  items,
  itemHeight,
  renderItem,
  height,
  overscan = 4,
  getKey,
  style,
  label,
}: VirtualListProps<T>) {
  const styles = useStyles(createStyles);

  const renderRow = useCallback(
    ({ item, index }: ListRenderItemInfo<T>) => (
      <VirtualRow
        item={item}
        index={index}
        height={itemHeight}
        render={renderItem}
        textStyle={styles.text}
      />
    ),
    [itemHeight, renderItem, styles.text]
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<T> | null | undefined, index: number) => ({
      length: itemHeight,
      offset: itemHeight * index,
      index,
    }),
    [itemHeight]
  );

  return (
    <BoundedScrollScope height={height}>
      <FlatList
        data={items}
        renderItem={renderRow}
        keyExtractor={(item, index) => String(getKey ? getKey(item, index) : index)}
        getItemLayout={getItemLayout}
        windowSize={windowSizeFor(height, itemHeight, overscan)}
        maxToRenderPerBatch={Math.max(1, overscan * 2)}
        nestedScrollEnabled
        role="list"
        accessibilityLabel={label}
        style={[styles.list, style, { height }]}
      />
    </BoundedScrollScope>
  );
}
