import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  type AnimationSpec,
  type SFSymbol as SFSymbolName,
  type SymbolScale,
  type SymbolType,
  SymbolView,
  type SymbolWeight,
} from 'expo-symbols';

import { useTheme } from '@/shared/hooks';
import type { ThemeColor } from '@/styles';

import { assertIOS } from '../internal/assertIOS';

/**
 * Props of {@link SFSymbol}. Follows the web SDK `Icon` where it can (`name`,
 * `size`, `fallback`); `strokeWidth` becomes SF Symbols' `weight`, and
 * `normalize` / `icon` do not apply (SF Symbol names are a closed, typed set).
 */
export type SFSymbolProps = {
  /** SF Symbol name, e.g. `heart.fill`. Typed, so a typo is a compile error. */
  name: SFSymbolName;
  /** Width and height in points. Default `24`. */
  size?: number;
  /** Theme token used as the tint. Default `text`. */
  color?: ThemeColor;
  /** Rendering mode. Default `monochrome`. */
  type?: SymbolType;
  /** Theme tokens for the `palette` rendering mode, outermost layer first. */
  paletteColors?: ThemeColor[];
  weight?: SymbolWeight;
  scale?: SymbolScale;
  /** Symbol effect (`bounce`, `pulse`, `scale`). */
  animationSpec?: AnimationSpec;
  /** Rendered while the symbol does not exist on this iOS version. */
  fallback?: ReactNode;
  /**
   * Announced by VoiceOver. Without it the symbol is decorative and hidden
   * from assistive technologies, as an `<svg aria-hidden>` would be on web.
   */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * An SF Symbol (`expo-symbols`), tinted with theme tokens so it follows the
 * light/dark theme like every other SDK icon.
 *
 * iOS-only (`tempest-react-native-sdk/ios`): throws in `__DEV__` and renders
 * `null` in production on other platforms. On Android and web use the root
 * icon slots, since SF Symbols are licensed for Apple platforms only.
 *
 * @param props - {@link SFSymbolProps}.
 * @returns The symbol view, or `null` off iOS in production.
 */
export function SFSymbol({
  name,
  size = 24,
  color = 'text',
  type = 'monochrome',
  paletteColors,
  weight,
  scale,
  animationSpec,
  fallback,
  accessibilityLabel,
  style,
}: SFSymbolProps) {
  const theme = useTheme();
  if (!assertIOS('SFSymbol')) {
    return null;
  }

  return (
    <SymbolView
      name={name}
      size={size}
      type={type}
      tintColor={theme.colors[color]}
      colors={paletteColors?.map((token) => theme.colors[token])}
      weight={weight}
      scale={scale}
      animationSpec={animationSpec}
      fallback={fallback}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      style={style}
    />
  );
}
