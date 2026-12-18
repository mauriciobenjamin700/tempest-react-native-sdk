import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Props of {@link CaretIcon}. */
export type CaretIconProps = {
  /** Stroke color, from the theme. */
  color: string;
  /** Square size in points. Default `14`. */
  size?: number;
};

/**
 * The chevron `Select` and `Combobox` draw on the right of the control, same
 * path as the web SDK `CaretIcon`. Wrapped in an `aria-hidden` view so it never
 * reaches the accessibility tree.
 *
 * @param props - {@link CaretIconProps}.
 * @returns The decorative chevron.
 */
export function CaretIcon({ color, size = 14 }: CaretIconProps) {
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6 9l6 6 6-6"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
