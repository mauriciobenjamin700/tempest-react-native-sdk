import { Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../../hooks/useStyles';

import type { PickerOption } from './foldText';
import { createPickerStyles } from './styles.module';
import { isWebPicker, webAriaProps } from './webAria';

/** Props of {@link OptionList}. */
export type OptionListProps<O extends PickerOption> = {
  /** `nativeID` of the listbox; options get `${id}-option-${index}`. */
  id: string;
  /** Options to render, already filtered. */
  options: O[];
  /** Index of the option the keyboard points at (highlighted). */
  activeIndex: number;
  isSelected: (option: O) => boolean;
  /** Overrides `option.disabled` (e.g. MultiSelect at `maxItems`). */
  isDisabled?: (option: O) => boolean;
  onPick: (option: O) => void;
  /** Hover on web makes the option active, like the web SDK. */
  onActivate: (index: number) => void;
  /** Shown when `options` is empty; empty string hides it. */
  emptyMessage?: string;
  /** Marks the listbox `aria-multiselectable`. */
  multiple?: boolean;
  /** Accessible name of the listbox. */
  label?: string;
};

/**
 * Builds the `nativeID` of the option at `index`, the value the field's
 * `aria-activedescendant` points at on web.
 *
 * @param id - Listbox `nativeID`.
 * @param index - Position in the filtered list.
 * @returns The option id.
 */
export function pickerOptionId(id: string, index: number): string {
  return `${id}-option-${index}`;
}

/**
 * The listbox of the form pickers (`role="listbox"` on web; React Native has
 * no `listbox` role, so Android/iOS get `list`): one `role="option"` per entry
 * with `selected`/`disabled` state (`aria-selected` on web), a check mark on
 * the chosen ones and the empty message when nothing matches. Options get
 * `tabIndex={-1}` on web, so they are not Tab stops: focus stays on the field
 * (active-descendant pattern). `focusable={false}` would not do it, because
 * react-native-web `Pressable` always passes an explicit `tabIndex` (`0`),
 * which wins over `focusable`.
 *
 * @param props - {@link OptionListProps}.
 * @returns The listbox.
 */
export function OptionList<O extends PickerOption>({
  id,
  options,
  activeIndex,
  isSelected,
  isDisabled,
  onPick,
  onActivate,
  emptyMessage,
  multiple = false,
  label,
}: OptionListProps<O>) {
  const styles = useStyles(createPickerStyles);
  const web = isWebPicker();

  return (
    <View
      role={web ? undefined : 'list'}
      nativeID={id}
      accessibilityLabel={label}
      {...webAriaProps({ role: 'listbox', 'aria-multiselectable': multiple || undefined })}>
      {options.length === 0 && emptyMessage ? (
        <Text style={styles.empty}>{emptyMessage}</Text>
      ) : null}
      {options.map((option, index) => {
        const selected = isSelected(option);
        const disabled = isDisabled ? isDisabled(option) : Boolean(option.disabled);
        return (
          <Pressable
            key={String(option.value)}
            nativeID={pickerOptionId(id, index)}
            role="option"
            accessibilityLabel={option.label}
            accessibilityState={{ selected, disabled }}
            aria-selected={selected}
            aria-disabled={disabled}
            disabled={disabled}
            tabIndex={web ? -1 : undefined}
            onHoverIn={() => onActivate(index)}
            onPress={() => onPick(option)}
            style={({ pressed }) => [
              styles.option,
              selected && styles.optionSelected,
              (index === activeIndex || pressed) && styles.optionActive,
              disabled && styles.optionDisabled,
            ]}>
            <Text style={styles.optionCheck}>{selected ? '✓' : ''}</Text>
            <Text style={styles.optionLabel}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
