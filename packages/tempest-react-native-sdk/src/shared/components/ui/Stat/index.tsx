import type { ReactNode } from 'react';
import { type StyleProp, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

export type StatTrend = 'up' | 'down' | 'flat';
export type StatTone = 'positive' | 'negative' | 'neutral';

/**
 * Props of {@link Stat}. Same API as the web SDK.
 *
 * Platform divergences: the HTML attribute spread and `className` become
 * `style` + `testID`; the web `data-trend` / `data-tone` attributes are not
 * available, so the resolved tone is applied as a theme color only.
 */
export type StatProps = {
  /** Metric label (e.g. "Receita"). */
  label: ReactNode;
  /** Metric value (e.g. "R$ 12.345"). */
  value: ReactNode;
  /** Optional comparison delta rendered next to the value. */
  delta?: ReactNode;
  /** Trend of the delta. Inferred from a leading `+` / `-` in a string delta. */
  trend?: StatTrend;
  /**
   * Whether a rising value is good news. Default `true`. Pass `false` for
   * churn, no-show rate, response time: `up` turns red and `down` green.
   */
  higherIsBetter?: boolean;
  /** Supporting line below the value. */
  hint?: ReactNode;
  /** Leading icon next to the label. Text-like values are wrapped in a `Text`. */
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

function inferTrend(delta: ReactNode | undefined): StatTrend | undefined {
  if (typeof delta !== 'string') return undefined;
  const trimmed = delta.trim();
  if (trimmed.startsWith('+')) return 'up';
  if (trimmed.startsWith('-') || trimmed.startsWith('−')) return 'down';
  return undefined;
}

/**
 * Resolves whether the reported move is good news.
 *
 * @param trend Direction of the metric, if known.
 * @param higherIsBetter Whether rising is good for this metric.
 * @returns The tone, or `undefined` when the direction is unknown (muted delta).
 */
function deltaTone(
  trend: StatTrend | undefined,
  higherIsBetter: boolean
): StatTone | undefined {
  if (trend === undefined) return undefined;
  if (trend === 'flat') return 'neutral';
  return (trend === 'up') === higherIsBetter ? 'positive' : 'negative';
}

/**
 * Renders one Stat slot: text-like content (strings, numbers, arrays mixing
 * them such as `['R$ ', total]`) in a styled `Text`, React elements as-is.
 *
 * @param props.node The slot content.
 * @param props.style Text style applied when the content is text-like.
 * @returns The rendered slot.
 */
function Slot({ node, style }: { node: ReactNode; style: StyleProp<TextStyle> }) {
  return <>{renderTextChildren(node, (text) => <Text style={style}>{text}</Text>)}</>;
}

/**
 * KPI card: label, big value, optional delta painted by whether the move is
 * good news, and an optional hint line.
 */
export function Stat({
  label,
  value,
  delta,
  trend,
  higherIsBetter = true,
  hint,
  icon,
  style,
  testID,
}: StatProps) {
  const styles = useStyles(createStyles);
  const tone = deltaTone(trend ?? inferTrend(delta), higherIsBetter);

  return (
    <View testID={testID} style={[styles.stat, style]}>
      <View style={styles.header}>
        {icon ? (
          <View style={styles.icon}>
            <Slot node={icon} style={styles.label} />
          </View>
        ) : null}
        <Slot node={label} style={styles.label} />
      </View>
      <View style={styles.row}>
        <Slot node={value} style={styles.value} />
        {delta !== undefined ? (
          <Slot node={delta} style={[styles.delta, tone && styles[`delta_${tone}`]]} />
        ) : null}
      </View>
      {hint ? <Slot node={hint} style={styles.hint} /> : null}
    </View>
  );
}
