import type { ReactNode } from 'react';
import {
  type StyleProp,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { useControllableState } from '../internal/useControllableState';
import { ToggleGroupContext, type ToggleGroupType } from './context';
import { createStyles } from './styles.module';

export { ToggleGroupItem, type ToggleGroupItemProps } from './ToggleGroupItem';
export type { ToggleGroupType };

/**
 * Props of {@link ToggleGroup}. Mirrors the web SDK `ToggleGroupProps`;
 * `className` becomes `style`. `disabled` is an RN addition that disables
 * every item at once.
 */
export type ToggleGroupProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Selection mode. `'single'` keeps one value; `'multiple'` keeps a set. Default `'single'`. */
  type?: ToggleGroupType;
  /** Controlled value: `string` for `single`, `string[]` for `multiple`. */
  value?: string | string[];
  /** Uncontrolled initial value. */
  defaultValue?: string | string[];
  /** Fired with the next value (`''` when a single group is cleared). */
  onValueChange?: (value: string | string[]) => void;
  /** Disables every item. */
  disabled?: boolean;
  /** Style of the group container (replaces `className`). */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

function normalizeArray(value: string | string[] | undefined): string[] {
  if (value === undefined) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

/**
 * A set of `ToggleGroupItem`s that share selection state via context.
 * In `single` mode the value is a `string` (`''` when nothing is selected);
 * in `multiple` mode it is a `string[]`. Works controlled (`value` +
 * `onValueChange`) or uncontrolled (`defaultValue`). Renders `role="group"`.
 * Items draw their divider with a -1px left offset so the first one is
 * clipped by the group border, standing in for the web `:first-child` rule.
 *
 * @param props - {@link ToggleGroupProps}.
 * @returns The group container.
 */
export function ToggleGroup({
  type = 'single',
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  style,
  children,
  ...rest
}: ToggleGroupProps) {
  const styles = useStyles(createStyles);
  const [selected, setSelected] = useControllableState<string[]>(
    value === undefined ? undefined : normalizeArray(value),
    normalizeArray(defaultValue),
    (next) => onValueChange?.(type === 'single' ? (next[0] ?? '') : next)
  );

  function toggle(itemValue: string): void {
    const isOn = selected.includes(itemValue);
    if (type === 'single') {
      setSelected(isOn ? [] : [itemValue]);
      return;
    }
    setSelected(
      isOn ? selected.filter((v) => v !== itemValue) : [...selected, itemValue]
    );
  }

  return (
    <ToggleGroupContext.Provider
      value={{
        type,
        isSelected: (itemValue) => selected.includes(itemValue),
        toggle,
        disabled,
      }}>
      <View role="group" style={[styles.group, style]} {...rest}>
        {children}
      </View>
    </ToggleGroupContext.Provider>
  );
}
