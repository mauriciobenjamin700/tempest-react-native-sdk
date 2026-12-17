import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Props for {@link VisibilityIcon}. */
export type VisibilityIconProps = {
  /** `true` draws the closed eye (password visible, press to hide). */
  revealed: boolean;
  /** Stroke color, from the theme. */
  color: string;
  /** Square size in points. Default `20`. */
  size?: number;
};

const OPEN_EYE_OUTLINE =
  'M12 4C7.81811 4 4.97196 6.49956 3.27489 8.70433C2.42496 9.80853 2 10.3606 2 12C2 13.6394 2.42496 14.1915 3.27489 15.2957C4.97196 17.5004 7.81811 20 12 20C16.1819 20 19.028 17.5004 20.7251 15.2957C21.575 14.1915 22 13.6394 22 12C22 10.3606 21.575 9.80853 20.7251 8.70433C19.028 6.49956 16.1819 4 12 4Z';
const OPEN_EYE_PUPIL =
  'M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z';
const CLOSED_EYE =
  'M2 7C2 7 2.94141 9.19661 5 11.1288C6.61629 12.6459 8.92126 14 12 14M22 7C22 7 21.0586 9.19661 19 11.1288C18.0872 11.9856 16.9547 12.7904 15.5872 13.3287C14.5334 13.7435 13.34 14 12 14M12 14V16.5M5 11.1288L3.5 12.6288M15.5872 13.3287L17 15.5M19 11.1288L20.5 12.6288M8.41281 13.3287L7 15.5';

/**
 * Eye / closed-eye glyph for the {@link PasswordInput} toggle, drawn with
 * `react-native-svg` so it renders identically on Android, iOS and web.
 * Paths ported from Solar Icons' linear `eye` and `eye-closed`; inlined
 * because the `@solar-icons/react-native` deep imports are ESM-only and
 * would force every SDK consumer's Jest setup to mock them.
 *
 * The `aria-hidden` wrapper hides it from assistive technologies on every
 * platform (`Svg` would leak native-only a11y props to the DOM on web).
 *
 * @param props - {@link VisibilityIconProps}.
 * @returns The decorative icon.
 */
export function VisibilityIcon({
  revealed,
  color,
  size = 20,
}: VisibilityIconProps) {
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {revealed ? (
          <Path
            d={CLOSED_EYE}
            stroke={color}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        ) : (
          <>
            <Path
              d={OPEN_EYE_OUTLINE}
              stroke={color}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
            <Path
              d={OPEN_EYE_PUPIL}
              stroke={color}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          </>
        )}
      </Svg>
    </View>
  );
}
