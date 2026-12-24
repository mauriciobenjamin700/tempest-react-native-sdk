import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

import type { RangeValue } from './rangeMath';

/**
 * Props of `RangeSlider`. Mirrors the web SDK `RangeSliderProps`.
 *
 * Platform divergences: `className` becomes `style` (plus `testID`); `locale`
 * is a native addition, and so are `required` and `error` (shared with
 * `Select`). Thumb names: `tempest.rangeSlider.*` in the catalog.
 */
export type RangeSliderProps = {
  /** Current `[low, high]` pair (controlled, like the web SDK). */
  value: RangeValue;
  /** Called with the new pair; the thumbs never cross. */
  onChange: (value: RangeValue) => void;
  /** Lower bound. Default `0`. */
  min?: number;
  /** Upper bound. Default `100`. */
  max?: number;
  /** Snapping step counted from `min`. Default `1`. */
  step?: number;
  /** Label above the track; also the base of the thumb names. */
  label?: string;
  /** Muted hint under the track. */
  helperText?: string;
  /** Error under the track: replaces `helperText`, tints the label and is each thumb's accessibility hint. */
  error?: string;
  /** Appends the required asterisk to the label. */
  required?: boolean;
  /** Disables touch, keys and accessibility actions, and dims the field. */
  disabled?: boolean;
  /** Formatter for the value badge. Defaults to `low – high`. */
  formatValue?: (value: RangeValue) => string;
  /** Accessible name of the pair; each thumb gets it with a min/max suffix. Wins over `label`. */
  'aria-label'?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Language of the thumb names. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};
