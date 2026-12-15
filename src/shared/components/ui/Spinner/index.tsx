import type { ReactNode } from 'react';
import { Animated, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { createStyles } from './styles.module';
import { useSpinnerRotation } from './useSpinnerRotation';

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * Props of {@link Spinner}. Mirrors the web SDK `SpinnerProps`.
 *
 * Platform divergences: `className` becomes `style`; the default `label` is
 * the fixed PT-BR "Carregando" because the native SDK has no i18n catalog;
 * `overlay` fills the nearest parent with `position: absolute` (there is no
 * `60vh` minimum height on native).
 */
export type SpinnerProps = {
  /** Preset diameter: xs 10, sm 14, md 20, lg 32, xl 48. Default `"md"`. */
  size?: SpinnerSize;
  /** Accessible label announced by screen readers. Default `"Carregando"`. */
  label?: string;
  /** Visible caption under the spinner; wraps both in a centered column. */
  caption?: ReactNode;
  /** Center the spinner over its parent's whole area. Implies the wrapped layout. */
  overlay?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Loading spinner with preset sizes (xs..xl): a ring with an accent arc
 * rotated by React Native `Animated`, so it looks the same on Android, iOS and web
 * (unlike `ActivityIndicator`, which ignores numeric sizes on iOS).
 *
 * Exposes `role="status"` with an accessible `label`; the wrapped layout is
 * also a polite live region so a changing `caption` is announced.
 *
 * @example
 * <Spinner size="lg" caption="Carregando…" overlay />
 */
export function Spinner({
  size = 'md',
  label = 'Carregando',
  caption,
  overlay = false,
  style,
  testID,
}: SpinnerProps) {
  const styles = useStyles(createStyles);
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

  return (
    <View
      testID={testID}
      accessible
      role="status"
      accessibilityLabel={label}
      aria-live="polite"
      style={[styles.wrap, overlay && styles.overlay, style]}>
      <Animated.View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={ringStyle}
      />
      {caption === undefined ? null : typeof caption === 'string' ||
        typeof caption === 'number' ? (
        <Text style={styles.caption}>{caption}</Text>
      ) : (
        caption
      )}
    </View>
  );
}
