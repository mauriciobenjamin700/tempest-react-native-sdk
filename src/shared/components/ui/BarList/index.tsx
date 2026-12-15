import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useChartColors } from '@/shared/components/charts/palette';
import { useStyles } from '@/shared/hooks';

import {
  type BarListItem,
  type BarListRow,
  type BarListSort,
  buildBarListRows,
  type BuildBarListRowsOptions,
} from './model';
import { createStyles } from './styles.module';

export { buildBarListRows };
export type { BarListItem, BarListRow, BarListSort, BuildBarListRowsOptions };

/**
 * Props of {@link BarList}. Same as the web SDK (`items`, `valueFormatter`,
 * `showPercentage`, `sort`, `max`, `otherLabel`); the `<ul>` HTML attributes
 * become `style`.
 */
export type BarListProps = {
  /** The rows. Entries whose value is not finite are dropped. */
  items: readonly BarListItem[];
  /** Render the number. Defaults to the value as-is. */
  valueFormatter?: (value: number) => string;
  /** Show each row's share of the total next to its value. Default `false`. */
  showPercentage?: boolean;
  /** Ordering. Default `"desc"`, which is what a ranking means. */
  sort?: BarListSort;
  /** Keep at most this many rows. */
  max?: number;
  /**
   * Label for one aggregated row holding everything `max` cut off. Only appears
   * when more than one row was cut.
   */
  otherLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * A ranked distribution: label, proportional bar, value, optional share.
 *
 * It is a **list**, not a picture: the container has the `list` role and each
 * row is read as one sentence ("Free, 128, 62%") built from the visible text;
 * the bar is hidden from assistive technology. Bar width is relative to the
 * **largest** row, the percentage is the row's share of the **total**.
 *
 * Colors come from {@link useChartColors}, the same palette the charts use.
 *
 * @example
 * <BarList items={[{ label: 'Free', value: 128 }, { label: 'Pro', value: 32 }]} showPercentage max={5} otherLabel="Outros" />
 */
export function BarList({
  items,
  valueFormatter,
  showPercentage = false,
  sort = 'desc',
  max,
  otherLabel,
  style,
}: BarListProps) {
  const styles = useStyles(createStyles);
  const palette = useChartColors();
  const rows = buildBarListRows({ items, sort, max, otherLabel });

  return (
    <View style={[styles.list, style]} accessibilityRole="list">
      {rows.map((row) => {
        const value = valueFormatter ? valueFormatter(row.value) : String(row.value);
        const percentage = `${Math.round(row.percentage)}%`;
        return (
          <View
            key={`${row.label}-${row.index}`}
            style={styles.item}
            accessible
            accessibilityLabel={[row.label, value, showPercentage ? percentage : null].filter(Boolean).join(', ')}
            testID="bar-list-item">
            <View style={styles.line}>
              <Text style={styles.label} numberOfLines={1}>
                {row.label}
              </Text>
              <Text style={styles.value}>
                {value}
                {showPercentage ? <Text style={styles.percentage}>{`  ${percentage}`}</Text> : null}
              </Text>
            </View>
            <View style={styles.track} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <View
                testID="bar-list-fill"
                style={[styles.fill, { width: `${row.width}%`, backgroundColor: row.color ?? palette[row.index % palette.length] }]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}
