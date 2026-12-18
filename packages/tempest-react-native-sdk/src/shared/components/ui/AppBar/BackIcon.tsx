import Svg, { Path } from 'react-native-svg';

/**
 * Default left-arrow glyph of the `AppBar` back button, drawn with
 * react-native-svg like the other SDK icons (the web uses lucide's
 * `ArrowLeft`).
 *
 * @param props.color - Stroke color, the bar's ink.
 */
export function BackIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 12H5M12 19l-7-7 7-7"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
