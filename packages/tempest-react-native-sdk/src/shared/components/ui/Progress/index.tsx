import { Animated, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { PROGRESS_MESSAGES } from '../../../../services/i18n/messages/progress';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { accessibleRange } from './accessibleRange';
import { createStyles } from './styles.module';
import { useIndeterminateLoop } from './useIndeterminateLoop';

/**
 * Fill color of a {@link Progress}. `'error'` is an alias of `'danger'`, the canonical name, and paints the same.
 */
export type ProgressVariant = 'primary' | 'success' | 'warning' | 'danger' | 'error';

/**
 * Props of {@link Progress}. Mirrors the web SDK `ProgressProps`.
 *
 * Platform divergences: `className` becomes `style`; `aria-labelledby` takes
 * a `nativeID` and is honored on Android and web only; `locale` is a native
 * addition.
 */
export type ProgressProps = {
  /** Value between 0 and `max` (0-100 by default). Ignored when `indeterminate`. */
  value?: number;
  /** Upper bound of `value`. Default `100`. A non-positive `max` renders an empty bar. */
  max?: number;
  /** Fill color. Default `"primary"`; `'error'` is an alias of `'danger'`. */
  variant?: ProgressVariant;
  /** Show an animated indeterminate bar. Default `false`. */
  indeterminate?: boolean;
  /** Render the rounded percentage above the bar. Default `false`. */
  showLabel?: boolean;
  /** Optional left-aligned descriptor (e.g. "Enviando arquivo…"). */
  label?: string;
  /** Accessible name. Defaults to `label`, then `tempest.progress.label`. */
  'aria-label'?: string;
  /** `nativeID` of an element that names the bar (alternative to `aria-label`). */
  'aria-labelledby'?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Linear progress bar with determinate and indeterminate modes.
 *
 * Exposes `role="progressbar"` with `aria-valuemin/max/now`, which React
 * Native maps to `accessibilityValue` on native and react-native-web to ARIA.
 * The reported range is normalized to integers (clamped `0..max` when both
 * `value` and `max` are integers with `max > 0`, or `0..100` percentage
 * otherwise) so iOS and Android read fractional or out-of-bounds values
 * accurately. The indeterminate sweep stops and becomes a static half-opacity
 * bar when the OS requests reduced motion; the preference resolves
 * asynchronously, so the app's first animated mount may sweep for a frame
 * before stopping (see `usePrefersReducedMotion`). The web SDK has no circular
 * variant, so none is offered here.
 */
export function Progress({
  value = 0,
  max = 100,
  variant = 'primary',
  indeterminate = false,
  showLabel = false,
  label,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  style,
  testID,
  locale,
}: ProgressProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(PROGRESS_MESSAGES, locale);
  const loop = useIndeterminateLoop(indeterminate);
  const ratio = max > 0 ? (value / max) * 100 : 0;
  const pct =
    indeterminate || !Number.isFinite(ratio)
      ? 0
      : Math.max(0, Math.min(100, ratio));
  const range = accessibleRange(value, max, pct);

  const fillStyle = !indeterminate
    ? { width: `${pct}%` as const }
    : loop.reducedMotion
      ? styles.fillReduced
      : [{ width: `${loop.fillFraction * 100}%` as const }, loop.loopStyle];

  return (
    <View style={[styles.wrapper, style]}>
      {showLabel || label ? (
        <View style={styles.labelRow}>
          {label ? <Text style={styles.labelText}>{label}</Text> : <View />}
          {showLabel && !indeterminate ? (
            <Text style={styles.labelText}>{Math.round(pct)}%</Text>
          ) : null}
        </View>
      ) : null}
      <View
        testID={testID}
        accessible
        role="progressbar"
        accessibilityLabel={
          ariaLabelledBy ? undefined : (ariaLabel ?? label ?? text.t('tempest.progress.label'))
        }
        aria-labelledby={ariaLabelledBy}
        aria-busy={indeterminate}
        aria-valuemin={0}
        aria-valuemax={range.max}
        aria-valuenow={indeterminate ? undefined : range.now}
        onLayout={loop.onTrackLayout}
        style={styles.bar}>
        <Animated.View
          style={[styles.fill, styles[`fill_${variant === 'error' ? 'danger' : variant}`], fillStyle]}
        />
      </View>
    </View>
  );
}
