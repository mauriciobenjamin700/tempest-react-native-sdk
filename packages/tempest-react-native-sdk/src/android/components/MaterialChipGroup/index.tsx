import { FilterChip, FlowRow, Host, Text } from '@expo/ui/jetpack-compose';
import { useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useTheme } from '../../../shared/hooks/useTheme';

import { androidOnly } from '../../platform';
import { type MaterialChipGroupType, toggleChip, toSelection } from './chipSelection';

export type { MaterialChipGroupType };

/** One chip of a {@link MaterialChipGroup}. */
export type MaterialChipOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/**
 * Props of {@link MaterialChipGroup}. Same selection API as the web SDK
 * `ToggleGroupProps` (`type`, `value`, `defaultValue`, `onValueChange`) plus
 * the RN `disabled`. Divergence: chips come from `options` instead of
 * `ToggleGroupItem` children, because Compose chips cannot host React Native
 * children.
 */
export type MaterialChipGroupProps = {
  options: MaterialChipOption[];
  /** `'single'` keeps one value (`''` when cleared); `'multiple'` keeps a list. Default `'single'`. */
  type?: MaterialChipGroupType;
  /** Controlled value: `string` for `single`, `string[]` for `multiple`. */
  value?: string | string[];
  /** Uncontrolled initial value. */
  defaultValue?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  /** Disables every chip. */
  disabled?: boolean;
  /** Accessible name of the group. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

function MaterialChipGroupImpl({
  options,
  type = 'single',
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  accessibilityLabel,
  style,
}: MaterialChipGroupProps) {
  const theme = useTheme();
  const [internal, setInternal] = useState<string | string[]>(
    defaultValue ?? (type === 'multiple' ? [] : '')
  );
  const selected = toSelection(value !== undefined ? value : internal);

  function handleToggle(chip: string): void {
    const next = toggleChip(type, selected, chip);
    if (value === undefined) {
      setInternal(next);
    }
    onValueChange?.(next);
  }

  return (
    <View
      role={type === 'single' ? 'radiogroup' : 'group'}
      accessibilityLabel={accessibilityLabel}
      style={style}>
      <Host matchContents={{ vertical: true }} colorScheme={theme.mode}>
        <FlowRow horizontalArrangement={{ spacedBy: theme.spacing.sm }}>
          {options.map((option) => (
            <FilterChip
              key={option.value}
              selected={selected.includes(option.value)}
              enabled={!disabled && !option.disabled}
              onClick={() => handleToggle(option.value)}>
              <FilterChip.Label>
                <Text>{option.label}</Text>
              </FilterChip.Label>
            </FilterChip>
          ))}
        </FlowRow>
      </Host>
    </View>
  );
}

/**
 * Group of Material 3 filter chips (Jetpack Compose `FilterChip` through
 * `@expo/ui`), the Android-native take on the web SDK `ToggleGroup`. Works
 * controlled (`value` + `onValueChange`) or uncontrolled (`defaultValue`).
 * Compose exposes each chip to TalkBack with its own selected state.
 *
 * Android-only: throws in development on other platforms and renders `null`
 * in production.
 *
 * @example
 * <MaterialChipGroup type="multiple" options={[{ value: 'a', label: 'Água' }]} onValueChange={setTags} />
 */
export const MaterialChipGroup = androidOnly('MaterialChipGroup', MaterialChipGroupImpl);
