import { GlassView } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';
import type { ThemeColor, ThemeRadius } from '../../styles/theme';

import { assertIOS } from '../internal/assertIOS';
import { createStyles } from './styles.module';
import { useLiquidGlass } from './useLiquidGlass';

/**
 * Props of {@link GlassSurface}. No web SDK counterpart: Liquid Glass is an
 * iOS 26 material.
 */
export type GlassSurfaceProps = {
  children?: ReactNode;
  /** Glass variant. `regular` (default) blurs more; `clear` is see-through. */
  variant?: 'regular' | 'clear';
  /** Theme token that tints the glass. */
  tint?: ThemeColor;
  /** Lets the glass react to touches (scale and shimmer), as iOS buttons do. */
  interactive?: boolean;
  /** Corner radius token. Default `lg`. */
  radius?: keyof ThemeRadius;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * A container drawn in iOS 26 Liquid Glass (`expo-glass-effect`), following
 * the theme's light/dark mode.
 *
 * Fallback: on iOS < 26, on builds without the glass API (some iOS 26 betas,
 * an old Xcode, `UIDesignRequiresCompatibility`), and when the user turned on
 * Reduce Transparency, it renders an opaque themed surface instead (`surface`
 * background, `border` hairline), so content stays legible.
 * Never set `opacity` below `1` on it or a parent: Apple's glass stops
 * rendering at low opacity.
 *
 * iOS-only (`tempest-react-native-sdk/ios`): throws in `__DEV__` and renders
 * `null` in production on other platforms. Use a themed `Card` there.
 *
 * @param props - {@link GlassSurfaceProps}.
 * @returns The glass (or fallback) container, or `null` off iOS in production.
 */
export function GlassSurface({
  children,
  variant = 'regular',
  tint,
  interactive = false,
  radius = 'lg',
  style,
  testID,
}: GlassSurfaceProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const glass = useLiquidGlass();
  if (!assertIOS('GlassSurface')) {
    return null;
  }
  const shape = [styles.base, { borderRadius: theme.radius[radius] }];

  if (!glass) {
    return (
      <View testID={testID} style={[shape, styles.fallback, style]}>
        {children}
      </View>
    );
  }

  return (
    <GlassView
      testID={testID}
      glassEffectStyle={variant}
      colorScheme={theme.mode}
      tintColor={tint ? theme.colors[tint] : undefined}
      isInteractive={interactive}
      style={[shape, style]}>
      {children}
    </GlassView>
  );
}
