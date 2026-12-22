import type { ReactNode } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

/** One segment of a {@link SegmentedControl}. Same shape as the web SDK option. */
export type SegmentedControlOption<T extends string = string> = {
  /** Value passed to `onChange`; also the React key. */
  value: T;
  /** Visible text, also the tab's accessible name. */
  label: string;
  /** Node before the label. */
  icon?: ReactNode;
  /** Dims this segment and ignores presses on it. Default `false`. */
  disabled?: boolean;
};

/**
 * Props of {@link SegmentedControl}. Mirrors the web SDK
 * `SegmentedControlProps` (`options`, `value`, `onChange`, `aria-label`).
 *
 * Platform divergences: `className` → `style`; `label` is a string (it names
 * the tab); the whole-control `disabled` is a native addition; the web
 * `size` and `fullWidth` are not ported (the control fills its row).
 */
export type SegmentedControlProps<T extends string = string> = {
  /** Available segments, usually two to five. */
  options: SegmentedControlOption<T>[];
  /** Selected value. */
  value: T;
  /** Called with the pressed segment's value. */
  onChange: (value: T) => void;
  /** Disables every segment. Default `false`. */
  disabled?: boolean;
  /** Accessible name of the group, e.g. `'Visualização'`. */
  'aria-label'?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Connected pill bar of mutually exclusive options. Exposed as a
 * `tablist` of `tab`s with `selected` / `disabled` states, named by
 * `aria-label`.
 *
 * @example
 * <SegmentedControl
 *   aria-label="Visualização"
 *   value={view}
 *   onChange={setView}
 *   options={[{ value: 'list', label: 'Lista' }, { value: 'grid', label: 'Grade', disabled: true }]}
 * />
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  'aria-label': ariaLabel,
  style,
}: SegmentedControlProps<T>) {
  const styles = useStyles(createStyles);

  return (
    <View
      accessibilityRole="tablist"
      aria-label={ariaLabel}
      style={[styles.container, disabled && styles.disabled, style]}>
      {options.map((option) => {
        const selected = option.value === value;
        const off = disabled || Boolean(option.disabled);

        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected, disabled: off }}
            disabled={off}
            onPress={() => {
              if (!off) {
                onChange(option.value);
              }
            }}
            style={({ pressed }) => [
              styles.option,
              selected && styles.optionSelected,
              !disabled && option.disabled && styles.disabled,
              pressed && !off && !selected && styles.optionPressed,
            ]}>
            {option.icon}
            <ThemedText
              type="small"
              style={[styles.label, selected && styles.labelSelected]}
              numberOfLines={1}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}
