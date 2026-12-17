import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

/** Props of the {@link SearchIcon} and {@link ClearIcon} glyphs. */
export type SearchBarIconProps = {
  /** Stroke color, from the theme. */
  color: string;
};

/**
 * Magnifier drawn on the left of `SearchBar`, same path as the web SDK.
 * Decorative: hidden from assistive technologies.
 *
 * @param props - {@link SearchBarIconProps}.
 * @returns The icon.
 */
export function SearchIcon({ color }: SearchBarIconProps) {
  return (
    <View aria-hidden>
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={2} />
        <Path d="M20 20l-3.5-3.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/**
 * Cross drawn inside the `SearchBar` clear button, same path as the web SDK.
 * The button carries the accessible name; the glyph is hidden.
 *
 * @param props - {@link SearchBarIconProps}.
 * @returns The icon.
 */
export function ClearIcon({ color }: SearchBarIconProps) {
  return (
    <View aria-hidden>
      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6 6l12 12M6 18L18 6"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
