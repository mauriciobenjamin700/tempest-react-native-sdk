import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { ThemedText } from '../ThemedText';
import { pressedA11yProps } from '../Toggle/a11y';
import { useToggleGroupContext } from './context';
import { createStyles } from './styles.module';

/**
 * Props of {@link ToggleGroupItem}. Mirrors the web SDK
 * `ToggleGroupItemProps`; `className` becomes `style`. Text-like children
 * (strings, numbers or arrays mixing them) are wrapped in a themed `Text`.
 * Icon-only items need an explicit `accessibilityLabel`.
 */
export type ToggleGroupItemProps = Omit<
  PressableProps,
  'style' | 'children' | 'onPress' | 'disabled'
> & {
  /** Stable value identifying this item within the group. */
  value: string;
  /** Disables the item. */
  disabled?: boolean;
  /** Style of the item (replaces `className`). */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * A single selectable item inside a `ToggleGroup`. Reads and updates
 * the group's shared state through context and exposes its state like
 * `Toggle` (toggle button on native, `aria-pressed` on web).
 *
 * @param props - {@link ToggleGroupItemProps}.
 * @returns The item button.
 */
export function ToggleGroupItem({
  value,
  disabled,
  style,
  children,
  ...rest
}: ToggleGroupItemProps) {
  const styles = useStyles(createStyles);
  const group = useToggleGroupContext();
  const selected = group.isSelected(value);
  const isDisabled = Boolean(disabled) || group.disabled;

  return (
    <Pressable
      {...pressedA11yProps(selected, isDisabled)}
      disabled={isDisabled}
      onPress={() => group.toggle(value)}
      style={({ pressed }) => [
        styles.item,
        selected && styles.selected,
        pressed && !isDisabled && styles.touching,
        isDisabled && styles.disabled,
        style,
      ]}
      {...rest}>
      {renderTextChildren(children, (text) => (
        <ThemedText style={[styles.label, selected && styles.labelSelected]}>
          {text}
        </ThemedText>
      ))}
    </Pressable>
  );
}
