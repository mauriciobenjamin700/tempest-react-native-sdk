import { type ReactNode, useState } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';

/** One legend entry. */
export type ChartLegendItem = { key: string; label: string; color: string; onPress?: () => void };

/** Props of {@link ChartFrame}. */
export type ChartFrameProps = {
  width?: number;
  height: number;
  style?: StyleProp<ViewStyle>;
  legend?: ChartLegendItem[];
  children: (width: number) => ReactNode;
};

/**
 * Shared chrome of every chart: measures the width when none is fixed (the
 * native stand-in for recharts' `ResponsiveContainer`) and draws the legend
 * under the plot. Internal to the charts module.
 *
 * @param props - Size, legend entries and a render function
 *   receiving the resolved width.
 */
export function ChartFrame({ width, height, style, legend, children }: ChartFrameProps) {
  const styles = useStyles(createStyles);
  const [measured, setMeasured] = useState(0);
  const resolved = width ?? measured;

  function onLayout(event: LayoutChangeEvent): void {
    const next = Math.floor(event.nativeEvent.layout.width);
    if (next !== measured) {
      setMeasured(next);
    }
  }

  return (
    <View testID="chart-frame" style={[styles.root, width !== undefined && { width }, style]} onLayout={width === undefined ? onLayout : undefined}>
      <View style={[styles.canvas, { height }]}>
        {resolved > 0 ? children(resolved) : null}
      </View>
      {legend && legend.length > 0 ? (
        <View style={styles.legend}>
          {legend.map((item) => (
            <Pressable
              key={item.key}
              style={styles.row}
              disabled={!item.onPress}
              onPress={item.onPress}
              accessibilityRole={item.onPress ? 'button' : 'text'}
              accessibilityLabel={item.label}>
              <View style={[styles.swatch, { backgroundColor: item.color }]} />
              <Text style={styles.legendText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
