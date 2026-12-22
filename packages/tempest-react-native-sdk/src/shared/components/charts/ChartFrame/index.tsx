import { type ReactNode, useState } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { useOptionalI18n } from '../../../../services/i18n/i18nContext';
import { TEMPEST_MESSAGES } from '../../../../services/i18n/tempestMessages';
import { useStyles } from '../../../hooks/useStyles';
import { EmptyState } from '../../ui/EmptyState';
import { Skeleton } from '../../ui/Skeleton';

import { isEnglishLocale } from '../../ui/internal/messages';
import { createStyles } from './styles.module';

/** One legend entry. */
export type ChartLegendItem = {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
  onPress?: () => void;
};

/** Props of {@link ChartFrame}. */
export type ChartFrameProps = {
  width?: number;
  height: number;
  style?: StyleProp<ViewStyle>;
  legend?: ChartLegendItem[];
  loading?: boolean;
  empty?: boolean;
  emptyState?: ReactNode;
  children: (width: number) => ReactNode;
};

/**
 * Shared chrome of every chart: handles `loading` (skeleton) and `empty`
 * (custom or default `EmptyState`) states without mounting the SVG plot,
 * measures the width when none is fixed, and draws the legend under the plot.
 * Internal to the charts module.
 *
 * @param props - Size, state flags, legend entries and a render function
 *   receiving the resolved width.
 */
export function ChartFrame({
  width,
  height,
  style,
  legend,
  loading = false,
  empty = false,
  emptyState,
  children,
}: ChartFrameProps) {
  const styles = useStyles(createStyles);
  const i18n = useOptionalI18n();
  const [measured, setMeasured] = useState(0);
  const resolved = width ?? measured;

  const fallbackCatalog = TEMPEST_MESSAGES[isEnglishLocale(i18n?.locale) ? 'en' : 'pt-BR'];
  const loadingLabel = i18n
    ? i18n.t('tempest.charts.loading', undefined, { default: fallbackCatalog['tempest.charts.loading'] })
    : fallbackCatalog['tempest.charts.loading'];
  const emptyLabel = i18n
    ? i18n.t('tempest.charts.empty', undefined, { default: fallbackCatalog['tempest.charts.empty'] })
    : fallbackCatalog['tempest.charts.empty'];

  function onLayout(event: LayoutChangeEvent): void {
    const next = Math.floor(event.nativeEvent.layout.width);
    if (next !== measured) {
      setMeasured(next);
    }
  }

  if (loading) {
    return (
      <View
        testID="chart-loading"
        accessibilityRole="progressbar"
        accessibilityLabel={loadingLabel}
        style={[styles.root, width !== undefined && { width }, { height }, style]}
      >
        <Skeleton width={width ?? '100%'} height={height} />
      </View>
    );
  }

  if (empty) {
    return (
      <View
        testID="chart-empty"
        style={[styles.root, styles.stateContainer, width !== undefined && { width }, { height }, style]}
      >
        {emptyState !== undefined ? emptyState : <EmptyState title={emptyLabel} />}
      </View>
    );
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
              <View
                testID={`chart-legend-swatch-${item.key}`}
                style={[
                  styles.swatch,
                  item.dashed ? [styles.swatchDashed, { borderTopColor: item.color }] : { backgroundColor: item.color },
                ]}
              />
              <Text style={styles.legendText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
