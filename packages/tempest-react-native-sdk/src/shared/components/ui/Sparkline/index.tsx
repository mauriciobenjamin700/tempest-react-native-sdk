import { type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { DEFAULT_CHART_COLORS } from '../../charts/palette';
import { useTheme } from '../../../hooks/useTheme';
import { SPARKLINE_MESSAGES } from '../../../../services/i18n/messages/sparkline';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import {
  areaPath,
  barRects,
  describeSeries,
  linePath,
  type SparklineLocale,
  sparkPoints,
} from './geometry';

export type { SparklineLocale };

export type SparklineVariant = 'line' | 'area' | 'bar';

/**
 * Props of {@link Sparkline}. Same as the web SDK (`data`, `width`, `height`,
 * `variant`, `color`, `showEnd`, `min`, `max`, `valueFormatter`, `label`).
 *
 * Platform divergences: `className`/HTML attributes become `style`; the
 * description reads the `tempest.sparkline.*` catalog keys, and `locale` is a
 * native addition.
 */
export type SparklineProps = {
  /** The series, in order. Non-finite entries are skipped. */
  data: readonly number[];
  /** Drawing width in px. Default `88`. */
  width?: number;
  /** Drawing height in px. Default `24`. */
  height?: number;
  /** Which mark to draw. Default `"line"`. */
  variant?: SparklineVariant;
  /** Any color. Defaults to the first chart series color. */
  color?: string;
  /** Draw a dot on the last point. Default `true` for line and area. */
  showEnd?: boolean;
  /** Force the low end of the value axis, to compare several sparklines. */
  min?: number;
  /** Force the high end. */
  max?: number;
  /** Render a value; used in the accessible description. */
  valueFormatter?: (value: number) => string;
  /** Accessible name. Defaults to a sentence describing the series. */
  label?: string;
  /** Language of the default description. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

/**
 * A tiny inline chart: shape only, no axes, no legend, drawn with
 * `react-native-svg`.
 *
 * It is an `image` with a spoken description of the series (direction, ends,
 * extremes): a sparkline has no axis or legend to fall back on, so without it a
 * screen reader would read nothing. Pair it with the number it annotates.
 *
 * The end marker's ring uses the theme `background` so it stays legible over
 * the line.
 *
 * @example
 * <Sparkline data={last30Days} />
 * <Sparkline data={revenue} variant="area" width={120} height={32} />
 */
export function Sparkline({
  data,
  width = 88,
  height = 24,
  variant = 'line',
  color = DEFAULT_CHART_COLORS[0],
  showEnd,
  min,
  max,
  valueFormatter,
  label,
  locale,
  style,
}: SparklineProps) {
  const theme = useTheme();
  const text = useTempestText(SPARKLINE_MESSAGES, locale);
  const points = sparkPoints({ values: data, width, height, min, max });
  const description = label ?? describeSeries(data, valueFormatter, text.t);
  const withEnd = showEnd ?? variant !== 'bar';
  const last = points[points.length - 1];
  const baselineY = height - 2;

  return (
    <View
      style={[{ width, height }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={description}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {points.length > 0 && variant === 'area' ? (
          <Path d={areaPath(points, baselineY)} fill={color} fillOpacity={0.12} />
        ) : null}
        {points.length > 0 && variant !== 'bar' ? (
          <Path
            d={linePath(points)}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {variant === 'bar'
          ? barRects(points, { width, baselineY }).map((rect) => (
              <Rect
                key={rect.point.index}
                x={rect.x}
                y={rect.y}
                width={rect.width}
                height={rect.height}
                rx={1}
                fill={color}
              />
            ))
          : null}
        {withEnd && last ? (
          <Circle
            cx={last.x}
            cy={last.y}
            r={3}
            fill={color}
            stroke={theme.colors.background}
            strokeWidth={2}
          />
        ) : null}
      </Svg>
    </View>
  );
}
