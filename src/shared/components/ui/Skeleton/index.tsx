import {
  Animated,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '@/shared/hooks';

import { createStyles } from './styles.module';
import { useSkeletonPulse } from './useSkeletonPulse';

export type SkeletonVariant = 'rect' | 'text' | 'circle';

/**
 * Props of {@link Skeleton}. Mirrors the web SDK `SkeletonProps`.
 *
 * Platform divergences: `className` is dropped and `style` is a React Native
 * style; `width`/`height` accept numbers (dp) or percentage strings, not any
 * CSS length. Without explicit sizes the block fills the row width with a
 * token height, since a native view has no intrinsic inline size.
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
 * Loading placeholder block with a pulsing opacity animation that stops when
 * the OS requests reduced motion.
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
  const size: ViewStyle = {
    ...(width === undefined ? null : { width }),
    ...(height === undefined ? null : { height }),
  };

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
