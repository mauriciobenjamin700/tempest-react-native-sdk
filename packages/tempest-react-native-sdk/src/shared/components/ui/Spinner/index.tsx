import type { ReactNode } from 'react';
import { Animated, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';
import { SPINNER_MESSAGES } from '../../../../services/i18n/messages/spinner';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { createStyles } from './styles.module';
import { useSpinnerRotation } from './useSpinnerRotation';

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * Props of {@link Spinner}. Mirrors the web SDK `SpinnerProps`.
 *
 * Platform divergences: `className` becomes `style`; `locale` is a native
 * addition; `overlay` fills the nearest parent with `position: absolute` (there is no
 * `60vh` minimum height on native).
 */
export type SpinnerProps = {
  /** Preset diameter: xs 10, sm 14, md 20, lg 32, xl 48. Default `"md"`. */
  size?: SpinnerSize;
  /** Accessible label announced by screen readers; wins over the catalog. Default: `tempest.spinner.label`. */
  label?: string;
  /**
   * Visible caption under the spinner; wraps both in a centered column.
   * Text content (including interpolation) is wrapped in a `Text`, and
   * text-only captions (including interpolation) are appended to the accessible
   * name.
   */
  caption?: ReactNode;
  /** Center the spinner over its parent's whole area. Implies the wrapped layout. */
  overlay?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Loading spinner with preset sizes (xs..xl): a ring with an accent arc
 * rotated by React Native `Animated`, so it looks the same on Android, iOS and web
 * (unlike `ActivityIndicator`, which ignores numeric sizes on iOS).
 *
 * Exposes `role="status"` with an accessible `label`. The wrapped layout
 * groups ring and caption into one node named `"<label>, <caption>"` when the
 * caption is text-only (including interpolation; otherwise just `label`), and
 * marks it as a polite live region. Android and web announce caption changes
 * through that region; iOS has no live regions, so there the caption is read on
 * focus.
 *
 * @example
 * <Spinner size="lg" caption="Carregando…" overlay />
 */
export function Spinner({
  size = 'md',
  label: labelProp,
  caption,
  overlay = false,
  style,
  testID,
  locale,
}: SpinnerProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(SPINNER_MESSAGES, locale);
  const label = labelProp ?? text.t('tempest.spinner.label');
  const rotationStyle = useSpinnerRotation();
  const ringStyle = [styles.ring, styles[`size_${size}`], rotationStyle];

  if (!overlay && caption === undefined) {
    return (
      <Animated.View
        testID={testID}
        accessible
        role="status"
        accessibilityLabel={label}
        style={[ringStyle, style]}
      />
    );
  }

  const captionText = textOf(caption);
  const name = captionText ? `${label}, ${captionText}` : label;

  return (
    <View
      testID={testID}
      accessible
      role="status"
      accessibilityLabel={name}
      aria-live="polite"
      style={[styles.wrap, overlay && styles.overlay, style]}>
      <Animated.View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={ringStyle}
      />
      {renderTextChildren(caption, styles.caption)}
    </View>
  );
}
