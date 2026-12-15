import { Pressable, Text } from 'react-native';

import { useStyles } from '@/shared/hooks';
import { renderTextChildren, textOf } from '@/shared/utils';

import { themedTextWrap } from '../internal/themedTextWrap';
import { createStyles } from './styles.module';
import type { SidebarItem } from './types';

/**
 * One `Sidebar` row: icon, label and badge, pressable. The active row reports
 * `accessibilityState.selected` (the native stand-in for
 * `aria-current="page"`); collapsed rows keep the label as accessible name. A plain-string `icon`
 * (an emoji) is wrapped in the theme's body text.
 */
export function SidebarEntry({
  item,
  active,
  collapsed,
  onSelect,
}: {
  item: SidebarItem;
  active: boolean;
  collapsed: boolean;
  onSelect?: (key: string) => void;
}) {
  const styles = useStyles(createStyles);
  const disabled = Boolean(item.disabled);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={textOf(item.label)}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={() => onSelect?.(item.key)}
      style={({ pressed }) => [
        styles.item,
        collapsed && styles.itemCollapsed,
        active && styles.itemActive,
        pressed && !active && styles.itemPressed,
        disabled && styles.itemDisabled,
      ]}>
      {renderTextChildren(item.icon, themedTextWrap)}
      {!collapsed
        ? renderTextChildren(item.label, (text) => (
            <Text numberOfLines={1} style={[styles.label, active && styles.labelActive]}>
              {text}
            </Text>
          ))
        : null}
      {!collapsed && item.badge !== undefined ? renderTextChildren(item.badge, styles.badge) : null}
    </Pressable>
  );
}
