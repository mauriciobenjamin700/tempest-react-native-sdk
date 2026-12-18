import { Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';

/** The open tooltip: a title, one row per value, and the `x` it points at. */
export type ChartTooltipContent = {
  title: string;
  x: number;
  rows: { key: string; label: string; color: string; value: string }[];
};

const TOOLTIP_WIDTH = 160;

/**
 * The value box shown over a chart after a tap, the touch counterpart of the
 * web hover tooltip. Centered on `content.x` and clamped inside the chart;
 * announced politely to screen readers when it changes.
 *
 * @param props - What to show and the chart width to clamp against.
 */
export function ChartTooltip({ content, width }: { content: ChartTooltipContent | null; width: number }) {
  const styles = useStyles(createStyles);
  if (!content) {
    return null;
  }
  const left = Math.max(0, Math.min(content.x - TOOLTIP_WIDTH / 2, width - TOOLTIP_WIDTH));
  return (
    <View style={[styles.tooltip, { left, width: TOOLTIP_WIDTH }]} pointerEvents="none" accessibilityLiveRegion="polite" testID="chart-tooltip">
      <Text style={styles.tooltipTitle}>{content.title}</Text>
      {content.rows.map((row) => (
        <View key={row.key} style={styles.row}>
          <View style={[styles.swatch, { backgroundColor: row.color }]} />
          <Text style={styles.rowText}>{row.label}</Text>
          <Text style={styles.rowValue}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}
