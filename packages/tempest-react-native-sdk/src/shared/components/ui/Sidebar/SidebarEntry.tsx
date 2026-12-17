import { Pressable, Text } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { navItemLabel } from '../internal/navItemLabel';
import { themedTextWrap } from '../internal/themedTextWrap';
import { createStyles } from './styles.module';
import type { SidebarItem } from './types';

/**
 * One `Sidebar` row: icon, label and badge, pressable. The active row sets
 * `aria-current="page"` for web alongside `accessibilityState.selected` for
 * native; collapsed rows keep the label (and badge when present) as the
 * accessible name. A plain-string `icon` (an emoji) is wrapped in the
 * theme's body text.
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
  const currentProps = active ? { 'aria-current': 'page' as const } : {};
  const badgeNode = !collapsed ? renderTextChildren(item.badge, styles.badge) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={navItemLabel(item.label, item.badge)}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={() => onSelect?.(item.key)}
      {...currentProps}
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
      {badgeNode}
    </Pressable>
  );
}
