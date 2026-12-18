import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

/**
 * Props of {@link DataList}. Mirrors the web SDK `DataListProps<T>`.
 *
 * Platform divergences: `className` becomes `style`, HTML `<ul>` attributes
 * become `ViewProps`, and `itemStyle` is added because there is no stylesheet
 * selector to reach the `<li>` equivalents.
 */
export type DataListProps<T> = Omit<ViewProps, 'style' | 'children'> & {
  /** The collection to render, one list item per entry. */
  items: readonly T[];
  /** Renders the contents of each list item. Text is wrapped in a themed `Text`. */
  renderItem: (item: T, index: number) => ReactNode;
  /** Derives a stable React key for each item (defaults to the index). */
  keyExtractor?: (item: T, index: number) => string | number;
  /** Node rendered in place of the list when `items` is empty. */
  empty?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Style of every item wrapper. */
  itemStyle?: StyleProp<ViewStyle>;
};

/**
 * Generic, typed list: one item wrapper per entry, exposed as `role="list"`
 * and `role="listitem"` (ARIA on web, accessibility roles on native).
 *
 * Renders every item eagerly, like the web `<ul>`. It is also the native
 * stand-in for the web `Table`, `DataTable` and `VirtualTable`: a phone has no
 * room for columns, so a row becomes a list item laid out by `renderItem`.
 * For thousands of rows use {@link VirtualList}, which windows through
 * `FlatList`.
 *
 * @example
 * <DataList items={orders} keyExtractor={(o) => o.id} renderItem={(o) => <OrderRow order={o} />}
 *   empty={<EmptyState title="Sem pedidos" />} />
 */
export function DataList<T>({
  items,
  renderItem,
  keyExtractor,
  empty,
  style,
  itemStyle,
  ...rest
}: DataListProps<T>) {
  const styles = useStyles(createStyles);

  if (items.length === 0) {
    return <>{renderTextChildren(empty ?? null, styles.text)}</>;
  }

  return (
    <View role="list" style={[styles.list, style]} {...rest}>
      {items.map((item, index) => (
        <View
          key={keyExtractor ? keyExtractor(item, index) : index}
          role="listitem"
          style={[styles.item, itemStyle]}>
          {renderTextChildren(renderItem(item, index), styles.text)}
        </View>
      ))}
    </View>
  );
}
