import {
  Animated,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';
import { useSkeletonPulse } from './useSkeletonPulse';

export type SkeletonVariant = 'rect' | 'text' | 'circle';

/**
 * Props of {@link Skeleton}. Mirrors the web SDK `SkeletonProps`.
 *
 * Platform divergences: `className` is dropped and `style` is a React Native
 * style; `width`/`height` accept numbers (dp) or percentage strings, not any
 * CSS length. Without explicit sizes `rect` and `text` fill the row width
 * with a token height, since a native view has no intrinsic inline size, and
 * `circle` is a `spacing.xxxl` square. A `circle` given only one side mirrors
 * it (`aspectRatio: 1`) so it stays round.
 */
export type SkeletonProps = {
  /** Shape: `rect` (default), `text` for a line, `circle` for avatars. */
  variant?: SkeletonVariant;
  width?: DimensionValue;
  height?: DimensionValue;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Turns the `width`/`height` props into an override of the variant's default
 * size. For a `circle` with a single side the other becomes `"auto"` with
 * `aspectRatio: 1`, so `width={40}` yields a 40 x 40 circle, not an oval.
 */
function resolveSize(
  variant: SkeletonVariant,
  width: DimensionValue | undefined,
  height: DimensionValue | undefined
): ViewStyle {
  if (variant === 'circle' && (width === undefined) !== (height === undefined)) {
    return width === undefined
      ? { width: 'auto', height, aspectRatio: 1 }
      : { width, height: 'auto', aspectRatio: 1 };
  }
  return {
    ...(width === undefined ? null : { width }),
    ...(height === undefined ? null : { height }),
  };
}

/**
 * Loading placeholder block with a pulsing opacity animation that stops when
 * the OS requests reduced motion. The preference resolves asynchronously, so
 * the app's first animated mount may pulse for a frame before stopping (see
 * `usePrefersReducedMotion`).
 *
 * Hidden from assistive technology (`aria-hidden` on web, hidden descendants
 * on Android, `accessibilityElementsHidden` on iOS): announce loading with a
 * `Spinner` label or `aria-busy` on the container instead.
 *
 * @example
 * <Skeleton variant="circle" width={40} height={40} />
 * <Skeleton variant="text" width="60%" />
 */
export function Skeleton({
  variant = 'rect',
  width,
  height,
  style,
  testID,
}: SkeletonProps) {
  const styles = useStyles(createStyles);
  const pulseStyle = useSkeletonPulse();
  const size = resolveSize(variant, width, height);

  return (
    <Animated.View
      testID={testID}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.base, styles[`variant_${variant}`], size, pulseStyle, style]}
    />
  );
}
