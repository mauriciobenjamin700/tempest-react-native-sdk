import type { ReactNode } from 'react';
import { type LayoutChangeEvent, Platform, Pressable, Text } from 'react-native';

import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';

import type { createStyles } from './styles.module';
import type { TabKeyboardProps } from './useTabKeyboard';

type TabButtonProps = {
  tabId: string;
  label: ReactNode;
  selected: boolean;
  disabled: boolean;
  pill: boolean;
  panelId: string | undefined;
  keyboardProps: TabKeyboardProps;
  onLayout: (event: LayoutChangeEvent) => void;
  onPress: () => void;
  styles: ReturnType<typeof createStyles>;
};

/**
 * Single tab trigger rendered inside {@link Tabs}.
 *
 * @internal
 */
export function TabButton({
  tabId,
  label,
  selected,
  disabled,
  pill,
  panelId,
  keyboardProps,
  onLayout,
  onPress,
  styles,
}: TabButtonProps) {
  const webControlProps =
    Platform.OS === 'web' && selected && panelId ? { 'aria-controls': panelId } : {};

  return (
    <Pressable
      nativeID={tabId}
      accessibilityRole="tab"
      accessibilityLabel={textOf(label)}
      accessibilityState={{ selected, disabled }}
      aria-selected={selected}
      disabled={disabled}
      onLayout={onLayout}
      onPress={onPress}
      {...webControlProps}
      {...keyboardProps}
      style={({ pressed }) => [
        styles.tab,
        pill && styles.tabPill,
        selected && (pill ? styles.tabPillActive : styles.tabActive),
        pressed && !selected && styles.tabPressed,
        disabled && styles.tabDisabled,
      ]}>
      {renderTextChildren(label, (text) => (
        <Text
          numberOfLines={1}
          style={[styles.label, selected && (pill ? styles.labelPillActive : styles.labelActive)]}>
          {text}
        </Text>
      ))}
    </Pressable>
  );
}
