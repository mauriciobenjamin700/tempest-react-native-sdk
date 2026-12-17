import { useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { spaceKeyProps } from '../internal/spaceKeyProps';
import { createStyles } from './styles.module';

export type RatingSize = 'sm' | 'md' | 'lg';

const STAR_PATH =
  'M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z';

const STAR_SIZE: Record<RatingSize, number> = { sm: 16, md: 20, lg: 28 };

/**
 * Props of {@link RatingStars}. Same API as the web SDK.
 *
 * Platform divergences: `className` becomes `style` (plus `testID`; each star
 * gets `${testID}-star-${n}`). The web SDK resolves `label` and the star
 * names through its i18n tables; here the PT-BR strings are the defaults and
 * `getStarLabel` overrides the per-star name.
 */
export type RatingStarsProps = {
  /** Selected value (1..max). `0` means none. */
  value: number;
  /** Total number of stars. Default `5`. */
  max?: number;
  onChange?: (value: number) => void;
  size?: RatingSize;
  /** Shows the rating without letting it change. */
  readonly?: boolean;
  /** Dims the control and blocks interaction. */
  disabled?: boolean;
  /** Accessible label of the group. Default `'Avaliação'`. */
  label?: string;
  /** Accessible name of star `n`. Default `"n estrela(s)"`. */
  getStarLabel?: (count: number) => string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

function defaultStarLabel(count: number): string {
  return count === 1 ? '1 estrela' : `${count} estrelas`;
}

/**
 * Star rating. Renders `max` stars and fills the first `value`; pressing a
 * star calls `onChange` unless `readonly` or `disabled`. On web, hovering
 * previews the value. As in the web SDK, `readonly` (a shown rating) and
 * `disabled` (a control you cannot use) differ: only `disabled` marks the
 * stars as disabled for assistive tech and dims them; a `readonly` star just
 * ignores presses and hover. The hover preview only applies while the control
 * is interactive, so turning `readonly`/`disabled` on mid-hover (when
 * `onHoverOut` is gone) never leaves a stuck preview; the stored hover is
 * also cleared during that render, so turning the control interactive again
 * does not resurface the stale preview. Exposed as a
 * `radiogroup` of `radio` stars with `aria-checked` / `aria-disabled`, plus an
 * `accessibilityValue` of `value`/`max` on the group. The checked star is the
 * last filled one, so 4.5 checks the fourth. On web, Space selects a star (see
 * `spaceKeyProps`).
 */
export function RatingStars({
  value,
  max = 5,
  onChange,
  size = 'md',
  readonly = false,
  disabled = false,
  label = 'Avaliação',
  getStarLabel = defaultStarLabel,
  style,
  testID,
}: RatingStarsProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const [hover, setHover] = useState(0);
  const interactive = !readonly && !disabled;
  if (!interactive && hover !== 0) setHover(0);
  const displayed = interactive && hover > 0 ? hover : value;
  const checkedStar = Math.min(Math.floor(value), max);
  const px = STAR_SIZE[size];

  return (
    <View
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      aria-disabled={disabled}
      accessibilityValue={{ min: 0, max, now: value, text: `${value}/${max}` }}
      style={[styles.wrapper, disabled && styles.disabled, style]}>
      {Array.from({ length: max }, (_, index) => {
        const star = index + 1;
        const filled = star <= displayed;
        const select = () => {
          if (interactive) onChange?.(star);
        };
        return (
          <Pressable
            key={star}
            testID={testID ? `${testID}-star-${star}` : undefined}
            accessibilityRole="radio"
            accessibilityLabel={getStarLabel(star)}
            aria-checked={star === checkedStar}
            aria-disabled={disabled}
            disabled={disabled}
            hitSlop={4}
            onHoverIn={interactive ? () => setHover(star) : undefined}
            onHoverOut={interactive ? () => setHover(0) : undefined}
            onPress={select}
            {...spaceKeyProps(select, !interactive)}
            style={({ pressed }) => [styles.star, pressed && interactive && styles.pressed]}>
            <Svg width={px} height={px} viewBox="0 0 24 24">
              <Path
                d={STAR_PATH}
                fill={filled ? theme.colors.warning : 'none'}
                stroke={filled ? theme.colors.warning : theme.colors.textMuted}
                strokeWidth={1.5}
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        );
      })}
    </View>
  );
}
